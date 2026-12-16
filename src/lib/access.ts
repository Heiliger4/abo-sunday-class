import "server-only";
import { and, asc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { ActionError } from "./errors";
import { inScope, isCourseAdmin, type Actor } from "./permissions";
import { onDate, teachingIn } from "@/domain/targets";

export type CourseInfo = {
  id: string;
  sectionId: string;
  subjectId: string;
  teacherId: string | null;
  description: string | null;
  subjectName: string;
  subjectNameAm: string | null;
  subjectCode: string;
  sectionName: string;
  levelId: string;
  levelName: string;
  levelNameAm: string | null;
  yearName: string;
  academicYearId: string;
  teacherName: string | null;
  teacherNameAm: string | null;
};

const courseSelect = {
  id: schema.course.id,
  sectionId: schema.course.sectionId,
  subjectId: schema.course.subjectId,
  teacherId: schema.course.teacherId,
  description: schema.course.description,
  subjectName: schema.subject.name,
  subjectNameAm: schema.subject.nameAm,
  subjectCode: schema.subject.code,
  sectionName: schema.section.name,
  levelId: schema.section.levelId,
  levelName: schema.level.name,
  levelNameAm: schema.level.nameAm,
  yearName: schema.academicYear.name,
  academicYearId: schema.section.academicYearId,
  teacherName: schema.user.name,
  teacherNameAm: schema.user.nameAm,
};

function courseQuery() {
  return db
    .select(courseSelect)
    .from(schema.course)
    .innerJoin(schema.subject, eq(schema.subject.id, schema.course.subjectId))
    .innerJoin(schema.section, eq(schema.section.id, schema.course.sectionId))
    .innerJoin(schema.level, eq(schema.level.id, schema.section.levelId))
    .innerJoin(schema.academicYear, eq(schema.academicYear.id, schema.section.academicYearId))
    .leftJoin(schema.user, eq(schema.user.id, schema.course.teacherId));
}

export async function getCourse(courseId: string): Promise<CourseInfo | null> {
  if (!/^[0-9a-f-]{36}$/i.test(courseId)) return null;
  const [c] = await courseQuery().where(eq(schema.course.id, courseId)).limit(1);
  return c ?? null;
}

/** Courses a teacher teaches; course admins get all courses of their grades this year. */
export async function coursesForTeacher(user: Actor): Promise<CourseInfo[]> {
  const scope = user.grants.course;
  const mine = user.grants.teaches ? eq(schema.course.teacherId, user.id) : undefined;
  const where = !isCourseAdmin(user)
    ? (mine ?? sql`false`)
    : or(and(eq(schema.academicYear.isCurrent, true), scope === "all" ? undefined : inArray(schema.section.levelId, scope)), mine);
  return courseQuery().where(where).orderBy(asc(schema.level.sortOrder), asc(schema.section.name));
}

/** Courses of every class the student is actively enrolled in; with `past`, of every class they ever finished as well. */
export async function coursesForStudent(studentId: string, past = false): Promise<CourseInfo[]> {
  const sections = await db
    .select({ id: schema.enrollment.sectionId })
    .from(schema.enrollment)
    .where(and(eq(schema.enrollment.studentId, studentId), past ? undefined : eq(schema.enrollment.status, "active")));
  if (!sections.length) return [];
  return courseQuery()
    .where(inArray(schema.course.sectionId, sections.map((s) => s.id)))
    .orderBy(asc(schema.subject.name));
}

/** The course's own teacher, or an admin of its grade. */
export const canTeach = (user: Actor, c: Pick<CourseInfo, "teacherId" | "levelId">) =>
  inScope(user.grants.course, c.levelId) || (user.grants.teaches && c.teacherId === user.id);

/** Teacher of the course or course admin; throws otherwise. */
export async function assertCanTeach(user: Actor, courseId: string): Promise<CourseInfo> {
  const c = await getCourse(courseId);
  if (!c) throw new ActionError("not_found");
  if (canTeach(user, c)) return c;
  throw new ActionError("forbidden");
}

export async function isEnrolled(studentId: string, sectionId: string) {
  const [e] = await db
    .select({ id: schema.enrollment.id })
    .from(schema.enrollment)
    .where(
      and(
        eq(schema.enrollment.studentId, studentId),
        eq(schema.enrollment.sectionId, sectionId),
        eq(schema.enrollment.status, "active"),
      ),
    )
    .limit(1);
  return !!e;
}

/** Student enrolled in the course's section; throws otherwise. */
export async function assertEnrolled(user: Actor, courseId: string): Promise<CourseInfo> {
  const c = await getCourse(courseId);
  if (!c || user.role !== "student" || !(await isEnrolled(user.id, c.sectionId))) throw new ActionError("forbidden");
  return c;
}

/** This year's classes a teacher belongs to (assigned, homeroom or teaching a subject); course admins get their grades. */
export async function sectionsForTeacher(user: Actor) {
  const scope = user.grants.course;
  return db
    .select({
      id: schema.section.id,
      name: schema.section.name,
      levelId: schema.section.levelId,
      levelName: schema.level.name,
      levelNameAm: schema.level.nameAm,
      levelOrder: schema.level.sortOrder,
    })
    .from(schema.section)
    .innerJoin(schema.level, eq(schema.level.id, schema.section.levelId))
    .innerJoin(schema.academicYear, eq(schema.academicYear.id, schema.section.academicYearId))
    .where(
      and(
        eq(schema.academicYear.isCurrent, true),
        isNull(schema.section.archivedAt),
        or(
          scope === "all" ? sql`true` : scope.length ? inArray(schema.section.levelId, scope) : undefined,
          user.grants.teaches ? teachingIn("section", user.id) : sql`false`,
        ),
      ),
    )
    .orderBy(asc(schema.level.sortOrder), asc(schema.section.name));
}

/** Students of a class: today's, or those who belonged to it on a given date. */
export async function rosterForSection(sectionId: string, date?: string) {
  const e = schema.enrollment;
  return db
    .selectDistinctOn([schema.user.name, schema.user.id], {
      id: schema.user.id,
      name: schema.user.name,
      nameAm: schema.user.nameAm,
      username: schema.user.username,
      phone: schema.user.phone,
      enrollmentId: e.id,
    })
    .from(e)
    .innerJoin(schema.user, eq(schema.user.id, e.studentId))
    .where(and(eq(e.sectionId, sectionId), date ? onDate(e, date) : eq(e.status, "active")))
    .orderBy(asc(schema.user.name), asc(schema.user.id));
}

export async function getCurrentYear() {
  const [y] = await db.select().from(schema.academicYear).where(eq(schema.academicYear.isCurrent, true)).limit(1);
  return y ?? null;
}

export async function termsForYear(yearId: string) {
  return db.select().from(schema.term).where(eq(schema.term.academicYearId, yearId)).orderBy(asc(schema.term.sortOrder));
}
