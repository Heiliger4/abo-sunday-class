import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { pillarSql } from "@/domain/schedule";
import { coursesForStudent } from "./access";

/** Everything below is scoped to the signed-in student's own enrollments and records. */
export async function studentOverview(studentId: string) {
  const [courses, allCourses] = await Promise.all([coursesForStudent(studentId), coursesForStudent(studentId, true)]);
  const ids = courses.map((c) => c.id);
  // Results stay readable after a transfer or a promotion.
  const everIds = allCourses.map((c) => c.id);
  const [assignments, subs, quizzes, attempts, pubs] = everIds.length
    ? await Promise.all([
        db
          .select()
          .from(schema.assignment)
          .where(and(inArray(schema.assignment.courseId, ids), eq(schema.assignment.published, true)))
          .orderBy(desc(schema.assignment.createdAt)),
        db.select().from(schema.submission).where(eq(schema.submission.studentId, studentId)),
        db
          .select()
          .from(schema.quiz)
          .where(and(inArray(schema.quiz.courseId, ids), eq(schema.quiz.published, true)))
          .orderBy(desc(schema.quiz.createdAt)),
        db.select().from(schema.quizAttempt).where(eq(schema.quizAttempt.studentId, studentId)),
        db
          .select({
            courseId: schema.gradePublication.courseId,
            termId: schema.gradePublication.termId,
            termName: schema.term.name,
            version: schema.gradePublication.version,
            publishedAt: schema.gradePublication.publishedAt,
            rows: schema.gradePublication.rows,
            rules: schema.gradePublication.rules,
          })
          .from(schema.gradePublication)
          .innerJoin(schema.term, eq(schema.term.id, schema.gradePublication.termId))
          .where(and(inArray(schema.gradePublication.courseId, everIds), eq(schema.gradePublication.isCurrent, true))),
      ])
    : [[], [], [], [], []];
  const subBy = new Map(subs.map((s) => [s.assignmentId, s]));
  const attemptBy = new Map(attempts.map((a) => [a.quizId, a]));
  // Only this student's row ever leaves this function.
  const grades = pubs
    .map((p) => {
      const mine = p.rows.find((r) => r.studentId === studentId);
      const { rows: _all, ...rest } = p;
      void _all;
      return mine ? { ...rest, mine } : null;
    })
    .filter((g): g is NonNullable<typeof g> => g !== null);
  return { courses, allCourses, assignments, subBy, quizzes, attemptBy, grades };
}

export async function attendanceFor(studentId: string) {
  return db
    .select({ date: schema.attendance.date, status: schema.attendance.status, note: schema.attendance.note, pillar: pillarSql })
    .from(schema.attendance)
    .innerJoin(schema.activitySession, eq(schema.activitySession.id, schema.attendance.sessionId))
    .where(eq(schema.attendance.studentId, studentId))
    .orderBy(desc(schema.attendance.date));
}
