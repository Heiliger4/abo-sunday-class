import "server-only";
import { and, asc, eq, inArray, isNull, or, sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { db, schema } from "@/db";
import { ActionError } from "@/lib/errors";
import { inScope, todaySql, type Actor, type Pillar, type Scope } from "@/lib/permissions";

/**
 * A "target" is anything students are grouped in: a class, a hymn group, an
 * Abinet level or group, or a department. Teachers, timetables, sessions and
 * attendance work the same way for all of them.
 */
export const KINDS = ["section", "hymn", "abinet", "abinet_group", "department"] as const;
export type Kind = (typeof KINDS)[number];
export type Target = { kind: Kind; id: string };

export const PILLAR_OF: Record<Kind, Pillar> = { section: "course", hymn: "hymn", abinet: "abinet", abinet_group: "abinet", department: "department" };
export const COLUMN_OF = {
  section: "sectionId",
  hymn: "hymnGroupId",
  abinet: "abinetLevelId",
  abinet_group: "abinetGroupId",
  department: "departmentId",
} as const satisfies Record<Kind, string>;

type Cols = Record<(typeof COLUMN_OF)[Kind], string | null>;
export const toColumns = (t: Target) => ({ [COLUMN_OF[t.kind]]: t.id }) as Partial<Cols>;
export function fromColumns(row: Cols): Target {
  for (const kind of KINDS) {
    const id = row[COLUMN_OF[kind]];
    if (id) return { kind, id };
  }
  throw new Error("row without a target");
}
export const targetKey = (t: Target) => `${t.kind}:${t.id}`;
export function parseTarget(v: string): Target {
  const [kind, id] = v.split(":");
  if (!(KINDS as readonly string[]).includes(kind) || !/^[0-9a-f-]{36}$/i.test(id ?? "")) throw new ActionError("bad target");
  return { kind: kind as Kind, id };
}

/** A membership row that was open on this date. The end date itself belongs to the next placement. */
export const onDate = (m: { startDate: AnyPgColumn; endDate: AnyPgColumn }, date: string | SQL): SQL =>
  sql`${m.startDate} <= ${date} and (${m.endDate} is null or ${m.endDate} > ${date})`;

export type Unit = Target & {
  pillar: Pillar;
  name: string;
  nameAm: string | null;
  /** What admin scopes refer to: grade, hymn group, Abinet level or department. */
  scopeId: string;
  archived: boolean;
  /** For classes */
  yearId: string | null;
  yearClosed: boolean;
};

const scoped = (scope: Scope, col: AnyPgColumn): SQL => (scope === "all" ? sql`true` : scope.length ? inArray(col, scope) : sql`false`);

/** Every unit that matches; `where` gets each table's id and scope column. */
async function loadUnits(pick: (kind: Kind, id: AnyPgColumn, scopeCol: AnyPgColumn) => SQL | undefined | false): Promise<Unit[]> {
  const { section, level, academicYear, hymnGroup, abinetLevel, abinetGroup, serviceDepartment } = schema;
  const jobs: Promise<Unit[]>[] = [];
  const want = (kind: Kind, id: AnyPgColumn, scopeCol: AnyPgColumn, run: (w: SQL | undefined) => Promise<Unit[]>) => {
    const w = pick(kind, id, scopeCol);
    if (w !== false) jobs.push(run(w));
  };
  want("section", section.id, section.levelId, async (w) =>
    (
      await db
        .select({ s: section, l: level, y: academicYear })
        .from(section)
        .innerJoin(level, eq(level.id, section.levelId))
        .innerJoin(academicYear, eq(academicYear.id, section.academicYearId))
        .where(w)
        .orderBy(asc(level.sortOrder), asc(section.name))
    ).map(({ s, l, y }) => ({
      kind: "section",
      id: s.id,
      pillar: "course",
      name: `${l.name.split(" (")[0]} · ${s.name}`,
      nameAm: `${(l.nameAm ?? l.name).split(" (")[0]} · ${s.name}`,
      scopeId: s.levelId,
      archived: !!s.archivedAt,
      yearId: y.id,
      yearClosed: !!y.closedAt,
    })),
  );
  const plain = { yearId: null, yearClosed: false };
  want("hymn", hymnGroup.id, hymnGroup.id, async (w) =>
    (await db.select().from(hymnGroup).where(w).orderBy(asc(hymnGroup.sortOrder), asc(hymnGroup.name))).map((g) => ({
      kind: "hymn", id: g.id, pillar: "hymn", name: g.name, nameAm: g.nameAm, scopeId: g.id, archived: g.status === "archived", ...plain,
    })),
  );
  want("abinet", abinetLevel.id, abinetLevel.id, async (w) =>
    (await db.select().from(abinetLevel).where(w).orderBy(asc(abinetLevel.sortOrder), asc(abinetLevel.name))).map((g) => ({
      kind: "abinet", id: g.id, pillar: "abinet", name: g.name, nameAm: g.nameAm, scopeId: g.id, archived: g.status === "archived", ...plain,
    })),
  );
  want("abinet_group", abinetGroup.id, abinetGroup.abinetLevelId, async (w) =>
    (
      await db
        .select({ g: abinetGroup, l: abinetLevel })
        .from(abinetGroup)
        .innerJoin(abinetLevel, eq(abinetLevel.id, abinetGroup.abinetLevelId))
        .where(w)
        .orderBy(asc(abinetLevel.sortOrder), asc(abinetGroup.name))
    ).map(({ g, l }) => ({
      kind: "abinet_group",
      id: g.id,
      pillar: "abinet",
      name: `${l.name} · ${g.name}`,
      nameAm: `${l.nameAm ?? l.name} · ${g.nameAm ?? g.name}`,
      scopeId: l.id,
      archived: g.status === "archived" || l.status === "archived",
      ...plain,
    })),
  );
  want("department", serviceDepartment.id, serviceDepartment.id, async (w) =>
    (await db.select().from(serviceDepartment).where(w).orderBy(asc(serviceDepartment.sortOrder), asc(serviceDepartment.name))).map((g) => ({
      kind: "department", id: g.id, pillar: "department", name: g.name, nameAm: g.nameAm, scopeId: g.id, archived: g.status === "archived", ...plain,
    })),
  );
  return (await Promise.all(jobs)).flat();
}

export async function getUnit(t: Target): Promise<Unit | null> {
  const [u] = await loadUnits((kind, id) => (kind === t.kind ? eq(id, t.id) : false));
  return u ?? null;
}

/** Names for a list of targets, by targetKey. */
export async function unitsByKey(targets: Target[]): Promise<Map<string, Unit>> {
  const units = await loadUnits((kind, id) => {
    const ids = targets.filter((t) => t.kind === kind).map((t) => t.id);
    return ids.length ? inArray(id, ids) : false;
  });
  return new Map(units.map((u) => [targetKey(u), u]));
}

/** Where this person teaches now: direct assignments, plus homeroom and subject teaching for classes. */
export function teachingIn(kind: Kind, teacherId: string): SQL {
  const a = schema.teacherAssignment;
  const idCol = { section: schema.section.id, hymn: schema.hymnGroup.id, abinet: schema.abinetLevel.id, abinet_group: schema.abinetGroup.id, department: schema.serviceDepartment.id }[kind];
  const assigned = inArray(
    idCol,
    db
      .select({ id: sql<string>`${a[COLUMN_OF[kind]]}` })
      .from(a)
      .where(and(eq(a.teacherId, teacherId), eq(a.status, "active"), sql`${a[COLUMN_OF[kind]]} is not null`)),
  );
  if (kind === "section") {
    return or(
      assigned,
      eq(schema.section.homeroomTeacherId, teacherId),
      inArray(schema.section.id, db.select({ id: schema.course.sectionId }).from(schema.course).where(eq(schema.course.teacherId, teacherId))),
    )!;
  }
  // A teacher of a whole level teaches its groups too.
  if (kind === "abinet_group") {
    return or(
      assigned,
      inArray(
        schema.abinetGroup.abinetLevelId,
        db.select({ id: sql<string>`${a.abinetLevelId}` }).from(a).where(and(eq(a.teacherId, teacherId), eq(a.status, "active"), sql`${a.abinetLevelId} is not null`)),
      ),
    )!;
  }
  return assigned;
}

const CURRENT_CLASSES = and(
  inArray(schema.section.academicYearId, db.select({ id: schema.academicYear.id }).from(schema.academicYear).where(eq(schema.academicYear.isCurrent, true))),
  isNull(schema.section.archivedAt),
)!;

/** Units this person manages as an admin (this year's classes only). */
export async function managedUnits(actor: Actor, kinds: readonly Kind[] = KINDS, archived = false): Promise<Unit[]> {
  const units = await loadUnits((kind, _id, scopeCol) =>
    kinds.includes(kind) ? and(scoped(actor.grants[PILLAR_OF[kind]], scopeCol), kind === "section" ? CURRENT_CLASSES : undefined) : false,
  );
  return archived ? units : units.filter((u) => !u.archived);
}

/** Units this person teaches. */
export async function taughtUnits(actor: Actor): Promise<Unit[]> {
  if (!actor.grants.teaches) return [];
  const units = await loadUnits((kind) => (kind === "department" ? false : and(teachingIn(kind, actor.id), kind === "section" ? CURRENT_CLASSES : undefined)));
  return units.filter((u) => !u.archived);
}

/** Managed and taught, without repeats. */
export async function workUnits(actor: Actor): Promise<Unit[]> {
  const [a, b] = await Promise.all([managedUnits(actor), taughtUnits(actor)]);
  const seen = new Map([...a, ...b].map((u) => [targetKey(u), u]));
  return [...seen.values()];
}

export const managesUnit = (actor: Actor, u: Pick<Unit, "pillar" | "scopeId">) => inScope(actor.grants[u.pillar], u.scopeId);

export async function teachesUnit(actor: Actor, t: Target): Promise<boolean> {
  if (!actor.grants.teaches || t.kind === "department") return false;
  const hit = await loadUnits((kind, id) => (kind === t.kind ? and(eq(id, t.id), teachingIn(kind, actor.id)) : false));
  return hit.length > 0;
}

/** The unit if this person is its admin; throws otherwise. */
export async function assertManages(actor: Actor, t: Target): Promise<Unit> {
  const u = await getUnit(t);
  if (!u || !managesUnit(actor, u)) throw new ActionError("forbidden");
  return u;
}

/** The unit if this person is its admin or one of its teachers; throws otherwise. */
export async function assertWorksWith(actor: Actor, t: Target): Promise<Unit> {
  const u = await getUnit(t);
  if (!u || !(managesUnit(actor, u) || (await teachesUnit(actor, t)))) throw new ActionError("forbidden");
  return u;
}

export type Member = {
  membershipId: string;
  id: string;
  name: string;
  nameAm: string | null;
  username: string | null;
  code: string;
  startDate: string;
  endDate: string | null;
  status: string;
  /** Role in the department */
  role: string | null;
  note: string | null;
};

/** Who belongs to a unit: today, on a date, or (history) everyone whose membership has ended. */
export async function unitMembers(t: Target, when: { date?: string; past?: boolean } = {}): Promise<Member[]> {
  const people = { id: schema.user.id, name: schema.user.name, nameAm: schema.user.nameAm, username: schema.user.username, code: schema.studentProfile.code };
  const run = async (
    m: typeof schema.enrollment | typeof schema.hymnMembership | typeof schema.abinetPlacement | typeof schema.departmentMembership,
    col: AnyPgColumn,
    role: SQL<string | null>,
  ): Promise<Member[]> =>
    db
      .select({ membershipId: m.id, ...people, startDate: m.startDate, endDate: m.endDate, status: sql<string>`${m.status}`, role, note: m.note })
      .from(m as typeof schema.enrollment)
      .innerJoin(schema.user, eq(schema.user.id, m.studentId))
      .innerJoin(schema.studentProfile, eq(schema.studentProfile.userId, m.studentId))
      .where(and(eq(col, t.id), when.past ? sql`${m.status} <> 'active'` : onDate(m, when.date ?? todaySql)))
      .orderBy(asc(schema.user.name), asc(m.startDate));
  const none = sql<string | null>`null`;
  const rows = await {
    section: () => run(schema.enrollment, schema.enrollment.sectionId, none),
    hymn: () => run(schema.hymnMembership, schema.hymnMembership.hymnGroupId, none),
    abinet: () => run(schema.abinetPlacement, schema.abinetPlacement.abinetLevelId, none),
    abinet_group: () => run(schema.abinetPlacement, schema.abinetPlacement.abinetGroupId, none),
    department: () => run(schema.departmentMembership, schema.departmentMembership.departmentId, sql<string | null>`${schema.departmentMembership.role}`),
  }[t.kind]();
  if (when.past) return rows;
  return [...new Map(rows.map((r) => [r.id, r])).values()];
}
