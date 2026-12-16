import "server-only";
import { and, count, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { addisToday } from "@/i18n";
import { audit, type Db } from "@/lib/audit";
import { ActionError, UserError } from "@/lib/errors";
import { inScope, type Actor } from "@/lib/permissions";
import { assertManages, COLUMN_OF, targetKey, toColumns, type Kind, type Target, type Unit } from "./targets";

/** A closed year is history: only the main admin may still correct it (and that is logged). */
export function assertYearOpen(actor: Actor, closed: boolean) {
  if (closed && !actor.grants.main) throw new UserError("yearClosed");
}

async function activeStudents(ids: string[], on: Db = db) {
  const rows = await on
    .select({ id: schema.user.id, name: schema.user.name })
    .from(schema.user)
    .innerJoin(schema.studentProfile, eq(schema.studentProfile.userId, schema.user.id))
    .where(and(inArray(schema.user.id, ids), eq(schema.studentProfile.status, "active")));
  if (rows.length !== new Set(ids).size) throw new UserError("notActiveStudent");
  return rows;
}

async function assertRoom(sectionId: string, adding: number, on: Db) {
  const [s] = await on.select({ capacity: schema.section.capacity }).from(schema.section).where(eq(schema.section.id, sectionId)).for("update");
  if (!s?.capacity) return;
  const [{ n }] = await on
    .select({ n: count() })
    .from(schema.enrollment)
    .where(and(eq(schema.enrollment.sectionId, sectionId), eq(schema.enrollment.status, "active")));
  if (n + adding > s.capacity) throw new UserError("sectionFull", { n, max: s.capacity });
}

/** Today, or the first day of the year when placing students ahead of time. */
async function startIn(yearId: string, on: Db) {
  const [y] = await on.select({ start: schema.academicYear.startDate }).from(schema.academicYear).where(eq(schema.academicYear.id, yearId));
  const today = addisToday();
  return y && y.start > today ? y.start : today;
}

/** Puts students in a class. Those who already have a class this year are left where they are and reported. */
export async function enrollStudents(actor: Actor, sectionId: string, studentIds: string[]) {
  const unit = await assertManages(actor, { kind: "section", id: sectionId });
  assertYearOpen(actor, unit.yearClosed);
  if (unit.archived) throw new UserError("unitArchived");
  return db.transaction(async (tx) => {
    const students = await activeStudents(studentIds, tx);
    const placed = new Set(
      (
        await tx
          .select({ id: schema.enrollment.studentId })
          .from(schema.enrollment)
          .where(and(inArray(schema.enrollment.studentId, studentIds), eq(schema.enrollment.academicYearId, unit.yearId!), eq(schema.enrollment.status, "active")))
      ).map((r) => r.id),
    );
    const add = students.filter((s) => !placed.has(s.id));
    await assertRoom(sectionId, add.length, tx);
    if (add.length) {
      const startDate = await startIn(unit.yearId!, tx);
      const rows = await tx
        .insert(schema.enrollment)
        .values(add.map((s) => ({ studentId: s.id, sectionId, academicYearId: unit.yearId!, startDate })))
        .returning({ id: schema.enrollment.id, studentId: schema.enrollment.studentId });
      for (const r of rows) {
        await audit({ actorId: actor.id, action: "enrollment.open", entity: "enrollment", entityId: r.id, after: { studentId: r.studentId, sectionId, startDate } }, tx);
      }
    }
    return { added: add.length, skipped: students.filter((s) => placed.has(s.id)).map((s) => s.name) };
  });
}

async function loadEnrollment(id: string, on: Db = db) {
  const [row] = await on
    .select({ e: schema.enrollment, levelId: schema.section.levelId, closedAt: schema.academicYear.closedAt })
    .from(schema.enrollment)
    .innerJoin(schema.section, eq(schema.section.id, schema.enrollment.sectionId))
    .innerJoin(schema.academicYear, eq(schema.academicYear.id, schema.enrollment.academicYearId))
    .where(eq(schema.enrollment.id, id));
  if (!row) throw new ActionError("not_found");
  return row;
}

/** Closes the old enrollment and opens a new one in another class of the same year. */
export async function transferStudent(actor: Actor, enrollmentId: string, toSectionId: string, note: string | null) {
  const { e, levelId, closedAt } = await loadEnrollment(enrollmentId);
  if (!inScope(actor.grants.course, levelId)) throw new ActionError("forbidden");
  const to = await assertManages(actor, { kind: "section", id: toSectionId });
  assertYearOpen(actor, !!closedAt);
  if (e.status !== "active") throw new UserError("alreadyClosed");
  if (to.yearId !== e.academicYearId) throw new UserError("otherYear");
  if (to.id === e.sectionId) throw new UserError("sameClass");
  if (to.archived) throw new UserError("unitArchived");
  return db.transaction(async (tx) => {
    await assertRoom(to.id, 1, tx);
    const today = await startIn(e.academicYearId, tx);
    const date = today < e.startDate ? e.startDate : today;
    await closeRow(tx, actor, schema.enrollment, "enrollment", e, "transferred", date, note);
    const [created] = await tx
      .insert(schema.enrollment)
      .values({ studentId: e.studentId, sectionId: to.id, academicYearId: e.academicYearId, startDate: date, note })
      .returning();
    await audit({ actorId: actor.id, action: "enrollment.open", entity: "enrollment", entityId: created.id, after: { studentId: e.studentId, sectionId: to.id, from: e.sectionId } }, tx);
    return created;
  });
}

type MembershipTable = typeof schema.enrollment | typeof schema.hymnMembership | typeof schema.abinetPlacement | typeof schema.departmentMembership;

/** Ends a membership. The row stays as history; only an active one can be ended. */
export async function closeRow(
  tx: Db,
  actor: Actor,
  table: MembershipTable,
  entity: string,
  row: { id: string; studentId: string; startDate: string; note?: string | null },
  status: string,
  date: string,
  note: string | null,
) {
  const t = table as typeof schema.enrollment;
  const closed = await tx
    .update(t)
    .set({ status: status as "withdrawn", endDate: date < row.startDate ? row.startDate : date, ...(note ? { note } : {}) })
    .where(and(eq(t.id, row.id), eq(t.status, "active")))
    .returning({ id: t.id });
  if (!closed.length) throw new UserError("alreadyClosed");
  await audit({ actorId: actor.id, action: `${entity}.${status}`, entity, entityId: row.id, before: row, after: { status, endDate: date, note } }, tx);
}

export async function withdrawEnrollment(actor: Actor, enrollmentId: string, note: string | null) {
  const { e, levelId, closedAt } = await loadEnrollment(enrollmentId);
  if (!inScope(actor.grants.course, levelId)) throw new ActionError("forbidden");
  assertYearOpen(actor, !!closedAt);
  await db.transaction((tx) => closeRow(tx, actor, schema.enrollment, "enrollment", e, "withdrawn", addisToday(), note));
}

/**
 * Hymn group or Abinet level: one active placement at a time. Placing a student
 * who already has one closes it ("moved" or "advanced") and opens the new one.
 */
export async function placeStudents(actor: Actor, target: Target, studentIds: string[], opts: { note?: string | null; advanced?: boolean } = {}) {
  if (target.kind === "section") return enrollStudents(actor, target.id, studentIds);
  const unit = await assertManages(actor, target);
  if (unit.archived) throw new UserError("unitArchived");
  const note = opts.note ?? null;
  const today = addisToday();
  return db.transaction(async (tx) => {
    const students = await activeStudents(studentIds, tx);
    const skipped: string[] = [];
    let added = 0;
    for (const s of students) {
      if (target.kind === "department") {
        const rows = await tx
          .insert(schema.departmentMembership)
          .values({ studentId: s.id, departmentId: target.id, startDate: today, note })
          .onConflictDoNothing()
          .returning();
        if (!rows.length) skipped.push(s.name);
        else {
          added++;
          await audit({ actorId: actor.id, action: "department_membership.open", entity: "department_membership", entityId: rows[0].id, after: { studentId: s.id, departmentId: target.id } }, tx);
        }
        continue;
      }
      const hymn = target.kind === "hymn";
      const table = hymn ? schema.hymnMembership : schema.abinetPlacement;
      const entity = hymn ? "hymn_membership" : "abinet_placement";
      const [old] = hymn
        ? await tx.select().from(schema.hymnMembership).where(and(eq(schema.hymnMembership.studentId, s.id), eq(schema.hymnMembership.status, "active"))).for("update")
        : await tx.select().from(schema.abinetPlacement).where(and(eq(schema.abinetPlacement.studentId, s.id), eq(schema.abinetPlacement.status, "active"))).for("update");
      if (old) {
        const oldScope = "hymnGroupId" in old ? old.hymnGroupId : old.abinetLevelId;
        const same = "hymnGroupId" in old ? old.hymnGroupId === target.id : target.kind === "abinet_group" ? old.abinetGroupId === target.id : old.abinetLevelId === target.id && !old.abinetGroupId;
        if (same) {
          skipped.push(s.name);
          continue;
        }
        // A group admin cannot take students out of someone else's group.
        if (!inScope(actor.grants[unit.pillar], oldScope)) throw new UserError("placedElsewhere", { name: s.name });
        await closeRow(tx, actor, table, entity, old, !hymn && opts.advanced ? "advanced" : "moved", today, note);
      }
      const [row] = hymn
        ? await tx.insert(schema.hymnMembership).values({ studentId: s.id, hymnGroupId: target.id, startDate: today, note }).returning({ id: schema.hymnMembership.id })
        : await tx
            .insert(schema.abinetPlacement)
            .values({ studentId: s.id, abinetLevelId: unit.scopeId, abinetGroupId: target.kind === "abinet_group" ? target.id : null, startDate: today, note })
            .returning({ id: schema.abinetPlacement.id });
      added++;
      await audit({ actorId: actor.id, action: `${entity}.open`, entity, entityId: row.id, after: { studentId: s.id, ...toColumns(target) } }, tx);
    }
    return { added, skipped };
  });
}

/** Ends a membership of any pillar ("left", or "withdrawn" for a class). */
export async function endMembership(actor: Actor, kind: Kind, membershipId: string, note: string | null) {
  if (kind === "section") return withdrawEnrollment(actor, membershipId, note);
  const [table, entity, scopeOf] =
    kind === "hymn"
      ? ([schema.hymnMembership, "hymn_membership", "hymnGroupId"] as const)
      : kind === "department"
        ? ([schema.departmentMembership, "department_membership", "departmentId"] as const)
        : ([schema.abinetPlacement, "abinet_placement", "abinetLevelId"] as const);
  const [row] = (await db.select().from(table).where(eq(table.id, membershipId))) as unknown as ({ id: string; studentId: string; startDate: string } & Record<string, string>)[];
  const pillar = kind === "hymn" ? "hymn" : kind === "department" ? "department" : "abinet";
  if (!row || !inScope(actor.grants[pillar], row[scopeOf])) throw new ActionError("forbidden");
  await db.transaction((tx) => closeRow(tx, actor, table, entity, row, "left", addisToday(), note));
}

export async function setDepartmentRole(actor: Actor, membershipId: string, role: "member" | "leader" | "other") {
  const m = schema.departmentMembership;
  const [row] = await db.select().from(m).where(and(eq(m.id, membershipId), eq(m.status, "active")));
  if (!row || !inScope(actor.grants.department, row.departmentId)) throw new ActionError("forbidden");
  if (row.role === role) return;
  await db.transaction(async (tx) => {
    await tx.update(m).set({ role }).where(eq(m.id, membershipId));
    await audit({ actorId: actor.id, action: "department_membership.role", entity: "department_membership", entityId: membershipId, before: { role: row.role }, after: { role } }, tx);
  });
}

/* ───────────────────────────── Teachers of a unit ───────────────────────────── */

export async function assertTeacher(userId: string, on: Db = db) {
  const [p] = await on
    .select({ role: schema.user.role, banned: schema.user.banned, status: schema.teacherProfile.status })
    .from(schema.user)
    .leftJoin(schema.teacherProfile, eq(schema.teacherProfile.userId, schema.user.id))
    .where(eq(schema.user.id, userId));
  if (!p || p.banned || !(p.status ? p.status === "active" : p.role === "teacher")) throw new UserError("notATeacher");
}

export async function assignTeacher(actor: Actor, target: Target, teacherId: string, role: "lead" | "assistant") {
  if (target.kind === "department") throw new ActionError("forbidden");
  const unit = await assertManages(actor, target);
  assertYearOpen(actor, unit.yearClosed);
  await assertTeacher(teacherId);
  const a = schema.teacherAssignment;
  await db.transaction(async (tx) => {
    const [there] = await tx.select({ id: a.id }).from(a).where(and(eq(a.teacherId, teacherId), eq(a.status, "active"), eq(a[COLUMN_OF[target.kind]], target.id)));
    if (there) throw new UserError("alreadyAssigned");
    const [row] = await tx.insert(a).values({ teacherId, role, startDate: addisToday(), ...toColumns(target) }).returning({ id: a.id });
    await audit({ actorId: actor.id, action: "teacher_assignment.open", entity: "teacher_assignment", entityId: row.id, after: { teacherId, role, target: targetKey(target) } }, tx);
  });
}

export async function endTeacherAssignment(actor: Actor, target: Target, id: string) {
  await assertManages(actor, target);
  const a = schema.teacherAssignment;
  await db.transaction(async (tx) => {
    const rows = await tx
      .update(a)
      .set({ status: "ended", endDate: addisToday() })
      .where(and(eq(a.id, id), eq(a.status, "active"), eq(a[COLUMN_OF[target.kind]], target.id)))
      .returning();
    if (!rows.length) throw new UserError("alreadyClosed");
    await audit({ actorId: actor.id, action: "teacher_assignment.end", entity: "teacher_assignment", entityId: id, before: rows[0] }, tx);
  });
}

/* ───────────────────── Hymn groups, Abinet levels, departments ───────────────────── */

type UnitInput = { id?: string; name: string; nameAm: string | null; description?: string | null; descriptionAm?: string | null; sortOrder: number; category?: "children" | "central" | "youth"; abinetLevelId?: string };

const UNIT_TABLE = { hymn: schema.hymnGroup, abinet: schema.abinetLevel, abinet_group: schema.abinetGroup, department: schema.serviceDepartment } as const;

/** Whole-pillar admins add units; scoped admins edit their own. Departments are added by the main admin only. */
export async function saveUnit(actor: Actor, kind: Exclude<Kind, "section">, input: UnitInput) {
  const { id, name, nameAm, description = null, descriptionAm = null, sortOrder } = input;
  let before: Unit | null = null;
  if (id) before = await assertManages(actor, { kind, id });
  else if (kind === "abinet_group") await assertManages(actor, { kind: "abinet", id: input.abinetLevelId ?? "" });
  else if (kind === "department" ? !actor.grants.main : actor.grants[kind] !== "all") throw new ActionError("forbidden");

  const values =
    kind === "abinet_group"
      ? { name, nameAm, ...(id ? {} : { abinetLevelId: input.abinetLevelId! }) }
      : { name, nameAm, description, descriptionAm, sortOrder, ...(kind === "hymn" ? { category: input.category ?? "central" } : {}) };
  // The four tables share these columns; the branches above keep the extra ones apart.
  const table = UNIT_TABLE[kind] as typeof schema.hymnGroup;
  return db.transaction(async (tx) => {
    const [row] = id
      ? await tx.update(table).set(values).where(eq(table.id, id)).returning({ id: table.id })
      : await tx.insert(table).values(values as typeof schema.hymnGroup.$inferInsert).returning({ id: table.id });
    await audit({ actorId: actor.id, action: `${kind}.${id ? "update" : "create"}`, entity: kind, entityId: row.id, before, after: values }, tx);
    return row.id;
  });
}

export async function setUnitArchived(actor: Actor, target: Target, archived: boolean) {
  if (target.kind === "section") {
    const unit = await assertManages(actor, target);
    assertYearOpen(actor, unit.yearClosed);
  } else if (target.kind === "department") {
    if (!actor.grants.main) throw new ActionError("forbidden");
  } else await assertManages(actor, target);

  await db.transaction(async (tx) => {
    if (archived) {
      const m = { section: schema.enrollment, hymn: schema.hymnMembership, abinet: schema.abinetPlacement, abinet_group: schema.abinetPlacement, department: schema.departmentMembership }[target.kind] as typeof schema.enrollment;
      const col = { section: schema.enrollment.sectionId, hymn: schema.hymnMembership.hymnGroupId, abinet: schema.abinetPlacement.abinetLevelId, abinet_group: schema.abinetPlacement.abinetGroupId, department: schema.departmentMembership.departmentId }[target.kind];
      const [{ n }] = await tx.select({ n: count() }).from(m).where(and(eq(col, target.id), eq(m.status, "active")));
      if (n) throw new UserError("unitHasMembers", { n });
    }
    if (target.kind === "section") await tx.update(schema.section).set({ archivedAt: archived ? new Date() : null }).where(eq(schema.section.id, target.id));
    else {
      const table = UNIT_TABLE[target.kind] as typeof schema.hymnGroup;
      await tx.update(table).set({ status: archived ? "archived" : "active" }).where(eq(table.id, target.id));
    }
    await audit({ actorId: actor.id, action: `${target.kind}.${archived ? "archive" : "restore"}`, entity: target.kind, entityId: target.id }, tx);
  });
}
