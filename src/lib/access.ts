import "server-only";
import { and, asc, eq, inArray, or } from "drizzle-orm";
import { db, schema } from "@/db";
import type { CurrentUser } from "./session";
import { ActionError } from "./session";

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
  levelName: string;
  levelNameAm: string | null;
  yearName: string;
  academicYearId: string;
  teacherName: string | null;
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
  levelName: schema.level.name,
  levelNameAm: schema.level.nameAm,
  yearName: schema.academicYear.name,
  academicYearId: schema.section.academicYearId,
  teacherName: schema.user.name,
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

/** Courses a teacher teaches (admins: all courses of the current year). */
export async function coursesForTeacher(user: CurrentUser): Promise<CourseInfo[]> {
  const q = courseQuery();
  if (user.role === "admin") return q.where(eq(schema.academicYear.isCurrent, true)).orderBy(asc(schema.level.sortOrder), asc(schema.section.name));
  return q.where(eq(schema.course.teacherId, user.id)).orderBy(asc(schema.level.sortOrder), asc(schema.section.name));
}

/** Courses of every section the student is actively enrolled in. */
export async function coursesForStudent(studentId: string): Promise<CourseInfo[]> {
  const sections = await db
    .select({ id: schema.enrollment.sectionId })
    .from(schema.enrollment)
    .where(and(eq(schema.enrollment.studentId, studentId), eq(schema.enrollment.status, "active")));
  if (!sections.length) return [];
  return courseQuery()
    .where(inArray(schema.course.sectionId, sections.map((s) => s.id)))
    .orderBy(asc(schema.subject.name));
}

/** Teacher of the course or admin; throws otherwise. */
export async function assertCanTeach(user: CurrentUser, courseId: string): Promise<CourseInfo> {
  const c = await getCourse(courseId);
  if (!c) throw new ActionError("not_found");
  if (user.role === "admin" || (user.role === "teacher" && c.teacherId === user.id)) return c;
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
export async function assertEnrolled(user: CurrentUser, courseId: string): Promise<CourseInfo> {
  const c = await getCourse(courseId);
  if (!c || user.role !== "student" || !(await isEnrolled(user.id, c.sectionId))) throw new ActionError("forbidden");
  return c;
}

/** Sections a teacher may take attendance for: homeroom or any section they teach in. */
export async function sectionsForTeacher(user: CurrentUser) {
  const base = db
    .selectDistinct({
      id: schema.section.id,
      name: schema.section.name,
      levelName: schema.level.name,
      levelNameAm: schema.level.nameAm,
      levelOrder: schema.level.sortOrder,
    })
    .from(schema.section)
    .innerJoin(schema.level, eq(schema.level.id, schema.section.levelId))
    .innerJoin(schema.academicYear, eq(schema.academicYear.id, schema.section.academicYearId))
    .leftJoin(schema.course, eq(schema.course.sectionId, schema.section.id));
  if (user.role === "admin") return base.where(eq(schema.academicYear.isCurrent, true)).orderBy(asc(schema.level.sortOrder), asc(schema.section.name));
  return base
    .where(
      and(
        eq(schema.academicYear.isCurrent, true),
        or(eq(schema.section.homeroomTeacherId, user.id), eq(schema.course.teacherId, user.id)),
      ),
    )
    .orderBy(asc(schema.level.sortOrder), asc(schema.section.name));
}

export async function assertCanTakeAttendance(user: CurrentUser, sectionId: string) {
  if (user.role === "admin") return;
  const allowed = await sectionsForTeacher(user);
  if (!allowed.some((s) => s.id === sectionId)) throw new ActionError("forbidden");
}

export async function rosterForSection(sectionId: string) {
  return db
    .select({
      id: schema.user.id,
      name: schema.user.name,
      nameAm: schema.user.nameAm,
      username: schema.user.username,
      phone: schema.user.phone,
      enrollmentId: schema.enrollment.id,
    })
    .from(schema.enrollment)
    .innerJoin(schema.user, eq(schema.user.id, schema.enrollment.studentId))
    .where(and(eq(schema.enrollment.sectionId, sectionId), eq(schema.enrollment.status, "active")))
    .orderBy(asc(schema.user.name));
}

export async function getCurrentYear() {
  const [y] = await db.select().from(schema.academicYear).where(eq(schema.academicYear.isCurrent, true)).limit(1);
  return y ?? null;
}

export async function termsForYear(yearId: string) {
  return db.select().from(schema.term).where(eq(schema.term.academicYearId, yearId)).orderBy(asc(schema.term.sortOrder));
}
