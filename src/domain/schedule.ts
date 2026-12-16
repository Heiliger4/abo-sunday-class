import "server-only";
import { and, asc, count, eq, gte, inArray, isNotNull, lte, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { addisToday } from "@/i18n";
import { audit } from "@/lib/audit";
import { ActionError, UserError } from "@/lib/errors";
import type { Actor } from "@/lib/permissions";
import { assertYearOpen } from "./placements";
import { assertManages, assertWorksWith, COLUMN_OF, fromColumns, KINDS, targetKey, toColumns, unitMembers, unitsByKey, type Target, type Unit } from "./targets";

export const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();
export const hhmm = (t: string | null) => (t ? t.slice(0, 5) : "");

type AnyTargeted = typeof schema.scheduleEntry | typeof schema.activitySession | typeof schema.teacherAssignment;
/** Rows of these targets. */
function forTargets(table: AnyTargeted, targets: Target[]): SQL {
  const parts = KINDS.flatMap((kind) => {
    const ids = targets.filter((t) => t.kind === kind).map((t) => t.id);
    return ids.length ? [inArray(table[COLUMN_OF[kind]], ids)] : [];
  });
  return parts.length ? or(...parts)! : sql`false`;
}

/* ─────────────────────────────── Timetable ─────────────────────────────── */

export type EntryInput = { dayOfWeek: number; startTime: string; endTime: string; place: string; startDate: string; endDate: string | null };
export type Conflict = { why: "room" | "teacher" | "students"; unit: Unit; startTime: string; endTime: string; place: string; people: string[] };

export async function teacherIdsOf(t: Target): Promise<{ id: string; name: string; nameAm: string | null; role: string; assignmentId: string | null }[]> {
  const people = { id: schema.user.id, name: schema.user.name, nameAm: schema.user.nameAm };
  const a = schema.teacherAssignment;
  const assigned = await db
    .select({ ...people, role: sql<string>`${a.role}`, assignmentId: sql<string | null>`${a.id}` })
    .from(a)
    .innerJoin(schema.user, eq(schema.user.id, a.teacherId))
    .where(and(eq(a.status, "active"), eq(a[COLUMN_OF[t.kind]], t.id)))
    .orderBy(asc(schema.user.name));
  if (t.kind !== "section") return assigned;
  const [home, subject] = await Promise.all([
    db.select({ ...people }).from(schema.section).innerJoin(schema.user, eq(schema.user.id, schema.section.homeroomTeacherId)).where(eq(schema.section.id, t.id)),
    db.selectDistinct({ ...people }).from(schema.course).innerJoin(schema.user, eq(schema.user.id, schema.course.teacherId)).where(eq(schema.course.sectionId, t.id)),
  ]);
  const all = [...assigned, ...home.map((h) => ({ ...h, role: "homeroom", assignmentId: null })), ...subject.map((h) => ({ ...h, role: "subject", assignmentId: null }))];
  return [...new Map(all.reverse().map((x) => [x.id, x])).values()].reverse();
}

/** Timetable entries that clash with this one: same place, same teacher or same students at an overlapping time. */
export async function findConflicts(target: Target, e: EntryInput, exceptId?: string): Promise<Conflict[]> {
  const s = schema.scheduleEntry;
  const rows = await db
    .select()
    .from(s)
    .where(
      and(
        eq(s.status, "active"),
        eq(s.dayOfWeek, e.dayOfWeek),
        sql`${s.startTime} < ${e.endTime}::time and ${s.endTime} > ${e.startTime}::time`,
        sql`(${s.endDate} is null or ${s.endDate} >= ${e.startDate}::date)`,
        e.endDate ? lte(s.startDate, e.endDate) : undefined,
        exceptId ? sql`${s.id} <> ${exceptId}` : undefined,
      ),
    );
  if (!rows.length) return [];
  const units = await unitsByKey(rows.map(fromColumns));
  const [teachers, students] = await Promise.all([teacherIdsOf(target), unitMembers(target)]);
  const myTeachers = new Set(teachers.map((t) => t.id));
  const myStudents = new Set(students.map((m) => m.id));
  const norm = (p: string) => p.trim().toLowerCase().replace(/\s+/g, " ");
  const out: Conflict[] = [];
  for (const r of rows) {
    const other = fromColumns(r);
    const unit = units.get(targetKey(other));
    if (!unit || unit.archived || unit.yearClosed) continue;
    const base = { unit, startTime: hhmm(r.startTime), endTime: hhmm(r.endTime), place: r.place };
    if (norm(r.place) === norm(e.place)) out.push({ ...base, why: "room", people: [] });
    const [t2, m2] = await Promise.all([teacherIdsOf(other), unitMembers(other)]);
    const sharedT = t2.filter((t) => myTeachers.has(t.id));
    if (sharedT.length) out.push({ ...base, why: "teacher", people: sharedT.map((t) => t.name) });
    const sharedM = m2.filter((m) => myStudents.has(m.id));
    if (sharedM.length) out.push({ ...base, why: "students", people: sharedM.map((m) => m.name) });
  }
  return out;
}

/**
 * Saves an entry. When it clashes, nothing is saved and the clashes are returned;
 * the admin can then save anyway, unless the school blocks clashes altogether.
 */
export async function saveEntry(actor: Actor, target: Target, e: EntryInput, opts: { id?: string; acceptConflicts?: boolean; block?: boolean } = {}) {
  const unit = await assertManages(actor, target);
  assertYearOpen(actor, unit.yearClosed);
  if (unit.archived) throw new UserError("unitArchived");
  if (e.endTime <= e.startTime) throw new UserError("endAfterStart");
  if (e.endDate && e.endDate < e.startDate) throw new UserError("endDateAfterStart");
  const conflicts = await findConflicts(target, e, opts.id);
  if (conflicts.length && (opts.block || !opts.acceptConflicts)) return { id: null, conflicts };
  const s = schema.scheduleEntry;
  const id = await db.transaction(async (tx) => {
    let entryId = opts.id;
    if (entryId) {
      const rows = await tx.update(s).set(e).where(and(eq(s.id, entryId), eq(s[COLUMN_OF[target.kind]], target.id))).returning({ id: s.id });
      if (!rows.length) throw new ActionError("forbidden");
      // Coming sessions without attendance follow the new time; past ones stay as they were.
      const a = schema.activitySession;
      await tx.delete(a).where(
        and(
          eq(a.scheduleEntryId, entryId),
          sql`${a.date} >= ${addisToday()}::date`,
          eq(a.status, "scheduled"),
          sql`not exists (select 1 from ${schema.attendance} x where x.session_id = ${a.id})`,
        ),
      );
    } else [{ id: entryId }] = await tx.insert(s).values({ ...e, ...toColumns(target) }).returning({ id: s.id });
    await audit({ actorId: actor.id, action: `schedule.${opts.id ? "update" : "create"}`, entity: "schedule_entry", entityId: entryId, after: { ...e, target: targetKey(target), conflicts: conflicts.length } }, tx);
    return entryId!;
  });
  await generateSessions(actor, id, 8);
  return { id, conflicts };
}

async function loadEntry(id: string) {
  const [e] = await db.select().from(schema.scheduleEntry).where(eq(schema.scheduleEntry.id, id));
  if (!e) throw new ActionError("not_found");
  return e;
}

/** Stops an entry from today on. Past sessions and their attendance stay. */
export async function endEntry(actor: Actor, id: string) {
  const e = await loadEntry(id);
  await assertManages(actor, fromColumns(e));
  const a = schema.activitySession;
  await db.transaction(async (tx) => {
    await tx.update(schema.scheduleEntry).set({ status: "ended", endDate: e.startDate > addisToday() ? e.startDate : addisToday() }).where(eq(schema.scheduleEntry.id, id));
    await tx.delete(a).where(
      and(eq(a.scheduleEntryId, id), sql`${a.date} >= ${addisToday()}::date`, eq(a.status, "scheduled"), sql`not exists (select 1 from ${schema.attendance} x where x.session_id = ${a.id})`),
    );
    await audit({ actorId: actor.id, action: "schedule.end", entity: "schedule_entry", entityId: id, before: e }, tx);
  });
}

const occursOn = (e: { dayOfWeek: number; startDate: string; endDate: string | null }, date: string) =>
  weekdayOf(date) === e.dayOfWeek && date >= e.startDate && (!e.endDate || date <= e.endDate);

/** Makes the dated sessions for the coming weeks. Running it again adds only what is missing. */
export async function generateSessions(actor: Actor, entryId: string, weeks: number) {
  const e = await loadEntry(entryId);
  await assertManages(actor, fromColumns(e));
  if (e.status !== "active") throw new UserError("alreadyClosed");
  const today = addisToday();
  const dates = Array.from({ length: weeks * 7 }, (_, i) => addDays(today, i)).filter((d) => occursOn(e, d));
  if (!dates.length) return 0;
  const rows = await db
    .insert(schema.activitySession)
    .values(dates.map((date) => ({ scheduleEntryId: e.id, ...toColumns(fromColumns(e)), date, startTime: e.startTime, endTime: e.endTime, place: e.place })))
    .onConflictDoNothing()
    .returning({ id: schema.activitySession.id });
  if (rows.length) await audit({ actorId: actor.id, action: "session.generate", entity: "schedule_entry", entityId: entryId, after: { sessions: rows.length, weeks } });
  return rows.length;
}

/* ─────────────────────────────── Sessions ─────────────────────────────── */

/** The session of a timetable entry on a date, made on the spot if it does not exist yet. */
export async function openSession(actor: Actor, entryId: string, date: string) {
  const e = await loadEntry(entryId);
  const target = fromColumns(e);
  const unit = await assertWorksWith(actor, target);
  assertYearOpen(actor, unit.yearClosed);
  if (e.status !== "active" || !occursOn(e, date)) throw new UserError("noSuchSession");
  const s = schema.activitySession;
  await db
    .insert(s)
    .values({ scheduleEntryId: e.id, ...toColumns(target), date, startTime: e.startTime, endTime: e.endTime, place: e.place })
    .onConflictDoNothing();
  const [row] = await db.select({ id: s.id }).from(s).where(and(eq(s.scheduleEntryId, entryId), eq(s.date, date)));
  return row.id;
}

/** An extra meeting outside the timetable. */
export async function addSession(actor: Actor, target: Target, v: { date: string; startTime: string | null; endTime: string | null; place: string | null; note: string | null }) {
  const unit = await assertWorksWith(actor, target);
  assertYearOpen(actor, unit.yearClosed);
  if (v.startTime && v.endTime && v.endTime <= v.startTime) throw new UserError("endAfterStart");
  const [row] = await db.insert(schema.activitySession).values({ ...v, ...toColumns(target) }).returning({ id: schema.activitySession.id });
  await audit({ actorId: actor.id, action: "session.create", entity: "session", entityId: row.id, after: { ...v, target: targetKey(target) } });
  return row.id;
}

export async function getSession(actor: Actor, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ActionError("not_found");
  const [s] = await db.select().from(schema.activitySession).where(eq(schema.activitySession.id, id));
  if (!s) throw new ActionError("not_found");
  const target = fromColumns(s);
  const unit = await assertWorksWith(actor, target);
  return { session: s, target, unit };
}

export async function setSessionCancelled(actor: Actor, id: string, cancelled: boolean, note: string | null) {
  const { session, unit } = await getSession(actor, id);
  assertYearOpen(actor, unit.yearClosed);
  const [{ n }] = await db.select({ n: count() }).from(schema.attendance).where(eq(schema.attendance.sessionId, id));
  if (cancelled && n) throw new UserError("sessionHasAttendance");
  await db.update(schema.activitySession).set({ status: cancelled ? "cancelled" : "scheduled", note: note ?? session.note }).where(eq(schema.activitySession.id, id));
  await audit({ actorId: actor.id, action: cancelled ? "session.cancel" : "session.restore", entity: "session", entityId: id, after: { note } });
}

export type Occurrence = {
  /** Empty until the session is opened for the first time. */
  sessionId: string | null;
  entryId: string | null;
  unit: Unit;
  date: string;
  startTime: string;
  endTime: string;
  place: string;
  status: "scheduled" | "held" | "cancelled";
  note: string | null;
  recorded: number;
};

/** Everything that happens in these units between two dates, in time order: real sessions plus timetable entries not opened yet. */
export async function agenda(units: Unit[], from: string, to: string): Promise<Occurrence[]> {
  if (!units.length) return [];
  const byKey = new Map(units.map((u) => [targetKey(u), u]));
  const s = schema.scheduleEntry;
  const a = schema.activitySession;
  const [entries, sessions] = await Promise.all([
    db.select().from(s).where(and(eq(s.status, "active"), forTargets(s, units))),
    db
      .select({ a, recorded: sql<number>`(select count(*) from ${schema.attendance} x where x.session_id = ${a.id})`.mapWith(Number) })
      .from(a)
      .where(and(gte(a.date, from), lte(a.date, to), forTargets(a, units))),
  ]);
  const out: Occurrence[] = sessions.map(({ a: x, recorded }) => ({
    sessionId: x.id,
    entryId: x.scheduleEntryId,
    unit: byKey.get(targetKey(fromColumns(x)))!,
    date: x.date,
    startTime: hhmm(x.startTime),
    endTime: hhmm(x.endTime),
    place: x.place ?? "",
    status: x.status,
    note: x.note,
    recorded,
  }));
  const have = new Set(sessions.map(({ a: x }) => `${x.scheduleEntryId}:${x.date}`));
  for (let d = from; d <= to; d = addDays(d, 1)) {
    for (const e of entries) {
      if (!occursOn(e, d) || have.has(`${e.id}:${d}`)) continue;
      out.push({
        sessionId: null, entryId: e.id, unit: byKey.get(targetKey(fromColumns(e)))!, date: d,
        startTime: hhmm(e.startTime), endTime: hhmm(e.endTime), place: e.place, status: "scheduled", note: null, recorded: 0,
      });
    }
  }
  return out.sort((x, y) => x.date.localeCompare(y.date) || x.startTime.localeCompare(y.startTime) || x.unit.name.localeCompare(y.unit.name));
}

export async function entriesOf(t: Target) {
  const s = schema.scheduleEntry;
  return db.select().from(s).where(and(eq(s.status, "active"), eq(s[COLUMN_OF[t.kind]], t.id))).orderBy(asc(s.dayOfWeek), asc(s.startTime));
}

/** The units a student belongs to now, across all four pillars. */
export async function studentUnits(studentId: string): Promise<Unit[]> {
  const [enr, hymn, abinet, dep] = await Promise.all([
    db
      .select({ id: schema.enrollment.sectionId })
      .from(schema.enrollment)
      .innerJoin(schema.academicYear, eq(schema.academicYear.id, schema.enrollment.academicYearId))
      .where(and(eq(schema.enrollment.studentId, studentId), eq(schema.enrollment.status, "active")))
      .orderBy(sql`${schema.academicYear.isCurrent} desc`)
      .limit(1),
    db.select({ id: schema.hymnMembership.hymnGroupId }).from(schema.hymnMembership).where(and(eq(schema.hymnMembership.studentId, studentId), eq(schema.hymnMembership.status, "active"))),
    db.select({ id: schema.abinetPlacement.abinetLevelId, group: schema.abinetPlacement.abinetGroupId }).from(schema.abinetPlacement).where(and(eq(schema.abinetPlacement.studentId, studentId), eq(schema.abinetPlacement.status, "active"))),
    db.select({ id: schema.departmentMembership.departmentId }).from(schema.departmentMembership).where(and(eq(schema.departmentMembership.studentId, studentId), eq(schema.departmentMembership.status, "active"))),
  ]);
  const targets: Target[] = [
    ...enr.map((e) => ({ kind: "section" as const, id: e.id })),
    ...hymn.map((e) => ({ kind: "hymn" as const, id: e.id })),
    ...abinet.flatMap((e) => [{ kind: "abinet" as const, id: e.id }, ...(e.group ? [{ kind: "abinet_group" as const, id: e.group }] : [])]),
    ...dep.map((e) => ({ kind: "department" as const, id: e.id })),
  ];
  const units = await unitsByKey(targets);
  return targets.flatMap((t) => units.get(targetKey(t)) ?? []);
}

/* ─────────────────────────────── Attendance ─────────────────────────────── */

export type Presence = "present" | "absent" | "late" | "excused";

/** Students expected at a session (by their membership on that date), plus anyone already recorded. */
export async function sessionRoster(target: Target, session: { id: string; date: string }) {
  const [members, recorded] = await Promise.all([
    unitMembers(target, { date: session.date }),
    db
      .select({ id: schema.user.id, name: schema.user.name, nameAm: schema.user.nameAm, code: schema.studentProfile.code, status: schema.attendance.status, note: schema.attendance.note })
      .from(schema.attendance)
      .innerJoin(schema.user, eq(schema.user.id, schema.attendance.studentId))
      .innerJoin(schema.studentProfile, eq(schema.studentProfile.userId, schema.user.id))
      .where(eq(schema.attendance.sessionId, session.id)),
  ]);
  const marks = new Map(recorded.map((r) => [r.id, r]));
  const people = new Map([...members, ...recorded].map((p) => [p.id, { id: p.id, name: p.name, nameAm: p.nameAm, code: p.code }]));
  return [...people.values()]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((p) => ({ ...p, status: (marks.get(p.id)?.status ?? null) as Presence | null, note: marks.get(p.id)?.note ?? null }));
}

/** Saves attendance. One record per student and session; every later change is written to the audit log. */
export async function saveAttendance(actor: Actor, sessionId: string, rows: { studentId: string; status: Presence; note: string | null }[]) {
  const { session, target, unit } = await getSession(actor, sessionId);
  assertYearOpen(actor, unit.yearClosed);
  if (session.status === "cancelled") throw new UserError("sessionCancelled");
  if (session.date > addisToday()) throw new UserError("sessionInFuture");
  const roster = new Map((await sessionRoster(target, session)).map((r) => [r.id, r]));
  const changed = rows.filter((r) => {
    const old = roster.get(r.studentId);
    return old && (old.status !== r.status || (old.note ?? null) !== r.note);
  });
  const a = schema.attendance;
  await db.transaction(async (tx) => {
    if (changed.length) {
      await tx
        .insert(a)
        .values(changed.map((r) => ({ ...r, sessionId, sectionId: target.kind === "section" ? target.id : null, date: session.date, recordedBy: actor.id })))
        .onConflictDoUpdate({
          target: [a.sessionId, a.studentId],
          set: { status: sql`excluded.status`, note: sql`excluded.note`, recordedBy: actor.id, updatedAt: new Date() },
        });
      const edits = changed.filter((r) => roster.get(r.studentId)!.status !== null);
      await audit(
        {
          actorId: actor.id,
          action: edits.length ? "attendance.edit" : "attendance.record",
          entity: "session",
          entityId: sessionId,
          before: edits.length ? edits.map((r) => ({ studentId: r.studentId, status: roster.get(r.studentId)!.status, note: roster.get(r.studentId)!.note })) : null,
          after: { target: targetKey(target), date: session.date, recorded: changed.length - edits.length, changes: edits },
        },
        tx,
      );
    }
    await tx.update(schema.activitySession).set({ status: "held" }).where(eq(schema.activitySession.id, sessionId));
  });
  return changed.length;
}

export type AttendanceCount = { present: number; late: number; excused: number; absent: number; total: number; rate: number | null };
/** Attendance rate = (present + late) / all recorded sessions. The one formula used everywhere, and shown next to the rate. */
export const rateOf = (n: { present: number; late: number; total: number }) => (n.total ? Math.round(((n.present + n.late) / n.total) * 1000) / 10 : null);

export const pillarSql = sql<"course" | "hymn" | "abinet" | "department">`case when ${schema.activitySession.sectionId} is not null then 'course' when ${schema.activitySession.hymnGroupId} is not null then 'hymn' when ${schema.activitySession.departmentId} is not null then 'department' else 'abinet' end`;
const n = (s: Presence) => sql<number>`count(*) filter (where ${schema.attendance.status} = ${sql.raw(`'${s}'`)})`.mapWith(Number);
export const countColumns = { present: n("present"), late: n("late"), excused: n("excused"), absent: n("absent"), total: count() };

/** One student's attendance per pillar between two dates (normally one academic year). */
export async function attendanceByPillar(studentId: string, from: string, to: string) {
  const rows = await db
    .select({ pillar: pillarSql, ...countColumns })
    .from(schema.attendance)
    .innerJoin(schema.activitySession, eq(schema.activitySession.id, schema.attendance.sessionId))
    .where(and(eq(schema.attendance.studentId, studentId), gte(schema.attendance.date, from), lte(schema.attendance.date, to)))
    .groupBy(pillarSql);
  return rows.map((r) => ({ ...r, rate: rateOf(r) }));
}

/** Course attendance rate per student for one academic year, wherever in the school they sat. */
export async function courseAttendance(yearId: string, studentIds?: string[]): Promise<Map<string, AttendanceCount>> {
  if (studentIds && !studentIds.length) return new Map();
  const rows = await db
    .select({ id: schema.attendance.studentId, ...countColumns })
    .from(schema.attendance)
    .innerJoin(schema.section, eq(schema.section.id, schema.attendance.sectionId))
    .where(and(isNotNull(schema.attendance.sectionId), eq(schema.section.academicYearId, yearId), studentIds ? inArray(schema.attendance.studentId, studentIds) : undefined))
    .groupBy(schema.attendance.studentId);
  return new Map(rows.map(({ id, ...r }) => [id, { ...r, rate: rateOf(r) }]));
}
