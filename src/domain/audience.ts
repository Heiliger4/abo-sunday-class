import "server-only";
import { and, asc, eq, gte, inArray, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { db, schema } from "@/db";
import { audit } from "@/lib/audit";
import { ActionError, UserError } from "@/lib/errors";
import { hasAny, inScope, todaySql, type Actor } from "@/lib/permissions";
import { studentUnits } from "./schedule";
import { managesUnit, taughtUnits, teachesUnit, getUnit, managedUnits, type Kind } from "./targets";

/** Who a notice or a shared material is for. At most one is filled in; none = everybody in `audience`. */
export type Audience = { levelId: string | null; sectionId: string | null; hymnGroupId: string | null; abinetLevelId: string | null; departmentId: string | null };
export const EVERYONE: Audience = { levelId: null, sectionId: null, hymnGroupId: null, abinetLevelId: null, departmentId: null };
const COLUMN = { level: "levelId", section: "sectionId", hymn: "hymnGroupId", abinet: "abinetLevelId", department: "departmentId" } as const;
type AudienceKind = keyof typeof COLUMN;

export type AudienceOption = { value: string; name: string; nameAm: string | null; kind: AudienceKind };

/** What this person may address: grades and units they manage, units they teach. */
export async function audienceOptions(actor: Actor): Promise<AudienceOption[]> {
  const kinds: Kind[] = ["section", "hymn", "abinet", "department"];
  const [levels, managed, taught] = await Promise.all([
    hasAny(actor.grants.course)
      ? db.select().from(schema.level).where(actor.grants.course === "all" ? undefined : inArray(schema.level.id, actor.grants.course)).orderBy(asc(schema.level.sortOrder))
      : [],
    managedUnits(actor, kinds),
    taughtUnits(actor),
  ]);
  const units = new Map([...managed, ...taught.filter((u) => kinds.includes(u.kind))].map((u) => [`${u.kind}:${u.id}`, u]));
  return [
    ...levels.map((l) => ({ value: `level:${l.id}`, name: l.name, nameAm: l.nameAm, kind: "level" as const })),
    ...[...units.values()].map((u) => ({ value: `${u.kind}:${u.id}`, name: u.name, nameAm: u.nameAm, kind: u.kind as AudienceKind })),
  ];
}

/** Turns a form value into columns, and refuses any audience outside the person's scope. */
export async function parseAudience(actor: Actor, value: string): Promise<Audience> {
  const [kind, id] = value.split(":") as [AudienceKind, string];
  if (!(kind in COLUMN) || !/^[0-9a-f-]{36}$/i.test(id ?? "")) throw new ActionError("bad audience");
  if (kind === "level") {
    if (!inScope(actor.grants.course, id)) throw new ActionError("forbidden");
  } else {
    const unit = await getUnit({ kind, id });
    if (!unit || !(managesUnit(actor, unit) || (await teachesUnit(actor, unit)))) throw new ActionError("forbidden");
  }
  return { ...EVERYONE, [COLUMN[kind]]: id };
}

type AudienceTable = typeof schema.announcement | typeof schema.sharedMaterial;
export const untargeted = (t: AudienceTable) =>
  and(isNull(t.levelId), isNull(t.sectionId), isNull(t.hymnGroupId), isNull(t.abinetLevelId), isNull(t.departmentId), "courseId" in t ? isNull(t.courseId) : undefined)!;

/** Rows aimed at something this student belongs to. */
export async function forStudent(t: AudienceTable, studentId: string): Promise<SQL> {
  const units = await studentUnits(studentId);
  const of = (kind: Kind) => units.filter((u) => u.kind === kind);
  const parts: SQL[] = [];
  const add = (col: AnyPgColumn, ids: string[]) => ids.length && parts.push(inArray(col, ids));
  add(t.levelId, of("section").map((u) => u.scopeId));
  add(t.sectionId, of("section").map((u) => u.id));
  add(t.hymnGroupId, of("hymn").map((u) => u.id));
  add(t.abinetLevelId, of("abinet").map((u) => u.id));
  add(t.departmentId, of("department").map((u) => u.id));
  return parts.length ? or(...parts)! : sql`false`;
}

/** Rows aimed at something this person manages or teaches. */
export async function forStaff(t: AudienceTable, actor: Actor): Promise<SQL> {
  const options = await audienceOptions(actor);
  const ids = (k: AudienceKind) => options.filter((o) => o.kind === k).map((o) => o.value.split(":")[1]);
  const parts = (Object.keys(COLUMN) as AudienceKind[]).flatMap((k) => (ids(k).length ? [inArray(t[COLUMN[k]], ids(k))] : []));
  return parts.length ? or(...parts)! : sql`false`;
}

/** Within its publish and expiry dates. */
export const isCurrent = and(
  or(isNull(schema.announcement.publishOn), lte(schema.announcement.publishOn, todaySql)),
  or(isNull(schema.announcement.expiresOn), gte(schema.announcement.expiresOn, todaySql)),
)!;

/** The notices one student should see now: theirs, their courses', and those for all students. */
export async function studentNotices(studentId: string, courseIds: string[], limit = 100) {
  const a = schema.announcement;
  return db
    .select({ a, author: schema.user.name, authorAm: schema.user.nameAm })
    .from(a)
    .leftJoin(schema.user, eq(schema.user.id, a.authorId))
    .where(
      and(
        isCurrent,
        or(and(untargeted(a), inArray(a.audience, ["public", "all", "students"])), await forStudent(a, studentId), courseIds.length ? inArray(a.courseId, courseIds) : undefined),
      ),
    )
    .orderBy(sql`${a.pinned} desc`, sql`coalesce(${a.publishOn}::timestamptz, ${a.createdAt}) desc`)
    .limit(limit);
}

/* ─────────────────────────────── Awards ─────────────────────────────── */

export type AwardCategory = "result" | "attendance" | "hymn" | "abinet" | "service" | "other";

/** Which award categories this person may give. */
export function awardCategories(actor: Actor): AwardCategory[] {
  const g = actor.grants;
  return [
    ...(hasAny(g.course) ? (["result", "attendance"] as const) : []),
    ...(hasAny(g.hymn) ? (["hymn"] as const) : []),
    ...(hasAny(g.abinet) ? (["abinet"] as const) : []),
    ...(hasAny(g.department) ? (["service"] as const) : []),
    ...(hasAny(g.course) ? (["other"] as const) : []),
  ];
}

/** The student must be active in the area of the award, within the giver's scope. */
async function assertMayAward(actor: Actor, studentId: string, category: AwardCategory, departmentId: string | null) {
  if (actor.grants.main) return;
  const units = await studentUnits(studentId);
  const pillar = category === "hymn" ? "hymn" : category === "abinet" ? "abinet" : category === "service" ? "department" : "course";
  if (pillar === "department" && !inScope(actor.grants.department, departmentId)) throw new ActionError("forbidden");
  if (!units.some((u) => u.pillar === pillar && managesUnit(actor, u) && (pillar !== "department" || u.id === departmentId))) throw new UserError("notYourStudent");
}

export async function giveAward(actor: Actor, v: { studentId: string; category: AwardCategory; title: string; titleAm: string | null; reason: string; reasonAm?: string | null; awardedOn: string; departmentId: string | null }) {
  if (!awardCategories(actor).includes(v.category)) throw new ActionError("forbidden");
  const departmentId = v.category === "service" ? v.departmentId : null;
  if (v.category === "service" && !departmentId) throw new UserError("departmentNeeded");
  await assertMayAward(actor, v.studentId, v.category, departmentId);
  await db.transaction(async (tx) => {
    const [row] = await tx.insert(schema.award).values({ ...v, departmentId, givenBy: actor.id }).returning({ id: schema.award.id });
    await audit({ actorId: actor.id, action: "award.give", entity: "award", entityId: row.id, after: v }, tx);
  });
}

export async function withdrawAward(actor: Actor, id: string) {
  const [w] = await db.select().from(schema.award).where(and(eq(schema.award.id, id), eq(schema.award.status, "active")));
  if (!w || !(actor.grants.main || w.givenBy === actor.id)) throw new ActionError("forbidden");
  await db.transaction(async (tx) => {
    await tx.update(schema.award).set({ status: "withdrawn" }).where(eq(schema.award.id, id));
    await audit({ actorId: actor.id, action: "award.withdraw", entity: "award", entityId: id, before: w }, tx);
  });
}

/** Awards this person may see: an admin's own area. */
export function awardScope(actor: Actor): SQL {
  const g = actor.grants;
  const w = schema.award;
  if (g.main) return sql`true`;
  const cats = awardCategories(actor).filter((c) => c !== "service");
  const inArea: SQL[] = [];
  const current = (kind: "course" | "hymn" | "abinet") => {
    const scope = g[kind];
    if (scope === "all") return sql`true`;
    if (kind === "course")
      return inArray(w.studentId, db.select({ id: schema.enrollment.studentId }).from(schema.enrollment).innerJoin(schema.section, eq(schema.section.id, schema.enrollment.sectionId)).where(inArray(schema.section.levelId, scope)));
    return kind === "hymn"
      ? inArray(w.studentId, db.select({ id: schema.hymnMembership.studentId }).from(schema.hymnMembership).where(inArray(schema.hymnMembership.hymnGroupId, scope)))
      : inArray(w.studentId, db.select({ id: schema.abinetPlacement.studentId }).from(schema.abinetPlacement).where(inArray(schema.abinetPlacement.abinetLevelId, scope)));
  };
  for (const c of cats) inArea.push(and(eq(w.category, c), current(c === "hymn" ? "hymn" : c === "abinet" ? "abinet" : "course"))!);
  if (g.department !== "all" && g.department.length) inArea.push(inArray(w.departmentId, g.department));
  return inArea.length ? or(...inArea)! : sql`false`;
}
