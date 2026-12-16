"use server";

import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { defineAction, UserError, zs } from "@/lib/actions";
import { assertEnrolled } from "@/lib/access";
import { upsertMark } from "@/lib/marks";
import { deleteUpload, saveUpload, UploadError } from "@/lib/storage";

const STUDENT = { roles: ["student" as const] };

export const submitAssignmentAction = defineAction(
  {
    ...STUDENT,
    schema: z.object({ assignmentId: zs.id, text: zs.optText(20000), file: zs.file }),
  },
  async ({ assignmentId, text, file }, { user, t }) => {
    const [a] = await db.select().from(schema.assignment).where(eq(schema.assignment.id, assignmentId));
    if (!a || !a.published) throw new UserError(t.common.forbidden);
    await assertEnrolled(user, a.courseId);
    const [existing] = await db
      .select()
      .from(schema.submission)
      .where(and(eq(schema.submission.assignmentId, assignmentId), eq(schema.submission.studentId, user.id)));
    if (existing?.gradedAt) throw new UserError(t.teacher.graded);
    if (!text && !file && !existing?.filePath) throw new UserError(t.common.required);
    let fileInfo: Awaited<ReturnType<typeof saveUpload>> | null = null;
    if (file) {
      try {
        fileInfo = await saveUpload(file, "submissions");
      } catch (e) {
        throw new UserError(e instanceof UploadError && e.message === "too_large" ? "File is larger than 25 MB." : "This file type is not allowed.");
      }
    }
    const values = {
      text,
      submittedAt: new Date(),
      ...(fileInfo ? { filePath: fileInfo.key, fileName: fileInfo.fileName } : {}),
    };
    if (existing) {
      await db.update(schema.submission).set(values).where(eq(schema.submission.id, existing.id));
      if (fileInfo) await deleteUpload(existing.filePath);
    } else {
      await db.insert(schema.submission).values({ assignmentId, studentId: user.id, ...values });
    }
  },
);

async function quizForStudent(user: Parameters<typeof assertEnrolled>[0], quizId: string) {
  const [q] = await db.select().from(schema.quiz).where(eq(schema.quiz.id, quizId));
  if (!q || !q.published) throw new UserError("Not available");
  await assertEnrolled(user, q.courseId);
  const now = Date.now();
  if (q.opensAt && q.opensAt.getTime() > now) throw new UserError("Not open yet");
  if (q.closesAt && q.closesAt.getTime() < now) throw new UserError("Closed");
  return q;
}

export const startQuizAction = defineAction({ ...STUDENT, schema: z.object({ quizId: zs.id }) }, async ({ quizId }, { user }) => {
  await quizForStudent(user, quizId);
  await db.insert(schema.quizAttempt).values({ quizId, studentId: user.id }).onConflictDoNothing();
});

/** Auto-grades on submission. Answers: q:<id> (single) or q:<id>[] (multiple) or text (short). */
export const submitQuizAction = defineAction(
  { ...STUDENT, schema: z.object({ quizId: zs.id }).catchall(z.unknown()) },
  async (input, { user }) => {
    const q = await quizForStudent(user, input.quizId);
    const [attempt] = await db
      .select()
      .from(schema.quizAttempt)
      .where(and(eq(schema.quizAttempt.quizId, q.id), eq(schema.quizAttempt.studentId, user.id)));
    if (!attempt) throw new UserError("Start the quiz first");
    if (attempt.submittedAt) throw new UserError("Already submitted");
    // The client auto-submits at zero; 90 s of grace covers slow networks. Anything later is scored as blank.
    const late = !!q.timeLimitMinutes && Date.now() > attempt.startedAt.getTime() + q.timeLimitMinutes * 60_000 + 90_000;
    const questions = await db.select().from(schema.quizQuestion).where(eq(schema.quizQuestion.quizId, q.id)).orderBy(asc(schema.quizQuestion.sortOrder));
    const answers: Record<string, (number | string)[]> = {};
    let score = 0;
    let maxScore = 0;
    for (const qq of questions) {
      const pts = Number(qq.points);
      maxScore += pts;
      const raw = late ? undefined : input[`q:${qq.id}`];
      const given = (Array.isArray(raw) ? raw : raw === undefined ? [] : [raw]).map(String);
      if (qq.type === "short") {
        const ans = (given[0] ?? "").trim().slice(0, 500);
        answers[qq.id] = [ans];
        const ok = (qq.correct as string[]).some((c) => c.trim().toLowerCase() === ans.toLowerCase());
        if (ok && ans) score += pts;
      } else {
        const idx = given.map((g) => Number.parseInt(g, 10)).filter((n) => Number.isInteger(n) && n >= 0 && n < qq.options.length);
        answers[qq.id] = idx;
        const correct = new Set(qq.correct as number[]);
        const ok = idx.length === correct.size && idx.every((i) => correct.has(i));
        if (ok) score += pts;
      }
    }
    await db
      .update(schema.quizAttempt)
      .set({ answers, score: String(score), maxScore: String(maxScore), submittedAt: new Date() })
      .where(eq(schema.quizAttempt.id, attempt.id));
    if (q.assessmentId && maxScore > 0) {
      const [as] = await db.select().from(schema.assessment).where(eq(schema.assessment.id, q.assessmentId));
      if (as) await upsertMark(user, as.id, user.id, Math.round((score / maxScore) * Number(as.maxMarks) * 100) / 100, "quiz", "Quiz submitted by the student");
    }
    return { data: { score, maxScore } };
  },
);
