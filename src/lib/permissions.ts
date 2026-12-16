import "server-only";
import { and, eq, gte, isNull, lte, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Role } from "./auth";
import { ActionError } from "./errors";

/** "all" = the whole pillar; a list = only those grades, groups, levels or departments; [] = no access. */
export type Scope = "all" | string[];

export type Grants = {
  main: boolean;
  /** ids of grades (level) */
  course: Scope;
  /** ids of hymn groups */
  hymn: Scope;
  /** ids of Abinet levels */
  abinet: Scope;
  /** ids of service departments */
  department: Scope;
  /** May prepare servants, history and gallery drafts for the whole church. Publishing is for the main admin. */
  content: boolean;
  /** Has an active teacher profile, or is a teacher by main role. */
  teaches: boolean;
};

/** Whoever does something: just the parts of the signed-in user that permissions depend on. */
export type Actor = { id: string; role: Role; grants: Grants };

export type Pillar = "course" | "hymn" | "abinet" | "department";
export const PILLARS: Pillar[] = ["course", "hymn", "abinet", "department"];

/** Today in Addis Ababa, as the database compares dates. */
export const todaySql = sql`(now() at time zone 'Africa/Addis_Ababa')::date`;

export async function loadGrants(userId: string, role: Role): Promise<Grants> {
  if (role === "admin") {
    return { main: true, course: "all", hymn: "all", abinet: "all", department: "all", content: true, teaches: false };
  }
  const a = schema.adminAssignment;
  const [rows, [teacher]] = await Promise.all([
    db
      .select()
      .from(a)
      .where(and(eq(a.userId, userId), eq(a.status, "active"), lte(a.startDate, todaySql), or(isNull(a.endDate), gte(a.endDate, todaySql)))),
    db.select({ status: schema.teacherProfile.status }).from(schema.teacherProfile).where(eq(schema.teacherProfile.userId, userId)),
  ]);
  const scope = (r: Pillar, col: "levelId" | "hymnGroupId" | "abinetLevelId" | "departmentId"): Scope => {
    const mine = rows.filter((x) => x.role === r);
    // An empty scope column means the whole pillar. Departments always name one (database check).
    return r !== "department" && mine.some((x) => !x[col]) ? "all" : mine.flatMap((x) => (x[col] ? [x[col]] : []));
  };
  return {
    main: false,
    course: scope("course", "levelId"),
    hymn: scope("hymn", "hymnGroupId"),
    abinet: scope("abinet", "abinetLevelId"),
    department: scope("department", "departmentId"),
    content: role === "media" || rows.some((x) => x.role === "content"),
    teaches: teacher ? teacher.status === "active" : role === "teacher",
  };
}

export const inScope = (scope: Scope, id: string | null | undefined) => scope === "all" || (!!id && scope.includes(id));
export const hasAny = (scope: Scope) => scope === "all" || scope.length > 0;

/* Questions pages and actions ask. */
export const isMain = (u: Actor) => u.grants.main;
export const isCourseAdmin = (u: Actor) => hasAny(u.grants.course);
/** Subjects, years, grading rules and the like belong to the whole school, not to one grade. */
export const isFullCourseAdmin = (u: Actor) => u.grants.course === "all";
export const isPillarAdmin = (u: Actor) => PILLARS.some((p) => hasAny(u.grants[p]));
export const isTeacher = (u: Actor) => u.grants.teaches;
/** Anyone who works with students in some way. */
export const isStaff = (u: Actor) => isPillarAdmin(u) || isTeacher(u);
/** Content drafts: the main admin, content admins, and department admins for their own department. */
export const canDraftContent = (u: Actor) => u.grants.content || hasAny(u.grants.department);

export function assertAllowed(ok: boolean): asserts ok {
  if (!ok) throw new ActionError("forbidden");
}
