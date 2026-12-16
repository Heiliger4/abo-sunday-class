import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { and, eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, schema } from "@/db";
import { audienceOptions, EVERYONE, giveAward, parseAudience, studentNotices } from "@/domain/audience";
import { assignAdmin, endAdminAssignment, findDuplicates, registerStudent, resetStudentPassword, searchStudents, setStudentStatus, setTeacherProfile, studentAccess, type StudentInput } from "@/domain/people";
import { assignTeacher, endMembership, enrollStudents, placeStudents, saveUnit, setUnitArchived, transferStudent } from "@/domain/placements";
import { closeYear, confirmPromotion, promotionReview, suggest } from "@/domain/promotion";
import { finalResults, publishResults, saveCourseWeights, yearTotal } from "@/domain/results";
import { reportsFor, runReport, toCsv } from "@/domain/reports";
import { addDays, addSession, agenda, findConflicts, saveAttendance, saveEntry, sessionRoster, studentUnits, weekdayOf } from "@/domain/schedule";
import { imageIsPublic, saveItem, setItemStatus } from "@/domain/showcase";
import { managedUnits, taughtUnits } from "@/domain/targets";
import { addisToday, getDictionary } from "@/i18n";
import { ActionError, UserError } from "@/lib/errors";
import { computeResults } from "@/lib/grading";
import { upsertMark } from "@/lib/marks";
import { loadGrants, type Actor } from "@/lib/permissions";

const today = addisToday();
const person = (name: string, more: Partial<StudentInput> = {}): StudentInput => ({ name, nameAm: null, birthDate: null, gender: null, phone: null, guardianName: null, guardianRelation: null, guardianPhone: null, ...more });
const forbidden = (p: Promise<unknown>) => assert.rejects(p, (e) => e instanceof ActionError);
const refused = (p: Promise<unknown>, key: string) => assert.rejects(p, (e) => e instanceof UserError && e.message === key);
/** A row the database itself must refuse. */
const dbRefuses = (p: Promise<unknown>) => assert.rejects(p, (e: Error & { cause?: { code?: string } }) => /^23/.test(e.cause?.code ?? ""));

async function account(id: string, role: Actor["role"]) {
  await db.insert(schema.user).values({ id, name: id, email: `${id}@test.local`, username: id, role });
  if (role === "teacher") await db.insert(schema.teacherProfile).values({ userId: id });
}
const as = async (id: string, role: Actor["role"] = "staff"): Promise<Actor> => ({ id, role, grants: await loadGrants(id, role) });

const ids = {} as Record<string, string>;
let main: Actor;
const student = async (name: string) => (ids[name] = (await registerStudent(main, person(name))).id);

before(async () => {
  await db.execute(sql`drop schema public cascade`);
  await db.execute(sql`create schema public`);
  await db.execute(sql`drop schema if exists drizzle cascade`);
  await migrate(db, { migrationsFolder: "drizzle" });

  await account("main", "admin");
  main = await as("main", "admin");
  for (const id of ["courseA", "grade1Admin", "hymnA", "youthA", "abinetA", "depA", "depB", "nobody"]) await account(id, "staff");
  for (const id of ["teacherA", "teacherB"]) await account(id, "teacher");

  const [y1] = await db.insert(schema.academicYear).values({ name: "Y1", startDate: addDays(today, -200), endDate: addDays(today, 100), isCurrent: true }).returning();
  const [y2] = await db.insert(schema.academicYear).values({ name: "Y2", startDate: addDays(today, 120), endDate: addDays(today, 400) }).returning();
  const [t1] = await db.insert(schema.term).values({ academicYearId: y1.id, name: "T1" }).returning();
  Object.assign(ids, { y1: y1.id, y2: y2.id, t1: t1.id });
  for (const n of [1, 2, 11, 12]) {
    const [l] = await db.insert(schema.level).values({ name: `Grade ${n}`, gradeNumber: n, sortOrder: n }).returning();
    ids[`g${n}`] = l.id;
    for (const [y, yid] of [["y1", y1.id], ["y2", y2.id]]) {
      const [s] = await db.insert(schema.section).values({ academicYearId: yid, levelId: l.id, name: "A" }).returning();
      ids[`${y}g${n}A`] = s.id;
    }
  }
  const [b] = await db.insert(schema.section).values({ academicYearId: y1.id, levelId: ids.g1, name: "B", capacity: 1 }).returning();
  ids.y1g1B = b.id;
  ids.children = await saveUnit(main, "hymn", { name: "Children", nameAm: null, sortOrder: 1, category: "children" });
  ids.youth = await saveUnit(main, "hymn", { name: "Youth", nameAm: null, sortOrder: 2, category: "youth" });
  ids.lv1 = await saveUnit(main, "abinet", { name: "Level 1", nameAm: null, sortOrder: 1 });
  ids.lv2 = await saveUnit(main, "abinet", { name: "Level 2", nameAm: null, sortOrder: 2 });
  ids.lv2g = await saveUnit(main, "abinet_group", { name: "Group A", nameAm: null, sortOrder: 0, abinetLevelId: ids.lv2 });
  ids.dA = await saveUnit(main, "department", { name: "Dep A", nameAm: null, sortOrder: 1 });
  ids.dB = await saveUnit(main, "department", { name: "Dep B", nameAm: null, sortOrder: 2 });

  const role = (userId: string, r: "course" | "hymn" | "abinet" | "department", scopeId: string | null = null) => assignAdmin(main, { userId, role: r, scopeId, startDate: today, endDate: null });
  await role("courseA", "course");
  await role("grade1Admin", "course", ids.g1);
  await role("hymnA", "hymn");
  await role("youthA", "hymn", ids.youth);
  await role("abinetA", "abinet");
  await role("depA", "department", ids.dA);
  await role("depB", "department", ids.dB);
});
after(() => db.$client.end());

describe("registration (WF1, N1, BR21)", () => {
  test("one profile and one account with a unique code and a hashed password", async () => {
    const r = await registerStudent(await as("courseA"), person("Selam", { birthDate: "2015-01-02", guardianPhone: "0911 22 33 44" }));
    ids.selam = r.id;
    assert.match(r.code, /^ABO-\d{5}$/);
    const [acc] = await db.select().from(schema.account).where(eq(schema.account.userId, r.id));
    assert.ok(acc.password && !acc.password.includes(r.password));
    const log = await db.select().from(schema.auditLog).where(eq(schema.auditLog.entityId, r.id));
    assert.ok(log.length > 0 && !JSON.stringify(log).includes(r.password), "logged, without the password");
    await dbRefuses(db.insert(schema.studentProfile).values({ userId: r.id }).execute());
  });
  test("duplicates are found by name, and by phone with birth date", async () => {
    assert.deepEqual((await findDuplicates(person(" selam ")))[0].why, ["name"]);
    const [d] = await findDuplicates(person("Other", { birthDate: "2015-01-02", phone: "+251911223344" }));
    assert.deepEqual(d.why, ["phone", "birthDate"]);
    assert.equal((await findDuplicates(person("Sibling", { birthDate: "2017-01-02", phone: "+251911223344" }))).length, 0);
  });
  test("other pillars cannot register students", async () => {
    for (const who of ["hymnA", "abinetA", "depA", "nobody"]) await forbidden(registerStudent(await as(who), person("X")));
  });
  test("pillar admins may reset a student's password, but never that of a student who is also a teacher", async () => {
    assert.equal((await resetStudentPassword(await as("hymnA"), ids.selam)).length, 10);
    await forbidden(resetStudentPassword(await as("depA"), ids.selam));
    await setTeacherProfile(main, ids.selam, true, null);
    await forbidden(resetStudentPassword(await as("hymnA"), ids.selam));
    await setTeacherProfile(main, ids.selam, false, null);
  });
});

describe("placements (WF2, BR1, BR2, BR5, BR6)", () => {
  test("four admins place the same student, each only in their own pillar", async () => {
    const s = [ids.selam];
    await enrollStudents(await as("courseA"), ids.y1g1A, s);
    await placeStudents(await as("hymnA"), { kind: "hymn", id: ids.children }, s);
    await placeStudents(await as("abinetA"), { kind: "abinet", id: ids.lv1 }, s);
    await placeStudents(await as("depA"), { kind: "department", id: ids.dA }, s);
    await placeStudents(await as("depB"), { kind: "department", id: ids.dB }, s);
    const units = await studentUnits(ids.selam);
    assert.deepEqual(units.map((u) => u.pillar), ["course", "hymn", "abinet", "department", "department"]);

    await forbidden(placeStudents(await as("hymnA"), { kind: "section", id: ids.y1g1A }, s));
    await forbidden(placeStudents(await as("courseA"), { kind: "hymn", id: ids.children }, s));
    await forbidden(placeStudents(await as("depA"), { kind: "department", id: ids.dB }, s));
    await forbidden(placeStudents(await as("grade1Admin"), { kind: "section", id: ids.y1g2A }, s));
  });
  test("a second class in the same year is not opened, and the database refuses it too", async () => {
    const r = await enrollStudents(main, ids.y1g2A, [ids.selam]);
    assert.deepEqual([("added" in r && r.added), r.skipped], [0, ["Selam"]]);
    await dbRefuses(db.insert(schema.enrollment).values({ studentId: ids.selam, sectionId: ids.y1g2A, academicYearId: ids.y1 }).execute());
    // … and an enrollment cannot claim another year than its class
    await dbRefuses(db.insert(schema.enrollment).values({ studentId: ids.selam, sectionId: ids.y1g2A, academicYearId: ids.y2 }).execute());
  });
  test("transfer closes the old enrollment and opens a new one", async () => {
    const [old] = await db.select().from(schema.enrollment).where(eq(schema.enrollment.studentId, ids.selam));
    await transferStudent(await as("courseA"), old.id, ids.y1g1B, "moved house");
    const rows = await db.select().from(schema.enrollment).where(eq(schema.enrollment.studentId, ids.selam));
    assert.equal(rows.length, 2);
    const was = rows.find((r) => r.id === old.id)!;
    assert.deepEqual([was.sectionId, was.status, was.endDate, was.note], [ids.y1g1A, "transferred", today, "moved house"]);
    assert.equal(rows.filter((r) => r.status === "active").length, 1);
    await refused(transferStudent(main, old.id, ids.y1g2A, null), "alreadyClosed");
  });
  test("a full class refuses more students", async () => {
    await refused(enrollStudents(main, ids.y1g1B, [await student("Late")]), "sectionFull");
  });
  test("moving a hymn group and advancing an Abinet level keep the old records", async () => {
    await placeStudents(await as("hymnA"), { kind: "hymn", id: ids.youth }, [ids.selam]);
    await placeStudents(await as("abinetA"), { kind: "abinet_group", id: ids.lv2g }, [ids.selam], { advanced: true });
    const h = await db.select().from(schema.hymnMembership).where(eq(schema.hymnMembership.studentId, ids.selam));
    assert.deepEqual(h.map((x) => [x.status, !!x.endDate]).sort(), [["active", false], ["moved", true]]);
    const a = await db.select().from(schema.abinetPlacement).where(eq(schema.abinetPlacement.studentId, ids.selam));
    assert.deepEqual(a.map((x) => x.status).sort(), ["active", "advanced"]);
    assert.equal(a.find((x) => x.status === "active")!.abinetLevelId, ids.lv2);
    await dbRefuses(db.insert(schema.hymnMembership).values({ studentId: ids.selam, hymnGroupId: ids.children }).execute());
  });
  test("a group admin cannot take a student out of someone else's group", async () => {
    const kid = await student("Kid");
    await placeStudents(main, { kind: "hymn", id: ids.children }, [kid]);
    await refused(placeStudents(await as("youthA"), { kind: "hymn", id: ids.youth }, [kid]), "placedElsewhere");
  });
  test("leaving one department leaves the other alone; groups with members cannot be archived", async () => {
    const m = schema.departmentMembership;
    const [a] = await db.select().from(m).where(and(eq(m.studentId, ids.selam), eq(m.departmentId, ids.dA)));
    await forbidden(endMembership(await as("depB"), "department", a.id, null));
    await endMembership(await as("depA"), "department", a.id, null);
    const rows = await db.select().from(m).where(eq(m.studentId, ids.selam));
    assert.deepEqual(rows.map((r) => r.status).sort(), ["active", "left"]);
    await refused(setUnitArchived(main, { kind: "department", id: ids.dB }, true), "unitHasMembers");
  });
  test("someone who leaves the school keeps the records but loses places and login", async () => {
    const id = await student("Leaver");
    await enrollStudents(main, ids.y1g2A, [id]);
    await setStudentStatus(await as("courseA"), id, "transferred_out");
    const [e] = await db.select().from(schema.enrollment).where(eq(schema.enrollment.studentId, id));
    const [u] = await db.select().from(schema.user).where(eq(schema.user.id, id));
    assert.deepEqual([e.status, u.banned], ["withdrawn", true]);
    await refused(enrollStudents(main, ids.y1g2A, [id]), "notActiveStudent");
  });
});

describe("scope (N2, section 7)", () => {
  test("a department admin sees only their own department", async () => {
    const depA = await as("depA");
    assert.deepEqual((await managedUnits(depA)).map((u) => u.id), [ids.dA]);
    // Selam has left department A, so only "some student" is visible: no contact, no other pillar.
    const see = await studentAccess(await as("depB"), ids.selam);
    assert.deepEqual([see.basic, see.contact, see.course, see.hymn, see.abinet, see.departments], [true, true, false, false, false, [ids.dB]]);
    const kid = await studentAccess(depA, ids.Kid);
    assert.deepEqual([kid.basic, kid.contact, kid.departments], [true, false, []]);
    // Filtering by someone else's group must not reveal who is in it.
    const all = await searchStudents(depA, {}, 1, 100);
    const trick = await searchStudents(depA, { hymnGroupId: ids.children, departmentId: ids.dB }, 1, 100);
    assert.equal(trick.total, all.total);
  });
  test("a person without a role sees nobody", async () => {
    const none = await as("nobody");
    await forbidden(searchStudents(none, {}, 1));
    assert.equal((await studentAccess(none, ids.selam)).basic, false);
    assert.deepEqual(reportsFor(none), []);
  });
  test("a teacher sees only students of their own groups, and nothing of other pillars", async () => {
    await assignTeacher(await as("hymnA"), { kind: "hymn", id: ids.children }, "teacherA", "lead");
    const t = await as("teacherA", "teacher");
    assert.deepEqual((await taughtUnits(t)).map((u) => u.id), [ids.children]);
    assert.deepEqual((await searchStudents(t, {}, 1)).rows.map((r) => r.name), ["Kid"]);
    assert.equal((await studentAccess(t, ids.selam)).basic, false);
    const kid = await studentAccess(t, ids.Kid);
    assert.deepEqual([kid.basic, kid.hymn, kid.course, kid.account], [true, true, false, false]);
    await forbidden(assignTeacher(await as("abinetA"), { kind: "hymn", id: ids.children }, "teacherB", "lead"));
    await refused(assignTeacher(main, { kind: "hymn", id: ids.children }, "nobody", "lead"), "notATeacher");
  });
  test("a role ends at once, and only the main admin gives roles", async () => {
    await forbidden(assignAdmin(await as("courseA"), { userId: "nobody", role: "course", scopeId: null, startDate: today, endDate: null }));
    await assignAdmin(main, { userId: "nobody", role: "hymn", scopeId: null, startDate: today, endDate: null });
    assert.equal((await as("nobody")).grants.hymn, "all");
    const [row] = await db.select().from(schema.adminAssignment).where(eq(schema.adminAssignment.userId, "nobody"));
    await endAdminAssignment(main, row.id);
    assert.deepEqual((await as("nobody")).grants.hymn, []);
    await dbRefuses(db.insert(schema.adminAssignment).values({ userId: "nobody", role: "department" }).execute());
    await dbRefuses(db.insert(schema.adminAssignment).values({ userId: "nobody", role: "hymn", departmentId: ids.dA }).execute());
  });
  test("a student can teach with the same account", async () => {
    await setTeacherProfile(main, ids.Late, true, "Hymns");
    await assignTeacher(main, { kind: "hymn", id: ids.youth }, ids.Late, "assistant");
    const t = await as(ids.Late, "student");
    assert.deepEqual((await taughtUnits(t)).map((u) => u.id), [ids.youth]);
  });
  test("reports respect scope; only the main admin gets all four pillars", async () => {
    const ctx = { t: getDictionary("en"), locale: "en" as const, params: {}, minResult: 50, minAttendance: 70 };
    await forbidden(runReport(await as("courseA"), "cross", ctx));
    const r = await runReport(await as("depB"), "departments", ctx);
    assert.ok(r.rows.length && r.rows.every((x) => x.cells[0] === "Dep B"));
    assert.ok((await runReport(main, "cross", ctx)).rows.some((x) => x.cells.includes("Dep B")));
    assert.ok(toCsv({ columns: ["a"], rows: [{ cells: ["=1+1"] }, { cells: ['x"y'] }] }).includes("'=1+1\r\n\"x\"\"y\""));
  });
});

describe("timetable and attendance (WF3, WF4, BR8 to BR12)", () => {
  const entry = (over = {}) => ({ dayOfWeek: weekdayOf(today), startTime: "09:00", endTime: "10:00", place: "Hall 1", startDate: addDays(today, -30), endDate: null, ...over });
  test("clashes are reported and saved only when accepted", async () => {
    const hymnA = await as("hymnA");
    const first = await saveEntry(hymnA, { kind: "hymn", id: ids.youth }, entry());
    assert.ok(first.id);
    const abinet = await as("abinetA");
    const clash = entry({ startTime: "09:30", endTime: "10:30", place: " hall  1 " });
    const tried = await saveEntry(abinet, { kind: "abinet", id: ids.lv2 }, clash);
    assert.equal(tried.id, null);
    assert.deepEqual(tried.conflicts.map((c) => c.why), ["room", "students"]);
    assert.equal((await saveEntry(abinet, { kind: "abinet", id: ids.lv2 }, clash, { acceptConflicts: true, block: true })).id, null);
    assert.ok((await saveEntry(abinet, { kind: "abinet", id: ids.lv2 }, clash, { acceptConflicts: true })).id);
    assert.equal((await findConflicts({ kind: "hymn", id: ids.children }, entry({ startTime: "10:30", endTime: "11:00" }))).length, 0);
    await refused(saveEntry(hymnA, { kind: "hymn", id: ids.youth }, entry({ endTime: "08:00" })), "endAfterStart");
    await forbidden(saveEntry(hymnA, { kind: "section", id: ids.y1g1A }, entry()));
  });
  test("the student's schedule merges all pillars in time order without repeats", async () => {
    const list = await agenda(await studentUnits(ids.selam), today, addDays(today, 13));
    const keys = list.map((o) => `${o.date} ${o.startTime} ${o.unit.id}`);
    assert.equal(new Set(keys).size, keys.length);
    assert.equal(keys.length, 4);
    assert.deepEqual(keys, [...keys].sort());
  });
  test("one record per student and session; edits are logged; outsiders cannot be marked", async () => {
    const t = await as("teacherA", "teacher");
    const id = await addSession(t, { kind: "hymn", id: ids.children }, { date: today, startTime: null, endTime: null, place: null, note: null });
    assert.equal(await saveAttendance(t, id, [{ studentId: ids.Kid, status: "absent", note: null }, { studentId: ids.selam, status: "present", note: null }]), 1);
    assert.equal(await saveAttendance(t, id, [{ studentId: ids.Kid, status: "late", note: "bus" }]), 1);
    assert.equal(await saveAttendance(t, id, [{ studentId: ids.Kid, status: "late", note: "bus" }]), 0);
    const rows = await db.select().from(schema.attendance).where(eq(schema.attendance.sessionId, id));
    assert.deepEqual(rows.map((r) => [r.studentId, r.status]), [[ids.Kid, "late"]]);
    await dbRefuses(db.insert(schema.attendance).values({ sessionId: id, studentId: ids.Kid, date: today, status: "present" }).execute());
    const [log] = await db.select().from(schema.auditLog).where(and(eq(schema.auditLog.entityId, id), eq(schema.auditLog.action, "attendance.edit")));
    assert.equal((log.before as { status: string }[])[0].status, "absent");
    await forbidden(saveAttendance(await as("teacherB", "teacher"), id, []));
    await forbidden(saveAttendance(await as("abinetA"), id, []));
  });
  test("the list follows membership dates", async () => {
    const t = { kind: "hymn" as const, id: ids.children };
    const m = schema.hymnMembership;
    await db.update(m).set({ startDate: addDays(today, -10) }).where(and(eq(m.studentId, ids.selam), eq(m.hymnGroupId, ids.children)));
    const on = async (date: string) => (await sessionRoster(t, { id: ids.y1, date })).map((r) => r.name);
    assert.deepEqual(await on(addDays(today, -5)), ["Selam"]); // before the move, and before Kid joined
    assert.deepEqual(await on(today), ["Kid"]);
  });
  test("no attendance for a future session", async () => {
    const id = await addSession(main, { kind: "hymn", id: ids.children }, { date: addDays(today, 3), startTime: null, endTime: null, place: null, note: null });
    await refused(saveAttendance(main, id, [{ studentId: ids.Kid, status: "present", note: null }]), "sessionInFuture");
  });
});

describe("results (WF5, BR13 to BR17)", () => {
  const score = async (student: string, col: string, n: number | null, reason?: string) => upsertMark(await as("teacherA", "teacher"), ids[col], student, n, "test", reason);
  before(async () => {
    ids.Good = await student("Good");
    ids.Weak = await student("Weak");
    await enrollStudents(main, ids.y1g11A, [ids.Good, ids.Weak]);
    const [exam, work] = await db.insert(schema.assessmentCategory).values([{ name: "Exam", weight: "60" }, { name: "Assignment", weight: "40" }]).returning();
    const [sub] = await db.insert(schema.subject).values({ code: "S", name: "Scripture" }).returning();
    const [c] = await db.insert(schema.course).values({ sectionId: ids.y1g11A, subjectId: sub.id, teacherId: "teacherA" }).returning();
    Object.assign(ids, { exam: exam.id, work: work.id, course: c.id });
    const [a] = await db.insert(schema.assessment).values({ courseId: c.id, termId: ids.t1, categoryId: exam.id, name: "Final", maxMarks: "50" }).returning();
    ids.examCol = a.id;
  });
  test("publishing is blocked until the weights in use add up to 100", async () => {
    await refused(publishResults(await as("courseA"), ids.course, ids.t1), "weightsNot100");
    const [b] = await db.insert(schema.assessment).values({ courseId: ids.course, termId: ids.t1, categoryId: ids.work, name: "Essay", maxMarks: "20" }).returning();
    ids.workCol = b.id;
  });
  test("total out of 100 is the weighted sum, and a missing mark is not a zero", async () => {
    await score(ids.Good, "examCol", 45); // 90% of 60 = 54
    await score(ids.Good, "workCol", 10); // 50% of 40 = 20
    await score(ids.Weak, "examCol", 0);
    const { rows, usedWeight } = await computeResults(ids.course, ids.t1, [{ id: ids.Good, name: "" }, { id: ids.Weak, name: "" }]);
    assert.equal(usedWeight, 100);
    assert.deepEqual([rows[0].percent, rows[0].missing, rows[0].breakdown.map((b) => b.points)], [74, 0, [54, 20]]);
    assert.deepEqual([rows[1].percent, rows[1].missing], [0, 1]);
    await refused(score(ids.Good, "examCol", 51), "markRange");
    await refused(score(ids.Good, "examCol", -1), "markRange");
  });
  test("teachers cannot publish; after publishing a change needs a reason and is logged", async () => {
    await forbidden(publishResults(await as("teacherA", "teacher"), ids.course, ids.t1));
    await forbidden(publishResults(await as("grade1Admin"), ids.course, ids.t1));
    assert.equal((await finalResults(ids.y1)).size, 0, "drafts are not results");
    assert.deepEqual(await publishResults(await as("courseA"), ids.course, ids.t1), { version: 1, missing: 1 });
    await refused(score(ids.Good, "workCol", 12), "reasonNeeded");
    await score(ids.Good, "workCol", 12, "counting error");
    assert.equal((await finalResults(ids.y1)).get(ids.Good)!.total, 74, "published results stay frozen until published again");
    const [log] = await db.select().from(schema.auditLog).where(eq(schema.auditLog.action, "mark.edit_published"));
    assert.equal((log.after as { reason: string }).reason, "counting error");
  });
  test("a course can have its own weights, if they add up to 100", async () => {
    const t = await as("teacherA", "teacher");
    await refused(saveCourseWeights(t, ids.course, { [ids.exam]: 50, [ids.work]: 40 }), "weightsNot100");
    await forbidden(saveCourseWeights(await as("teacherB", "teacher"), ids.course, { [ids.exam]: 50, [ids.work]: 50 }));
    await saveCourseWeights(t, ids.course, { [ids.exam]: 50, [ids.work]: 50 });
    const { rows } = await computeResults(ids.course, ids.t1, [{ id: ids.Good, name: "" }]);
    assert.equal(rows[0].percent, 75); // 45 + 30
  });
  test("the year total averages subjects, not single publications", () => {
    assert.equal(yearTotal([{ subjectId: "a", percent: 50 }, { subjectId: "a", percent: 70 }, { subjectId: "b", percent: 90 }]), 75);
  });
});

describe("promotion (WF8, BR18, BR19)", () => {
  const limits = { minResult: 50, minAttendance: 70 };
  test("suggestion needs both marks, and says so when data is missing", () => {
    assert.equal(suggest(50, 70, limits), "promote");
    assert.equal(suggest(49.9, 100, limits), "retain");
    assert.equal(suggest(90, 69.9, limits), "retain");
    assert.equal(suggest(null, 100, limits), "unclear");
    assert.equal(suggest(80, null, limits), "unclear");
  });
  test("promote and retain open new enrollments and keep the old ones", async () => {
    const admin = await as("courseA");
    const s = await addSession(admin, { kind: "section", id: ids.y1g11A }, { date: today, startTime: null, endTime: null, place: null, note: null });
    await saveAttendance(admin, s, [{ studentId: ids.Good, status: "present", note: null }, { studentId: ids.Weak, status: "present", note: null }]);
    await placeStudents(main, { kind: "hymn", id: ids.youth }, [ids.Good]);
    const review = await promotionReview(admin, ids.y1g11A, limits);
    const row = (id: string) => review.rows.find((r) => r.id === id)!;
    assert.deepEqual([row(ids.Good).suggestion, row(ids.Weak).suggestion], ["promote", "retain"]);
    assert.deepEqual(review.promoteTo.map((x) => x.id), [ids.y2g12A]);
    const to = { promoteTo: ids.y2g12A, retainTo: ids.y2g11A };
    const good = { enrollmentId: row(ids.Good).enrollmentId, decision: "promote" as const, note: null };
    const weak = { enrollmentId: row(ids.Weak).enrollmentId, decision: "promote" as const, note: null };
    await refused(confirmPromotion(admin, ids.y1g11A, [good, weak], to, limits), "overrideNote");
    await refused(confirmPromotion(admin, ids.y1g11A, [good], { ...to, promoteTo: ids.y2g1A }, limits), "noNextClass");
    await forbidden(confirmPromotion(await as("grade1Admin"), ids.y1g11A, [good], to, limits));
    assert.deepEqual(await confirmPromotion(admin, ids.y1g11A, [good, { ...weak, decision: "retain" }], to, limits), { promoted: 1, retained: 1, graduated: 0 });
    const rows = await db.select().from(schema.enrollment).where(eq(schema.enrollment.studentId, ids.Good));
    assert.deepEqual(rows.map((r) => [r.sectionId, r.status]).sort(), [[ids.y1g11A, "promoted"], [ids.y2g12A, "active"]].sort());
    const [h] = await db.select().from(schema.hymnMembership).where(eq(schema.hymnMembership.studentId, ids.Good));
    assert.equal(h.status, "active", "other pillars are not touched");
  });
  test("grade 12 graduates, and a closed year is read-only except for the main admin", async () => {
    const admin = await as("courseA");
    const old = await student("Senior");
    await enrollStudents(admin, ids.y1g12A, [old]);
    const [e] = await db.select().from(schema.enrollment).where(eq(schema.enrollment.studentId, old));
    await refused(closeYear(admin, ids.y1, true), "yearHasActive");
    assert.deepEqual(await confirmPromotion(admin, ids.y1g12A, [{ enrollmentId: e.id, decision: "promote", note: "approved by the council" }], { promoteTo: null, retainTo: null }, limits), { promoted: 0, retained: 0, graduated: 1 });
    const [p] = await db.select().from(schema.studentProfile).where(eq(schema.studentProfile.userId, old));
    assert.equal(p.status, "graduated");
    await db.update(schema.enrollment).set({ status: "withdrawn", endDate: today }).where(and(eq(schema.enrollment.academicYearId, ids.y1), eq(schema.enrollment.status, "active")));
    await closeYear(admin, ids.y1, true);
    await refused(upsertMark(await as("teacherA", "teacher"), ids.workCol, ids.Good, 1, "test", "late"), "yearClosed");
    await refused(enrollStudents(admin, ids.y1g2A, [ids.Kid]), "yearClosed");
    assert.ok(await upsertMark(main, ids.workCol, ids.Good, 13, "test", "correction"));
  });
});

describe("announcements and awards (WF9, BR20)", () => {
  test("each admin addresses only their own area, and students see only what is theirs and current", async () => {
    const depA = await as("depA");
    assert.deepEqual((await audienceOptions(depA)).map((o) => o.value), [`department:${ids.dA}`]);
    await forbidden(parseAudience(depA, `department:${ids.dB}`));
    await forbidden(parseAudience(depA, `level:${ids.g1}`));
    const post = (titleEn: string, where: object) => db.insert(schema.announcement).values({ titleEn, audience: "students", ...EVERYONE, ...where });
    await post("for B", { departmentId: ids.dB });
    await post("for A", { departmentId: ids.dA });
    await post("for all", {});
    await post("over", { expiresOn: addDays(today, -1) });
    await post("later", { publishOn: addDays(today, 1) });
    const seen = (await studentNotices(ids.selam, [])).map((n) => n.a.titleEn).sort();
    assert.deepEqual(seen, ["for B", "for all"]);
  });
  test("awards stay inside the giver's area", async () => {
    const award = { title: "Good service", titleAm: null, reason: "Every week", awardedOn: today };
    await giveAward(await as("depB"), { ...award, studentId: ids.selam, category: "service", departmentId: ids.dB });
    await forbidden(giveAward(await as("depB"), { ...award, studentId: ids.selam, category: "hymn", departmentId: null }));
    await forbidden(giveAward(await as("depB"), { ...award, studentId: ids.selam, category: "service", departmentId: ids.dA }));
    await refused(giveAward(await as("youthA"), { ...award, studentId: ids.Kid, category: "hymn", departmentId: null }), "notYourStudent");
  });
});

describe("servants and gallery (WF10, BR26 to BR29)", () => {
  const servant = { name: "Test servant", role: "Teacher", photo: "showcase/2026-12/a.webp", bioEn: "Text" };
  test("a department admin drafts for their own department and cannot publish", async () => {
    const depA = await as("depA");
    await forbidden(saveItem(depA, "servant", null, { ...servant, departmentId: ids.dB }));
    await forbidden(saveItem(depA, "servant", null, servant));
    ids.servant = (await saveItem(depA, "servant", null, { ...servant, departmentId: ids.dA })).id;
    await refused(setItemStatus(depA, "servant", ids.servant, "published"), "publishMainOnly");
    await forbidden(setItemStatus(await as("depB"), "servant", ids.servant, "archived"));
    await forbidden(saveItem(await as("courseA"), "servant", null, servant));
  });
  test("nothing goes public without consent, not even past the code", async () => {
    await refused(setItemStatus(main, "servant", ids.servant, "published"), "consentNeeded");
    await dbRefuses(db.update(schema.servantProfile).set({ status: "published" }).where(eq(schema.servantProfile.id, ids.servant)).execute());
    assert.equal(await imageIsPublic(servant.photo), false);
    await saveItem(main, "servant", ids.servant, { consent: true });
    await setItemStatus(main, "servant", ids.servant, "published");
    assert.equal(await imageIsPublic("showcase/2026-12/a-s.webp"), true);
    // Consent withdrawn: gone at once
    await saveItem(main, "servant", ids.servant, { consent: false });
    assert.equal(await imageIsPublic(servant.photo), false);
  });
  test("a photo of a child also needs the guardian's consent", async () => {
    const album = (await saveItem(main, "album", null, { titleEn: "Feast" })).id;
    const photo = { albumId: album, width: 1, height: 1, consent: true };
    const kid = (await saveItem(main, "photo", null, { ...photo, image: "showcase/2026-12/kid.webp", showsMinor: true })).id;
    await refused(setItemStatus(main, "album", album, "published"), "albumNeedsPhotos");
    await saveItem(main, "photo", null, { ...photo, image: "showcase/2026-12/ok.webp" });
    await setItemStatus(main, "album", album, "published");
    assert.equal(await imageIsPublic("showcase/2026-12/ok.webp"), true);
    assert.equal(await imageIsPublic("showcase/2026-12/kid.webp"), false);
    await refused(setItemStatus(main, "photo", kid, "published"), "consentNeeded");
  });
  test("a servant profile never creates a login", async () => {
    const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.user).where(eq(schema.user.name, servant.name));
    assert.equal(n, 0);
  });
});
