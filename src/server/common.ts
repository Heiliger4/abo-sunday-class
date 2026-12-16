"use server";

import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { defineAction, UserError, zs } from "@/lib/actions";
import { assertCanTeach } from "@/lib/access";
import { audit } from "@/lib/audit";
import { auth } from "@/lib/auth";
import { isStaff, type Actor } from "@/lib/permissions";
import { parseAudience, type Audience } from "@/domain/audience";

export const changePasswordAction = defineAction(
  {
    schema: z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8, "Minimum 8 characters").max(128),
      confirmPassword: z.string(),
    }),
    refresh: true,
  },
  async ({ currentPassword, newPassword, confirmPassword }, { user, t }) => {
    if (newPassword !== confirmPassword) throw new UserError(t.profile.mismatch);
    if (newPassword === currentPassword) throw new UserError(t.profile.mismatch);
    // Clear the flag first so the fresh session created below caches the new value.
    await db.update(schema.user).set({ mustChangePassword: false }).where(eq(schema.user.id, user.id));
    try {
      await auth.api.changePassword({
        headers: await headers(),
        body: { currentPassword, newPassword, revokeOtherSessions: true },
      });
    } catch {
      await db.update(schema.user).set({ mustChangePassword: true }).where(eq(schema.user.id, user.id));
      throw new UserError(t.signIn.invalid.replace(/username or /i, ""));
    }
    return { message: t.profile.changed };
  },
);

/** Who may post notices: the main admin, the media manager, pillar admins and teachers. */
const mayPost = (u: Actor) => u.role === "media" || isStaff(u);

export const saveAnnouncementAction = defineAction(
  {
    roles: mayPost,
    schema: z.object({
      titleEn: zs.optText(200),
      titleAm: zs.optText(200),
      bodyEn: z.string().trim().max(5000).default(""),
      bodyAm: zs.optText(5000),
      /** "public", "all", "teachers", "students", "course:<id>" or "<grade, class, group…>:<id>" */
      target: z.string().min(1).max(80),
      pinned: zs.bool,
      eventDate: zs.optDate,
      publishOn: zs.optDate,
      expiresOn: zs.optDate,
    }),
  },
  async ({ target, titleEn, ...input }, { user, t }) => {
    const title = titleEn ?? input.titleAm;
    if (!title) throw new UserError(t.common.required);
    if (input.publishOn && input.expiresOn && input.expiresOn < input.publishOn) throw new UserError("endDateAfterStart");
    const main = user.grants.main;
    const media = user.role === "media";
    let audience: "public" | "all" | "teachers" | "students" = "students";
    let where: Partial<Audience> & { courseId?: string } = {};
    if (target === "public" || target === "all" || target === "teachers" || target === "students") {
      // Only the main admin speaks to everyone; the media manager to the public and to all members.
      if (!main && !(media && (target === "public" || target === "all"))) throw new UserError(t.common.forbidden);
      audience = target;
    } else if (target.startsWith("course:")) {
      const courseId = target.slice(7);
      await assertCanTeach(user, courseId);
      where = { courseId };
    } else where = await parseAudience(user, target);
    const [row] = await db
      .insert(schema.announcement)
      .values({ ...input, titleEn: title, pinned: (main || media) && input.pinned, audience, ...where, authorId: user.id })
      .returning({ id: schema.announcement.id });
    await audit({ actorId: user.id, action: "announcement.create", entity: "announcement", entityId: row.id, after: { title, target } });
    if (audience === "public") updateTag("announcements");
  },
);

export const deleteAnnouncementAction = defineAction(
  { roles: mayPost, schema: z.object({ id: zs.id }) },
  async ({ id }, { user, t }) => {
    const [a] = await db.select().from(schema.announcement).where(eq(schema.announcement.id, id));
    if (!a) return;
    const mediaMayDelete = user.role === "media" && !a.courseId && (a.audience === "public" || a.audience === "all");
    if (!user.grants.main && a.authorId !== user.id && !mediaMayDelete) throw new UserError(t.common.forbidden);
    await db.delete(schema.announcement).where(eq(schema.announcement.id, id));
    await audit({ actorId: user.id, action: "announcement.delete", entity: "announcement", entityId: id, before: a });
    if (a.audience === "public") updateTag("announcements");
  },
);
