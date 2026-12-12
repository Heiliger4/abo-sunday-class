"use server";

import { and, desc, eq, max, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { defineAction, UserError, zs } from "@/lib/actions";
import { assertCanTakeAttendance, assertCanTeach, rosterForSection } from "@/lib/access";
import { audit } from "@/lib/audit";
import { upsertMark } from "@/lib/marks";
import { computeResults } from "@/lib/grading";
import { getSiteSettings } from "@/lib/site";
import { deleteUpload, saveUpload, UploadError } from "@/lib/storage";
import { parseYouTubeId } from "@/lib/youtube";

const STAFF = { roles: ["admin" as const, "teacher" as const] };

function uploadMessage(e: unknown) {
  if (e instanceof UploadError) {
    if (e.message === "too_large") return "File is larger than 25 MB.";
    if (e.message === "type_not_allowed") return "This file type is not allowed.";
  }
  return null;
}

/* ─────────────────────────────── Materials ─────────────────────────────── */

export const createMaterialAction = defineAction(
  {
    ...STAFF,
    schema: z.object({
      courseId: zs.id,
      topic: z.string().trim().max(120).default("General"),
      title: zs.text(200),
      description: zs.optText(2000),
      kind: z.enum(["file", "link", "video"]),
      url: zs.url,
      file: zs.file,
      published: zs.bool,
    }),
  },
  async (input, { user, t }) => {
    await assertCanTeach(user, input.courseId);
    let fileInfo: Awaited<ReturnType<typeof saveUpload>> | null = null;
    let url = input.url;
    if (input.kind === "file") {
      if (!input.file) throw new UserError(t.common.required);
      try {
        fileInfo = await saveUpload(input.file, "materials");
      } catch (e) {
        throw new UserError(uploadMessage(e) ?? t.common.error);
      }
    } else if (input.kind === "video") {
      const id = parseYouTubeId(url);
      if (!id) throw new UserError(t.online.invalidVideo);
      url = `https://www.youtube.com/watch?v=${id}`;
    } else if (!url) throw new UserError(t.common.required);

    await db.insert(schema.material).values({
      courseId: input.courseId,
      topic: input.topic || "General",
      title: input.title,
      description: input.description,
      kind: input.kind,
      url: input.kind === "file" ? null : url,
      filePath: fileInfo?.key ?? null,
      fileName: fileInfo?.fileName ?? null,
      mimeType: fileInfo?.mimeType ?? null,
      size: fileInfo?.size ?? null,
      published: input.published,
      createdBy: user.id,
    });
  },
);

export const toggleMaterialAction = defineAction({ ...STAFF, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  const [m] = await db.select().from(schema.material).where(eq(schema.material.id, id));
  if (!m) return;
  await assertCanTeach(user, m.courseId);
  await db.update(schema.material).set({ published: !m.published }).where(eq(schema.material.id, id));
});

export const deleteMaterialAction = defineAction({ ...STAFF, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  const [m] = await db.select().from(schema.material).where(eq(schema.material.id, id));
  if (!m) return;
  await assertCanTeach(user, m.courseId);
  await db.delete(schema.material).where(eq(schema.material.id, id));
  await deleteUpload(m.filePath);
});

/* ─────────────────────────────── Assignments ─────────────────────────────── */

export const saveAssignmentAction = defineAction(
  {
    ...STAFF,
    schema: z.object({
      id: z.string().optional(),
      courseId: zs.id,
      title: zs.text(200),
      instructions: z.string().trim().max(10000).default(""),
      resourceUrl: zs.url,
      dueAt: zs.optDateTime,
      maxScore: zs.num(1, 1000),
      assessmentId: z
        .string()
        .optional()
        .transform((v) => (v ? v : null)),
      published: zs.bool,
      file: zs.file,
    }),
  },
  async ({ id, file, maxScore, ...v }, { user, t }) => {
    await assertCanTeach(user, v.courseId);
    if (v.assessmentId) {
      const [a] = await db.select().from(schema.assessment).where(eq(schema.assessment.id, v.assessmentId));
      if (!a || a.courseId !== v.courseId) throw new UserError(t.common.forbidden);
    }
    let attachment: { attachmentPath: string; attachmentName: string } | Record<string, never> = {};
    if (file) {
      try {
        const f = await saveUpload(file, "assignments");
        attachment = { attachmentPath: f.key, attachmentName: f.fileName };
      } catch (e) {
        throw new UserError(uploadMessage(e) ?? t.common.error);
      }
    }
    const values = { ...v, maxScore: String(maxScore), ...attachment };
    if (id) {
      const [existing] = await db.select().from(schema.assignment).where(eq(schema.assignment.id, id));
      if (!existing || existing.courseId !== v.courseId) throw new UserError(t.common.forbidden);
      await db.update(schema.assignment).set(values).where(eq(schema.assignment.id, id));
      if ("attachmentPath" in attachment) await deleteUpload(existing.attachmentPath);
    } else {
      await db.insert(schema.assignment).values(values);
    }
  },
);

export const deleteAssignmentAction = defineAction({ ...STAFF, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  const [a] = await db.select().from(schema.assignment).where(eq(schema.assignment.id, id));
  if (!a) return;
  await assertCanTeach(user, a.courseId);
  const subs = await db.select({ p: schema.submission.filePath }).from(schema.submission).where(eq(schema.submission.assignmentId, id));
  await db.delete(schema.assignment).where(eq(schema.assignment.id, id));
  await Promise.all([deleteUpload(a.attachmentPath), ...subs.map((s) => deleteUpload(s.p))]);
  await audit({ actorId: user.id, action: "assignment.delete", entity: "assignment", entityId: id, before: { title: a.title } });
});

/** Score a submission; mirrors the score into the linked gradebook column. */
export const gradeSubmissionAction = defineAction(
  {
    ...STAFF,
    schema: z.object({
      assignmentId: zs.id,
      studentId: z.string().min(1),
      score: zs.optNum(0, 1000),
      feedback: zs.optText(5000),
    }),
  },
  async ({ assignmentId, studentId, score, feedback }, { user, t }) => {
    const [a] = await db.select().from(schema.assignment).where(eq(schema.assignment.id, assignmentId));
    if (!a) throw new UserError(t.common.error);
    await assertCanTeach(user, a.courseId);
    if (score !== null && score > Number(a.maxScore)) throw new UserError(`≤ ${a.maxScore}`);
    const [existing] = await db
      .select()
      .from(schema.submission)
      .where(and(eq(schema.submission.assignmentId, assignmentId), eq(schema.submission.studentId, studentId)));
    const values = {
      score: score === null ? null : String(score),
      feedback,
      gradedAt: score === null ? null : new Date(),
    };
    if (existing) await db.update(schema.submission).set(values).where(eq(schema.submission.id, existing.id));
    else await db.insert(schema.submission).values({ assignmentId, studentId, ...values });

    if (a.assessmentId && score !== null) {
      const [as] = await db.select().from(schema.assessment).where(eq(schema.assessment.id, a.assessmentId));
      if (as) {
        const scaled = Math.round((score / Number(a.maxScore)) * Number(as.maxMarks) * 100) / 100;
        await upsertMark(user.id, as.id, studentId, scaled, "assignment");
      }
    }
    await audit({
      actorId: user.id,
      action: "submission.grade",
      entity: "submission",
      entityId: existing?.id ?? null,
      before: existing ? { score: existing.score } : null,
      after: { score, assignmentId, studentId },
    });
  },
);

/* ─────────────────────────────── Quizzes ─────────────────────────────── */

export const saveQuizAction = defineAction(
  {
    ...STAFF,
    schema: z.object({
      id: z.string().optional(),
      courseId: zs.id,
      title: zs.text(200),
      description: zs.optText(3000),
      opensAt: zs.optDateTime,
      closesAt: zs.optDateTime,
      timeLimitMinutes: zs.optNum(1, 600),
      assessmentId: z
        .string()
        .optional()
        .transform((v) => (v ? v : null)),
    }),
  },
  async ({ id, ...v }, { user, t }) => {
    await assertCanTeach(user, v.courseId);
    if (v.assessmentId) {
      const [a] = await db.select().from(schema.assessment).where(eq(schema.assessment.id, v.assessmentId));
      if (!a || a.courseId !== v.courseId) throw new UserError(t.common.forbidden);
    }
    if (id) {
      const [q] = await db.select().from(schema.quiz).where(eq(schema.quiz.id, id));
      if (!q || q.courseId !== v.courseId) throw new UserError(t.common.forbidden);
      await db.update(schema.quiz).set(v).where(eq(schema.quiz.id, id));
      return;
    }
    const [q] = await db.insert(schema.quiz).values(v).returning();
    return { data: { id: q.id } };
  },
);

async function quizForStaff(user: Parameters<typeof assertCanTeach>[0], quizId: string) {
  const [q] = await db.select().from(schema.quiz).where(eq(schema.quiz.id, quizId));
  if (!q) throw new UserError("Not found");
  await assertCanTeach(user, q.courseId);
  return q;
}

export const toggleQuizAction = defineAction({ ...STAFF, schema: z.object({ id: zs.id }) }, async ({ id }, { user, t }) => {
  const q = await quizForStaff(user, id);
  if (!q.published) {
    const [one] = await db.select({ id: schema.quizQuestion.id }).from(schema.quizQuestion).where(eq(schema.quizQuestion.quizId, id)).limit(1);
    if (!one) throw new UserError(t.teacher.addQuestion);
  }
  await db.update(schema.quiz).set({ published: !q.published }).where(eq(schema.quiz.id, id));
});

export const deleteQuizAction = defineAction({ ...STAFF, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  const q = await quizForStaff(user, id);
  await db.delete(schema.quiz).where(eq(schema.quiz.id, id));
  await audit({ actorId: user.id, action: "quiz.delete", entity: "quiz", entityId: id, before: { title: q.title } });
});

export const addQuestionAction = defineAction(
  {
    ...STAFF,
    schema: z.object({
      quizId: zs.id,
      prompt: zs.text(2000),
      type: z.enum(["single", "multiple", "true_false", "short"]),
      options: z.string().optional().default(""),
      correct: z.string().trim().min(1),
      points: zs.num(0.5, 100),
    }),
  },
  async ({ quizId, prompt, type, options, correct, points }, { user }) => {
    await quizForStaff(user, quizId);
    let opts: string[] = [];
    let corr: (number | string)[] = [];
    if (type === "short") {
      corr = correct
        .split("|")
        .map((s) => s.trim())
        .filter(Boolean);
    } else {
      opts =
        type === "true_false"
          ? ["True", "False"]
          : options
              .split(/\r?\n/)
              .map((s) => s.trim())
              .filter(Boolean);
      if (opts.length < 2) throw new UserError("At least two options are required.");
      if (type === "true_false" && /^(true|false)$/i.test(correct)) corr = [/^true$/i.test(correct) ? 0 : 1];
      else
        corr = correct
          .split(",")
          .map((s) => Number.parseInt(s.trim(), 10) - 1)
          .filter((n) => Number.isInteger(n) && n >= 0 && n < opts.length);
      if (!corr.length) throw new UserError("Correct answer must be option number(s), e.g. 1 or 1,3.");
      if (type !== "multiple") corr = corr.slice(0, 1);
    }
    const [{ m }] = await db.select({ m: max(schema.quizQuestion.sortOrder) }).from(schema.quizQuestion).where(eq(schema.quizQuestion.quizId, quizId));
    await db.insert(schema.quizQuestion).values({
      quizId,
      prompt,
      type,
      options: opts,
      correct: corr,
      points: String(points),
      sortOrder: (m ?? 0) + 1,
    });
  },
);

export const deleteQuestionAction = defineAction({ ...STAFF, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  const [qq] = await db.select().from(schema.quizQuestion).where(eq(schema.quizQuestion.id, id));
  if (!qq) return;
  await quizForStaff(user, qq.quizId);
  await db.delete(schema.quizQuestion).where(eq(schema.quizQuestion.id, id));
});

/* ─────────────────────────────── Gradebook ─────────────────────────────── */

export const saveAssessmentAction = defineAction(
  {
    ...STAFF,
    schema: z.object({
      id: z.string().optional(),
      courseId: zs.id,
      termId: zs.id,
      categoryId: zs.id,
      name: zs.text(120),
      maxMarks: zs.num(1, 1000),
      heldOn: zs.optDate,
    }),
  },
  async ({ id, maxMarks, ...v }, { user, t }) => {
    const course = await assertCanTeach(user, v.courseId);
    const [term] = await db.select().from(schema.term).where(eq(schema.term.id, v.termId));
    if (!term || term.academicYearId !== course.academicYearId) throw new UserError(t.common.forbidden);
    const values = { ...v, maxMarks: String(maxMarks) };
    if (id) {
      const [a] = await db.select().from(schema.assessment).where(eq(schema.assessment.id, id));
      if (!a || a.courseId !== v.courseId) throw new UserError(t.common.forbidden);
      await db.update(schema.assessment).set(values).where(eq(schema.assessment.id, id));
      await audit({ actorId: user.id, action: "assessment.update", entity: "assessment", entityId: id, before: a, after: values });
    } else {
      await db.insert(schema.assessment).values(values);
    }
  },
);

export const deleteAssessmentAction = defineAction({ ...STAFF, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  const [a] = await db.select().from(schema.assessment).where(eq(schema.assessment.id, id));
  if (!a) return;
  await assertCanTeach(user, a.courseId);
  const marks = await db.select().from(schema.mark).where(eq(schema.mark.assessmentId, id));
  await db.delete(schema.assessment).where(eq(schema.assessment.id, id));
  await audit({ actorId: user.id, action: "assessment.delete", entity: "assessment", entityId: id, before: { ...a, marks } });
});

/** Bulk save of the gradebook grid. Inputs are named m:<assessmentId>:<studentId>. */
export const saveMarksAction = defineAction(
  { ...STAFF, schema: z.object({ courseId: zs.id, termId: zs.id }).catchall(z.unknown()) },
  async (input, { user, t }) => {
    const course = await assertCanTeach(user, input.courseId);
    const assessments = await db
      .select()
      .from(schema.assessment)
      .where(and(eq(schema.assessment.courseId, input.courseId), eq(schema.assessment.termId, input.termId)));
    const byId = new Map(assessments.map((a) => [a.id, a]));
    const roster = new Set((await rosterForSection(course.sectionId)).map((s) => s.id));
    let changed = 0;
    for (const [key, raw] of Object.entries(input)) {
      if (!key.startsWith("m:")) continue;
      const [, aId, sId] = key.split(":");
      const a = byId.get(aId);
      if (!a || !roster.has(sId)) continue;
      const str = String(raw ?? "").trim();
      const score = str === "" ? null : Number(str);
      if (score !== null && (!Number.isFinite(score) || score < 0 || score > Number(a.maxMarks))) {
        throw new UserError(`${a.name}: 0 – ${Number(a.maxMarks)}`);
      }
      if (await upsertMark(user.id, aId, sId, score, "gradebook")) changed++;
    }
    return { message: `${t.common.saved} (${changed})` };
  },
);

/** Freeze the computed results into a versioned, immutable snapshot that students can see. */
export const publishGradesAction = defineAction(
  { ...STAFF, schema: z.object({ courseId: zs.id, termId: zs.id }) },
  async ({ courseId, termId }, { user, t }) => {
    const course = await assertCanTeach(user, courseId);
    if (user.role !== "admin") {
      const s = await getSiteSettings();
      if (!s.teachersCanPublish) throw new UserError(t.common.forbidden);
    }
    const roster = await rosterForSection(course.sectionId);
    const { rules, rows } = await computeResults(courseId, termId, roster.map((r) => ({ id: r.id, name: r.name })));
    const [last] = await db
      .select({ version: schema.gradePublication.version })
      .from(schema.gradePublication)
      .where(and(eq(schema.gradePublication.courseId, courseId), eq(schema.gradePublication.termId, termId)))
      .orderBy(desc(schema.gradePublication.version))
      .limit(1);
    const version = (last?.version ?? 0) + 1;
    await db.transaction(async (tx) => {
      await tx
        .update(schema.gradePublication)
        .set({ isCurrent: false })
        .where(and(eq(schema.gradePublication.courseId, courseId), eq(schema.gradePublication.termId, termId)));
      await tx.insert(schema.gradePublication).values({ courseId, termId, version, isCurrent: true, rules, rows, publishedBy: user.id });
    });
    await audit({ actorId: user.id, action: "grades.publish", entity: "course", entityId: courseId, after: { termId, version, students: rows.length } });
  },
);

/* ─────────────────────────────── Attendance ─────────────────────────────── */

export const saveAttendanceAction = defineAction(
  { ...STAFF, schema: z.object({ sectionId: zs.id, date: zs.date }).catchall(z.unknown()) },
  async (input, { user }) => {
    await assertCanTakeAttendance(user, input.sectionId);
    const roster = new Set((await rosterForSection(input.sectionId)).map((s) => s.id));
    const rows: { studentId: string; status: "present" | "absent" | "late" | "excused"; note: string | null }[] = [];
    for (const [k, v] of Object.entries(input)) {
      if (!k.startsWith("s:")) continue;
      const sid = k.slice(2);
      if (!roster.has(sid)) continue;
      const status = String(v);
      if (!["present", "absent", "late", "excused"].includes(status)) continue;
      const note = String(input[`n:${sid}`] ?? "").trim().slice(0, 300) || null;
      rows.push({ studentId: sid, status: status as (typeof rows)[number]["status"], note });
    }
    if (!rows.length) return;
    await db
      .insert(schema.attendance)
      .values(rows.map((r) => ({ ...r, sectionId: input.sectionId, date: input.date, recordedBy: user.id })))
      .onConflictDoUpdate({
        target: [schema.attendance.sectionId, schema.attendance.date, schema.attendance.studentId],
        set: {
          status: sqlExcluded("status"),
          note: sqlExcluded("note"),
          recordedBy: user.id,
        },
      });
    await audit({ actorId: user.id, action: "attendance.save", entity: "section", entityId: input.sectionId, after: { date: input.date, count: rows.length } });
  },
);

function sqlExcluded(col: string) {
  return sql.raw(`excluded.${col}`);
}
