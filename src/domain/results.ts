import "server-only";
import { and, eq, inArray, max } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCourse, rosterForSection } from "@/lib/access";
import { audit } from "@/lib/audit";
import { ActionError, UserError } from "@/lib/errors";
import { computeResults } from "@/lib/grading";
import { inScope, type Actor } from "@/lib/permissions";
import { assertYearOpen } from "./placements";

async function courseYear(courseId: string) {
  const course = await getCourse(courseId);
  if (!course) throw new ActionError("not_found");
  const [y] = await db.select({ closedAt: schema.academicYear.closedAt }).from(schema.academicYear).where(eq(schema.academicYear.id, course.academicYearId));
  return { course, closed: !!y?.closedAt };
}

export async function assertCourseOpen(actor: Actor, courseId: string) {
  assertYearOpen(actor, (await courseYear(courseId)).closed);
}

/**
 * Freezes the computed results into a versioned snapshot that students can see.
 * Only the course admin of the grade may, and only when the weights in use add up to 100.
 */
export async function publishResults(actor: Actor, courseId: string, termId: string) {
  const { course, closed } = await courseYear(courseId);
  if (!inScope(actor.grants.course, course.levelId)) throw new ActionError("forbidden");
  assertYearOpen(actor, closed);
  const [term] = await db.select({ yearId: schema.term.academicYearId }).from(schema.term).where(eq(schema.term.id, termId));
  if (term?.yearId !== course.academicYearId) throw new ActionError("not_found");
  const roster = await rosterForSection(course.sectionId);
  const { rules, rows, usedWeight, missing } = await computeResults(courseId, termId, roster.map((r) => ({ id: r.id, name: r.name })));
  if (usedWeight !== 100) throw new UserError("weightsNot100", { n: usedWeight });
  if (!rows.length) throw new UserError("noStudents");
  const p = schema.gradePublication;
  const here = and(eq(p.courseId, courseId), eq(p.termId, termId));
  return db.transaction(async (tx) => {
    const [{ last }] = await tx.select({ last: max(p.version) }).from(p).where(here);
    const version = (last ?? 0) + 1;
    await tx.update(p).set({ isCurrent: false }).where(here);
    await tx.insert(p).values({ courseId, termId, version, isCurrent: true, rules, rows, publishedBy: actor.id });
    await audit({ actorId: actor.id, action: "grades.publish", entity: "course", entityId: courseId, after: { termId, version, students: rows.length, missing } }, tx);
    return { version, missing };
  });
}

/** A course's own weights. They must add up to 100, so they can never block or distort a result later. */
export async function saveCourseWeights(actor: Actor, courseId: string, weights: Record<string, number>) {
  const { course, closed } = await courseYear(courseId);
  if (!inScope(actor.grants.course, course.levelId) && !(actor.grants.teaches && course.teacherId === actor.id)) throw new ActionError("forbidden");
  assertYearOpen(actor, closed);
  const cats = await db.select({ id: schema.assessmentCategory.id }).from(schema.assessmentCategory);
  const values = cats.map((c) => ({ courseId, categoryId: c.id, weight: weights[c.id] ?? 0 }));
  if (values.some((v) => !Number.isFinite(v.weight) || v.weight < 0 || v.weight > 100)) throw new UserError("weightsNot100", { n: "?" });
  const sum = Math.round(values.reduce((n, v) => n + v.weight, 0) * 100) / 100;
  if (sum !== 100) throw new UserError("weightsNot100", { n: sum });
  await db.transaction(async (tx) => {
    const before = await tx.delete(schema.courseWeight).where(eq(schema.courseWeight.courseId, courseId)).returning();
    await tx.insert(schema.courseWeight).values(values.map((v) => ({ ...v, weight: String(v.weight) })));
    await audit({ actorId: actor.id, action: "course.weights", entity: "course", entityId: courseId, before, after: values }, tx);
  });
}

export type FinalPart = { courseId: string; subject: string; subjectAm: string | null; term: string; percent: number };
export type FinalResult = { total: number; parts: FinalPart[] };

/**
 * The year's final result out of 100, always computed from the published results:
 * each subject is the mean of its published terms, the total is the mean of the subjects.
 * Students without any published result are not in the map.
 */
export async function finalResults(yearId: string, studentIds?: string[]): Promise<Map<string, FinalResult>> {
  const p = schema.gradePublication;
  const pubs = await db
    .select({ courseId: p.courseId, rows: p.rows, subjectId: schema.subject.id, subject: schema.subject.name, subjectAm: schema.subject.nameAm, term: schema.term.name })
    .from(p)
    .innerJoin(schema.course, eq(schema.course.id, p.courseId))
    .innerJoin(schema.subject, eq(schema.subject.id, schema.course.subjectId))
    .innerJoin(schema.section, eq(schema.section.id, schema.course.sectionId))
    .innerJoin(schema.term, eq(schema.term.id, p.termId))
    .where(and(eq(p.isCurrent, true), eq(schema.section.academicYearId, yearId)));
  const want = studentIds ? new Set(studentIds) : null;
  const by = new Map<string, (FinalPart & { subjectId: string })[]>();
  for (const { rows, ...pub } of pubs) {
    for (const r of rows) {
      if (want && !want.has(r.studentId)) continue;
      const list = by.get(r.studentId) ?? [];
      list.push({ ...pub, percent: r.percent });
      by.set(r.studentId, list);
    }
  }
  return new Map([...by].map(([id, parts]) => [id, { total: yearTotal(parts), parts }]));
}

/** Mean of the subjects, each the mean of its terms. */
export function yearTotal(parts: { subjectId: string; percent: number }[]) {
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const subjects = new Map<string, number[]>();
  for (const x of parts) subjects.set(x.subjectId, [...(subjects.get(x.subjectId) ?? []), x.percent]);
  return Math.round(mean([...subjects.values()].map(mean)) * 10) / 10;
}

/** Subjects of a class that have no published result at all yet. */
export async function unpublishedCourses(sectionId: string) {
  const courses = await db
    .select({ id: schema.course.id, subject: schema.subject.name, subjectAm: schema.subject.nameAm })
    .from(schema.course)
    .innerJoin(schema.subject, eq(schema.subject.id, schema.course.subjectId))
    .where(eq(schema.course.sectionId, sectionId));
  if (!courses.length) return [];
  const pubs = await db
    .select({ courseId: schema.gradePublication.courseId })
    .from(schema.gradePublication)
    .where(and(eq(schema.gradePublication.isCurrent, true), inArray(schema.gradePublication.courseId, courses.map((c) => c.id))));
  const done = new Set(pubs.map((p) => p.courseId));
  return courses.filter((c) => !done.has(c.id));
}
