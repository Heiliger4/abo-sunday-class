"use server";

import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { defineAction, UserError, zs } from "@/lib/actions";
import { assertCanTeach } from "@/lib/access";
import { auth } from "@/lib/auth";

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

export const saveAnnouncementAction = defineAction(
  {
    roles: ["admin", "teacher", "media"],
    schema: z.object({
      titleEn: zs.text(200),
      titleAm: zs.optText(200),
      bodyEn: z.string().trim().max(5000).default(""),
      bodyAm: zs.optText(5000),
      audience: z.enum(["public", "all", "teachers", "students"]).default("students"),
      courseId: z
        .string()
        .optional()
        .transform((v) => (v ? v : null)),
      pinned: zs.bool,
      eventDate: zs.optDate,
    }),
  },
  async (input, { user }) => {
    let values = input;
    if (user.role === "teacher") {
      // Teachers post only to the students of one of their own courses.
      if (!input.courseId) throw new UserError("Choose a course");
      await assertCanTeach(user, input.courseId);
      values = { ...input, audience: "students", pinned: false };
    } else if (user.role === "media") {
      // The media manager speaks to the whole parish: public or all members, never one course.
      values = { ...input, courseId: null, audience: input.audience === "all" ? "all" : "public" };
    } else if (input.courseId) {
      await assertCanTeach(user, input.courseId);
    }
    await db.insert(schema.announcement).values({ ...values, authorId: user.id });
    if (values.audience === "public") updateTag("announcements");
  },
);

export const deleteAnnouncementAction = defineAction(
  { roles: ["admin", "teacher", "media"], schema: z.object({ id: zs.id }) },
  async ({ id }, { user, t }) => {
    const [a] = await db.select().from(schema.announcement).where(eq(schema.announcement.id, id));
    if (!a) return;
    const mediaMayDelete = user.role === "media" && !a.courseId && (a.audience === "public" || a.audience === "all");
    if (user.role !== "admin" && a.authorId !== user.id && !mediaMayDelete) throw new UserError(t.common.forbidden);
    await db.delete(schema.announcement).where(eq(schema.announcement.id, id));
    if (a.audience === "public") updateTag("announcements");
  },
);
