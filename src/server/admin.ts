"use server";

import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { and, eq, inArray, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { audit } from "@/lib/audit";
import { auth } from "@/lib/auth";
import { defineAction, UserError, zs } from "@/lib/actions";
import { SITE_TAG, DEFAULT_SETTINGS } from "@/lib/site";
import { parseYouTubeId } from "@/lib/youtube";

const ADMIN = { roles: ["admin" as const] };

/* ─────────────────────────────── Users ─────────────────────────────── */

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,32}$/, "3–32 characters: letters, numbers, dot, dash or underscore");

export const createUserAction = defineAction(
  {
    ...ADMIN,
    schema: z.object({
      name: zs.text(120),
      nameAm: zs.optText(120),
      username: usernameSchema,
      role: z.enum(["admin", "teacher", "student", "media"]),
      phone: zs.optText(40),
      email: z
        .string()
        .trim()
        .optional()
        .transform((v) => (v ? v.toLowerCase() : null))
        .refine((v) => v === null || z.email().safeParse(v).success, "Invalid email"),
      password: z.string().min(8, "Minimum 8 characters").max(128),
      sectionId: z
        .string()
        .optional()
        .transform((v) => (v ? v : null))
        .pipe(z.string().uuid().nullable()),
    }),
  },
  async (input, { user, t }) => {
    const [taken] = await db
      .select({ id: schema.user.id })
      .from(schema.user)
      .where(eq(schema.user.username, input.username))
      .limit(1);
    if (taken) throw new UserError(t.users.usernameTaken);

    const { user: created } = await auth.api.createUser({
      headers: await headers(),
      body: {
        email: input.email ?? `${input.username}@users.local`,
        password: input.password,
        name: input.name,
        // The admin plugin types roles as user|admin; our app roles are validated by Zod above.
        role: input.role as "admin",
        data: {
          username: input.username,
          displayUsername: input.username,
          nameAm: input.nameAm,
          phone: input.phone,
          mustChangePassword: true,
        },
      },
    });
    if (input.role === "student" && input.sectionId) {
      await db.insert(schema.enrollment).values({ studentId: created.id, sectionId: input.sectionId }).onConflictDoNothing();
    }
    await audit({
      actorId: user.id,
      action: "user.create",
      entity: "user",
      entityId: created.id,
      after: { username: input.username, role: input.role },
    });
    updateTag("stats");
    return { message: t.users.created };
  },
);

export const updateUserAction = defineAction(
  {
    ...ADMIN,
    schema: z.object({
      userId: z.string().min(1),
      name: zs.text(120),
      nameAm: zs.optText(120),
      phone: zs.optText(40),
      role: z.enum(["admin", "teacher", "student", "media"]),
    }),
  },
  async (input, { user, t }) => {
    const [before] = await db.select().from(schema.user).where(eq(schema.user.id, input.userId)).limit(1);
    if (!before) throw new UserError(t.common.error);
    if (input.userId === user.id && input.role !== "admin") throw new UserError(t.users.cannotSelf);
    await db
      .update(schema.user)
      .set({ name: input.name, nameAm: input.nameAm, phone: input.phone, role: input.role })
      .where(eq(schema.user.id, input.userId));
    if (before.role !== input.role) {
      await auth.api.revokeUserSessions({ headers: await headers(), body: { userId: input.userId } });
    }
    await audit({
      actorId: user.id,
      action: "user.update",
      entity: "user",
      entityId: input.userId,
      before: { name: before.name, role: before.role },
      after: { name: input.name, role: input.role },
    });
    updateTag("stats");
  },
);

export const resetPasswordAction = defineAction(
  {
    ...ADMIN,
    schema: z.object({ userId: z.string().min(1), password: z.string().min(8, "Minimum 8 characters").max(128) }),
  },
  async (input, { user, t }) => {
    if (input.userId === user.id) throw new UserError(t.users.cannotSelf);
    const h = await headers();
    await auth.api.setUserPassword({ headers: h, body: { userId: input.userId, newPassword: input.password } });
    await db.update(schema.user).set({ mustChangePassword: true }).where(eq(schema.user.id, input.userId));
    await auth.api.revokeUserSessions({ headers: h, body: { userId: input.userId } });
    await audit({ actorId: user.id, action: "user.reset_password", entity: "user", entityId: input.userId });
    return { message: t.users.passwordReset };
  },
);

export const setUserActiveAction = defineAction(
  { ...ADMIN, schema: z.object({ userId: z.string().min(1), active: z.enum(["true", "false"]) }) },
  async (input, { user, t }) => {
    if (input.userId === user.id) throw new UserError(t.users.cannotSelf);
    const h = await headers();
    if (input.active === "true") await auth.api.unbanUser({ headers: h, body: { userId: input.userId } });
    else await auth.api.banUser({ headers: h, body: { userId: input.userId, banReason: "Deactivated by administrator" } });
    await audit({
      actorId: user.id,
      action: input.active === "true" ? "user.activate" : "user.deactivate",
      entity: "user",
      entityId: input.userId,
    });
  },
);

/* ─────────────────────────── Academic structure ─────────────────────────── */

export const saveYearAction = defineAction(
  {
    ...ADMIN,
    schema: z.object({
      id: z.string().optional(),
      name: zs.text(60),
      startDate: zs.date,
      endDate: zs.date,
      isCurrent: zs.bool,
    }),
  },
  async (input, { user }) => {
    await db.transaction(async (tx) => {
      if (input.isCurrent) await tx.update(schema.academicYear).set({ isCurrent: false });
      if (input.id) {
        await tx
          .update(schema.academicYear)
          .set({ name: input.name, startDate: input.startDate, endDate: input.endDate, ...(input.isCurrent ? { isCurrent: true } : {}) })
          .where(eq(schema.academicYear.id, input.id));
      } else {
        await tx.insert(schema.academicYear).values({
          name: input.name,
          startDate: input.startDate,
          endDate: input.endDate,
          isCurrent: input.isCurrent,
        });
      }
    });
    await audit({ actorId: user.id, action: input.id ? "year.update" : "year.create", entity: "academic_year", entityId: input.id, after: input });
  },
);

export const setCurrentYearAction = defineAction({ ...ADMIN, schema: z.object({ id: zs.id }) }, async ({ id }) => {
  await db.transaction(async (tx) => {
    await tx.update(schema.academicYear).set({ isCurrent: false });
    await tx.update(schema.academicYear).set({ isCurrent: true }).where(eq(schema.academicYear.id, id));
  });
});

export const deleteYearAction = defineAction({ ...ADMIN, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  await db.delete(schema.academicYear).where(eq(schema.academicYear.id, id));
  await audit({ actorId: user.id, action: "year.delete", entity: "academic_year", entityId: id });
});

export const saveTermAction = defineAction(
  {
    ...ADMIN,
    schema: z.object({
      id: z.string().optional(),
      academicYearId: zs.id,
      name: zs.text(60),
      startDate: zs.optDate,
      endDate: zs.optDate,
      sortOrder: z.coerce.number().int().min(0).max(99).default(0),
    }),
  },
  async ({ id, ...v }) => {
    if (id) await db.update(schema.term).set(v).where(eq(schema.term.id, id));
    else await db.insert(schema.term).values(v);
  },
);

export const deleteTermAction = defineAction({ ...ADMIN, schema: z.object({ id: zs.id }) }, async ({ id }) => {
  await db.delete(schema.term).where(eq(schema.term.id, id));
});

export const saveLevelAction = defineAction(
  {
    ...ADMIN,
    schema: z.object({
      id: z.string().optional(),
      name: zs.text(80),
      nameAm: zs.optText(80),
      description: zs.optText(500),
      sortOrder: z.coerce.number().int().min(0).max(999).default(0),
    }),
  },
  async ({ id, ...v }) => {
    if (id) await db.update(schema.level).set(v).where(eq(schema.level.id, id));
    else await db.insert(schema.level).values(v);
  },
);

export const deleteLevelAction = defineAction({ ...ADMIN, schema: z.object({ id: zs.id }) }, async ({ id }, { t }) => {
  const [used] = await db.select({ id: schema.section.id }).from(schema.section).where(eq(schema.section.levelId, id)).limit(1);
  if (used) throw new UserError(t.common.forbidden);
  await db.delete(schema.level).where(eq(schema.level.id, id));
});

export const saveSectionAction = defineAction(
  {
    ...ADMIN,
    schema: z.object({
      id: z.string().optional(),
      academicYearId: zs.id,
      levelId: zs.id,
      name: zs.text(80),
      homeroomTeacherId: z
        .string()
        .optional()
        .transform((v) => (v ? v : null)),
      capacity: zs.optNum(1, 10000),
    }),
  },
  async ({ id, ...v }) => {
    if (id) await db.update(schema.section).set(v).where(eq(schema.section.id, id));
    else await db.insert(schema.section).values(v);
  },
);

export const deleteSectionAction = defineAction({ ...ADMIN, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  await db.delete(schema.section).where(eq(schema.section.id, id));
  await audit({ actorId: user.id, action: "section.delete", entity: "section", entityId: id });
});

export const saveSubjectAction = defineAction(
  {
    ...ADMIN,
    schema: z.object({
      id: z.string().optional(),
      code: z.string().trim().toUpperCase().min(1).max(12),
      name: zs.text(120),
      nameAm: zs.optText(120),
      description: zs.optText(1000),
    }),
  },
  async ({ id, ...v }) => {
    if (id) await db.update(schema.subject).set(v).where(eq(schema.subject.id, id));
    else await db.insert(schema.subject).values(v);
  },
);

export const deleteSubjectAction = defineAction({ ...ADMIN, schema: z.object({ id: zs.id }) }, async ({ id }, { t }) => {
  const [used] = await db.select({ id: schema.course.id }).from(schema.course).where(eq(schema.course.subjectId, id)).limit(1);
  if (used) throw new UserError(t.common.forbidden);
  await db.delete(schema.subject).where(eq(schema.subject.id, id));
});

export const saveCourseAction = defineAction(
  {
    ...ADMIN,
    schema: z.object({
      id: z.string().optional(),
      sectionId: zs.id,
      subjectId: zs.id,
      teacherId: z
        .string()
        .optional()
        .transform((v) => (v ? v : null)),
      description: zs.optText(1000),
    }),
  },
  async ({ id, ...v }, { user }) => {
    if (v.teacherId) {
      const [teacher] = await db
        .select({ role: schema.user.role })
        .from(schema.user)
        .where(eq(schema.user.id, v.teacherId))
        .limit(1);
      if (teacher?.role !== "teacher" && teacher?.role !== "admin") throw new UserError("Invalid teacher");
    }
    if (id) await db.update(schema.course).set(v).where(eq(schema.course.id, id));
    else await db.insert(schema.course).values(v);
    await audit({ actorId: user.id, action: id ? "course.update" : "course.create", entity: "course", entityId: id, after: v });
  },
);

export const deleteCourseAction = defineAction({ ...ADMIN, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  await db.delete(schema.course).where(eq(schema.course.id, id));
  await audit({ actorId: user.id, action: "course.delete", entity: "course", entityId: id });
});

export const enrollAction = defineAction(
  { ...ADMIN, schema: z.object({ sectionId: zs.id, studentIds: z.array(z.string().min(1)).min(1) }) },
  async ({ sectionId, studentIds }, { user }) => {
    const valid = await db
      .select({ id: schema.user.id })
      .from(schema.user)
      .where(and(inArray(schema.user.id, studentIds), eq(schema.user.role, "student")));
    if (valid.length) {
      await db
        .insert(schema.enrollment)
        .values(valid.map((s) => ({ studentId: s.id, sectionId })))
        .onConflictDoNothing();
    }
    await audit({ actorId: user.id, action: "enrollment.add", entity: "section", entityId: sectionId, after: { count: valid.length } });
  },
);

export const unenrollAction = defineAction({ ...ADMIN, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  const [row] = await db.delete(schema.enrollment).where(eq(schema.enrollment.id, id)).returning();
  await audit({ actorId: user.id, action: "enrollment.remove", entity: "enrollment", entityId: id, before: row });
});

/* ─────────────────────────────── Grading ─────────────────────────────── */

export const saveCategoryAction = defineAction(
  {
    ...ADMIN,
    schema: z.object({
      id: z.string().optional(),
      name: zs.text(80),
      nameAm: zs.optText(80),
      weight: zs.num(0, 100),
      expectedCount: z.coerce.number().int().min(0).max(50),
      defaultMaxMarks: zs.num(1, 1000),
      sortOrder: z.coerce.number().int().min(0).max(99).default(0),
    }),
  },
  async ({ id, weight, defaultMaxMarks, ...v }, { user }) => {
    const values = { ...v, weight: String(weight), defaultMaxMarks: String(defaultMaxMarks) };
    const before = id ? (await db.select().from(schema.assessmentCategory).where(eq(schema.assessmentCategory.id, id)))[0] : null;
    if (id) await db.update(schema.assessmentCategory).set(values).where(eq(schema.assessmentCategory.id, id));
    else await db.insert(schema.assessmentCategory).values(values);
    await audit({ actorId: user.id, action: "grading.category.save", entity: "assessment_category", entityId: id, before, after: values });
  },
);

export const deleteCategoryAction = defineAction({ ...ADMIN, schema: z.object({ id: zs.id }) }, async ({ id }, { t, user }) => {
  const [used] = await db.select({ id: schema.assessment.id }).from(schema.assessment).where(eq(schema.assessment.categoryId, id)).limit(1);
  if (used) throw new UserError(t.common.forbidden);
  await db.delete(schema.assessmentCategory).where(eq(schema.assessmentCategory.id, id));
  await audit({ actorId: user.id, action: "grading.category.delete", entity: "assessment_category", entityId: id });
});

export const saveScaleAction = defineAction(
  {
    ...ADMIN,
    schema: z.object({
      id: z.string().optional(),
      name: zs.text(60),
      passingPercent: zs.num(0, 100),
      bands: z.string().trim().min(1),
    }),
  },
  async ({ id, name, passingPercent, bands }, { user }) => {
    // bands: one per line "A 90 Excellent"
    const parsed = bands
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const m = l.match(/^(\S+)\s+(\d+(?:\.\d+)?)\s*(.*)$/);
        if (!m) throw new UserError(`Invalid band line: "${l}"`);
        return { label: m[1], minPercent: m[2], remark: m[3] || null };
      });
    await db.transaction(async (tx) => {
      let scaleId = id;
      if (scaleId) {
        await tx.update(schema.gradingScale).set({ name, passingPercent: String(passingPercent) }).where(eq(schema.gradingScale.id, scaleId));
        await tx.delete(schema.gradeBand).where(eq(schema.gradeBand.scaleId, scaleId));
      } else {
        const [s] = await tx.insert(schema.gradingScale).values({ name, passingPercent: String(passingPercent) }).returning();
        scaleId = s.id;
      }
      await tx.insert(schema.gradeBand).values(parsed.map((b) => ({ ...b, scaleId: scaleId! })));
    });
    await audit({ actorId: user.id, action: "grading.scale.save", entity: "grading_scale", entityId: id, after: { name, passingPercent, bands: parsed } });
  },
);

export const setDefaultScaleAction = defineAction({ ...ADMIN, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  await db.transaction(async (tx) => {
    await tx.update(schema.gradingScale).set({ isDefault: false });
    await tx.update(schema.gradingScale).set({ isDefault: true }).where(eq(schema.gradingScale.id, id));
  });
  await audit({ actorId: user.id, action: "grading.scale.default", entity: "grading_scale", entityId: id });
});

export const deleteScaleAction = defineAction({ ...ADMIN, schema: z.object({ id: zs.id }) }, async ({ id }, { t }) => {
  const [s] = await db.select().from(schema.gradingScale).where(eq(schema.gradingScale.id, id));
  if (s?.isDefault) throw new UserError(t.common.forbidden);
  await db.delete(schema.gradingScale).where(eq(schema.gradingScale.id, id));
});

/* ─────────────────────────── Site content / settings ─────────────────────────── */

const settingKeys = Object.keys(DEFAULT_SETTINGS) as (keyof typeof DEFAULT_SETTINGS)[];

export const saveSettingsAction = defineAction(
  { ...ADMIN, schema: z.record(z.string(), z.union([z.string(), z.array(z.string())])) },
  async (input, { user, t }) => {
    const rows: { key: string; value: unknown }[] = [];
    // Only keys present in the form are updated, so several forms can share this action.
    const present = settingKeys.filter((k) => k in input || (k === "teachersCanPublish" && "__publication" in input));
    for (const k of present) {
      const raw = input[k];
      if (k === "teachersCanPublish") {
        rows.push({ key: k, value: raw === "on" || raw === "true" });
        continue;
      }
      let v = String(Array.isArray(raw) ? raw[0] : (raw ?? "")).trim().slice(0, 4000);
      if (k === "heroVideo" && v) {
        const id = parseYouTubeId(v);
        if (!id) throw new UserError(t.online.invalidVideo);
        v = id;
      }
      if (["facebook", "youtube", "telegram", "tiktok"].includes(k) && v && !/^https?:\/\//i.test(v)) {
        throw new UserError(`${k}: https://…`);
      }
      if ((k === "mapLat" || k === "mapLng") && v) {
        const n = Number.parseFloat(v);
        const lim = k === "mapLat" ? 90 : 180;
        if (!Number.isFinite(n) || Math.abs(n) > lim) throw new UserError(`${k}: invalid coordinate`);
      }
      rows.push({ key: k, value: v });
    }
    for (const r of rows) {
      await db
        .insert(schema.siteSetting)
        .values({ key: r.key, value: r.value })
        .onConflictDoUpdate({ target: schema.siteSetting.key, set: { value: r.value } });
    }
    await audit({ actorId: user.id, action: "settings.update", entity: "site_setting", after: Object.fromEntries(rows.map((r) => [r.key, r.value])) });
    updateTag(SITE_TAG);
  },
);

export const saveProgramAction = defineAction(
  {
    ...ADMIN,
    schema: z.object({
      id: z.string().optional(),
      titleEn: zs.text(120),
      titleAm: zs.optText(120),
      descriptionEn: z.string().trim().max(1000).default(""),
      descriptionAm: zs.optText(1000),
      icon: z.string().max(20).default("book"),
      sortOrder: z.coerce.number().int().min(0).max(999).default(0),
      published: zs.bool,
    }),
  },
  async ({ id, ...v }) => {
    if (id) await db.update(schema.program).set(v).where(eq(schema.program.id, id));
    else await db.insert(schema.program).values(v);
    updateTag(SITE_TAG);
  },
);

export const deleteProgramAction = defineAction({ ...ADMIN, schema: z.object({ id: zs.id }) }, async ({ id }) => {
  await db.delete(schema.program).where(eq(schema.program.id, id));
  updateTag(SITE_TAG);
});

/* ─────────────────────────── Online video courses ─────────────────────────── */

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80);

export const saveOnlineCourseAction = defineAction(
  {
    ...ADMIN,
    schema: z.object({
      id: z.string().optional(),
      titleEn: zs.text(160),
      titleAm: zs.optText(160),
      slug: z.string().trim().max(80).optional(),
      descriptionEn: z.string().trim().max(3000).default(""),
      descriptionAm: zs.optText(3000),
      instructor: zs.optText(120),
      coverUrl: zs.url,
      visibility: z.enum(["public", "members"]),
      published: zs.bool,
      sortOrder: z.coerce.number().int().min(0).max(999).default(0),
    }),
  },
  async ({ id, slug, ...v }, { user }) => {
    const finalSlug = slugify(slug || v.titleEn) || `course-${Date.now()}`;
    const clash = await db
      .select({ id: schema.onlineCourse.id })
      .from(schema.onlineCourse)
      .where(id ? and(eq(schema.onlineCourse.slug, finalSlug), ne(schema.onlineCourse.id, id)) : eq(schema.onlineCourse.slug, finalSlug))
      .limit(1);
    const unique = clash.length ? `${finalSlug}-${Date.now().toString(36)}` : finalSlug;
    let newId = id;
    if (id) await db.update(schema.onlineCourse).set({ ...v, slug: unique }).where(eq(schema.onlineCourse.id, id));
    else newId = (await db.insert(schema.onlineCourse).values({ ...v, slug: unique }).returning())[0].id;
    await audit({ actorId: user.id, action: id ? "online_course.update" : "online_course.create", entity: "online_course", entityId: newId });
    updateTag(SITE_TAG);
    return { data: { id: newId } };
  },
);

export const deleteOnlineCourseAction = defineAction({ ...ADMIN, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  await db.delete(schema.onlineCourse).where(eq(schema.onlineCourse.id, id));
  await audit({ actorId: user.id, action: "online_course.delete", entity: "online_course", entityId: id });
  updateTag(SITE_TAG);
});

export const saveLessonAction = defineAction(
  {
    ...ADMIN,
    schema: z.object({
      id: z.string().optional(),
      courseId: zs.id,
      titleEn: zs.text(160),
      titleAm: zs.optText(160),
      summaryEn: zs.optText(3000),
      summaryAm: zs.optText(3000),
      videoUrl: z.string().trim().min(1),
      durationLabel: zs.optText(20),
      sortOrder: z.coerce.number().int().min(0).max(999).default(0),
    }),
  },
  async ({ id, ...v }, { t }) => {
    const vid = parseYouTubeId(v.videoUrl);
    if (!vid) throw new UserError(t.online.invalidVideo);
    const values = { ...v, videoUrl: `https://www.youtube.com/watch?v=${vid}` };
    if (id) await db.update(schema.onlineLesson).set(values).where(eq(schema.onlineLesson.id, id));
    else await db.insert(schema.onlineLesson).values(values);
    updateTag(SITE_TAG);
  },
);

export const deleteLessonAction = defineAction({ ...ADMIN, schema: z.object({ id: zs.id }) }, async ({ id }) => {
  await db.delete(schema.onlineLesson).where(eq(schema.onlineLesson.id, id));
  updateTag(SITE_TAG);
});
