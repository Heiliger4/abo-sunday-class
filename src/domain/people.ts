import "server-only";
import { randomInt } from "node:crypto";
import { and, asc, count, desc, eq, exists, ilike, inArray, ne, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { addisToday } from "@/i18n";
import { auth } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { ActionError, UserError } from "@/lib/errors";
import { hasAny, inScope, isCourseAdmin, isPillarAdmin, todaySql, type Actor, type Scope } from "@/lib/permissions";
import { closeRow, enrollStudents } from "./placements";
import { PILLAR_OF, teachingIn, type Kind } from "./targets";

export type StudentInput = {
  name: string;
  nameAm: string | null;
  birthDate: string | null;
  gender: "male" | "female" | null;
  phone: string | null;
  guardianName: string | null;
  guardianRelation: string | null;
  guardianPhone: string | null;
};

/** Letters that cannot be confused when a password is copied from paper. */
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export const newPassword = () => Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

const squash = (v: string) => v.trim().toLowerCase().replace(/\s+/g, " ");
const digits = (v: string | null) => (v ?? "").replace(/\D/g, "").slice(-9);

export type Duplicate = { id: string; name: string; code: string; why: ("name" | "phone" | "birthDate")[] };

/** People who may already be this student: the same name, or the same phone together with the same birth date. */
export async function findDuplicates(v: StudentInput): Promise<Duplicate[]> {
  const u = schema.user;
  const sp = schema.studentProfile;
  const clean = (c: SQL | typeof u.name | typeof u.nameAm) => sql`lower(regexp_replace(trim(coalesce(${c}, '')), '\\s+', ' ', 'g'))`;
  const tail = (c: typeof u.phone | typeof sp.guardianPhone) => sql`right(regexp_replace(coalesce(${c}, ''), '\\D', '', 'g'), 9)`;
  const phones = [digits(v.phone), digits(v.guardianPhone)].filter((p) => p.length >= 7);
  const names = or(sql`${clean(u.name)} = ${squash(v.name)}`, v.nameAm ? sql`${clean(u.nameAm)} = ${squash(v.nameAm)}` : undefined)!;
  const phone = phones.length ? or(inArray(tail(u.phone), phones), inArray(tail(sp.guardianPhone), phones)) : undefined;
  const rows = await db
    .select({ id: u.id, name: u.name, code: sp.code, birthDate: sp.birthDate, sameName: sql<boolean>`${names}`, samePhone: phone ? sql<boolean>`${phone}` : sql<boolean>`false` })
    .from(u)
    .innerJoin(sp, eq(sp.userId, u.id))
    .where(or(names, phone && v.birthDate ? and(phone, eq(sp.birthDate, v.birthDate)) : undefined))
    .limit(10);
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    code: r.code,
    why: [...(r.sameName ? (["name"] as const) : []), ...(r.samePhone ? (["phone"] as const) : []), ...(v.birthDate && r.birthDate === v.birthDate ? (["birthDate"] as const) : [])],
  }));
}

/** Registration is for the main admin and course admins. Other pillars place students who are already registered. */
export const canRegister = (a: Actor) => isCourseAdmin(a);

/**
 * One student, one profile, one account, made together. The password is returned
 * once, to hand over on paper; only its hash is stored.
 */
export async function registerStudent(actor: Actor, v: StudentInput, opts: { sectionId?: string | null; password?: string } = {}) {
  if (!canRegister(actor)) throw new ActionError("forbidden");
  const { rows } = await db.execute<{ code: string }>(sql`select 'ABO-' || lpad(nextval('student_code_seq')::text, 5, '0') as code`);
  const { code } = rows[0];
  const username = code.toLowerCase();
  const password = opts.password ?? newPassword();
  // No request headers: better-auth then treats this as a trusted server call. The check above is ours.
  const { user } = await auth.api.createUser({
    body: {
      email: `${username}@users.local`,
      password,
      name: v.name,
      role: "student" as "user",
      data: { username, displayUsername: code, nameAm: v.nameAm, phone: v.phone, mustChangePassword: true },
    },
  });
  try {
    await db.transaction(async (tx) => {
      await tx.insert(schema.studentProfile).values({
        userId: user.id, code, birthDate: v.birthDate, gender: v.gender,
        guardianName: v.guardianName, guardianRelation: v.guardianRelation, guardianPhone: v.guardianPhone,
      });
      await audit({ actorId: actor.id, action: "student.register", entity: "student", entityId: user.id, after: { code, name: v.name } }, tx);
    });
  } catch (e) {
    await db.delete(schema.user).where(eq(schema.user.id, user.id)); // never leave an account without its profile
    throw e;
  }
  if (opts.sectionId) await enrollStudents(actor, opts.sectionId, [user.id]);
  return { id: user.id, code, username, password };
}

/** For accounts made on the Users page: a student account always has its profile, a teacher account its teacher profile. */
export async function ensureProfile(userId: string, role: string) {
  if (role === "student") await db.insert(schema.studentProfile).values({ userId }).onConflictDoNothing();
  if (role === "teacher") await db.insert(schema.teacherProfile).values({ userId }).onConflictDoNothing();
}

export async function updateStudent(actor: Actor, id: string, v: StudentInput) {
  if (!canRegister(actor) || !(await studentAccess(actor, id)).course) throw new ActionError("forbidden");
  const before = await loadProfile(id);
  await db.transaction(async (tx) => {
    const { name, nameAm, phone, ...profile } = v;
    await tx.update(schema.user).set({ name, nameAm, phone }).where(eq(schema.user.id, id));
    await tx.update(schema.studentProfile).set(profile).where(eq(schema.studentProfile.userId, id));
    // Which fields changed, without copying children's phone numbers into the log.
    const changed = (Object.keys(v) as (keyof StudentInput)[]).filter((k) => (before[k] ?? null) !== v[k]);
    await audit({ actorId: actor.id, action: "student.update", entity: "student", entityId: id, after: { changed } }, tx);
  });
}

/** Archiving is a status. The account is closed with it, and every record stays. */
export async function setStudentStatus(actor: Actor, id: string, status: "active" | "inactive" | "transferred_out" | "graduated") {
  if (!canRegister(actor) || !(await studentAccess(actor, id)).course) throw new ActionError("forbidden");
  const before = await loadProfile(id);
  await db.transaction(async (tx) => {
    await tx.update(schema.studentProfile).set({ status }).where(eq(schema.studentProfile.userId, id));
    const closed = status === "inactive" || status === "transferred_out";
    await tx.update(schema.user).set({ banned: closed, banReason: closed ? "Student is not active" : null, banExpires: null }).where(eq(schema.user.id, id));
    if (closed) {
      await tx.delete(schema.session).where(eq(schema.session.userId, id));
      // Someone who has left is not expected anywhere: every open placement ends, and stays as history.
      const today = addisToday();
      for (const [table, entity, end] of [
        [schema.enrollment, "enrollment", "withdrawn"],
        [schema.hymnMembership, "hymn_membership", "left"],
        [schema.abinetPlacement, "abinet_placement", "left"],
        [schema.departmentMembership, "department_membership", "left"],
      ] as const) {
        const t = table as typeof schema.enrollment;
        const open = await tx.select().from(t).where(and(eq(t.studentId, id), eq(t.status, "active")));
        for (const row of open) await closeRow(tx, actor, table, entity, row, end, today, null);
      }
    }
    await audit({ actorId: actor.id, action: "student.status", entity: "student", entityId: id, before: { status: before.status }, after: { status } }, tx);
  });
}

/** Any admin who looks after this student may give them a new password. It is shown once. */
export async function resetStudentPassword(actor: Actor, id: string) {
  const access = await studentAccess(actor, id);
  const [u] = await db.select({ role: schema.user.role }).from(schema.user).where(eq(schema.user.id, id));
  // A student who is also a teacher or an admin keeps that account's password safe from pillar admins.
  const [elevated] = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(
      and(
        eq(schema.user.id, id),
        or(
          exists(db.select({ x: sql`1` }).from(schema.adminAssignment).where(and(eq(schema.adminAssignment.userId, id), eq(schema.adminAssignment.status, "active")))),
          exists(db.select({ x: sql`1` }).from(schema.teacherProfile).where(and(eq(schema.teacherProfile.userId, id), eq(schema.teacherProfile.status, "active")))),
        ),
      ),
    );
  if (u?.role !== "student" || !access.account || (elevated && !actor.grants.main)) throw new ActionError("forbidden");
  const password = newPassword();
  const hash = await (await auth.$context).password.hash(password);
  await db.transaction(async (tx) => {
    const rows = await tx
      .update(schema.account)
      .set({ password: hash })
      .where(and(eq(schema.account.userId, id), eq(schema.account.providerId, "credential")))
      .returning({ id: schema.account.id });
    if (!rows.length) {
      await tx.insert(schema.account).values({ id: crypto.randomUUID(), accountId: id, providerId: "credential", userId: id, password: hash });
    }
    await tx.update(schema.user).set({ mustChangePassword: true }).where(eq(schema.user.id, id));
    await tx.delete(schema.session).where(eq(schema.session.userId, id));
    await audit({ actorId: actor.id, action: "student.reset_password", entity: "student", entityId: id }, tx);
  });
  return password;
}

/* ─────────────────────────────── Who may see what ─────────────────────────────── */

export type StudentAccess = {
  /** Name, code, status: enough to find and place a student. */
  basic: boolean;
  /** Phone and guardian. */
  contact: boolean;
  account: boolean;
  course: boolean;
  hymn: boolean;
  abinet: boolean;
  /** Departments whose membership may be shown */
  departments: Scope;
  /** As one of the student's teachers rather than an admin */
  teaches: Kind[];
};

/** Every profile page and every change to a student goes through this. */
export async function studentAccess(actor: Actor, studentId: string): Promise<StudentAccess> {
  const g = actor.grants;
  const [enr, hymn, abinet, dep] = await Promise.all([
    db
      .select({ levelId: schema.section.levelId, sectionId: schema.enrollment.sectionId, status: schema.enrollment.status })
      .from(schema.enrollment)
      .innerJoin(schema.section, eq(schema.section.id, schema.enrollment.sectionId))
      .where(eq(schema.enrollment.studentId, studentId)),
    db.select({ id: schema.hymnMembership.hymnGroupId, status: schema.hymnMembership.status }).from(schema.hymnMembership).where(eq(schema.hymnMembership.studentId, studentId)),
    db.select({ id: schema.abinetPlacement.abinetLevelId, group: schema.abinetPlacement.abinetGroupId, status: schema.abinetPlacement.status }).from(schema.abinetPlacement).where(eq(schema.abinetPlacement.studentId, studentId)),
    db.select({ id: schema.departmentMembership.departmentId, status: schema.departmentMembership.status }).from(schema.departmentMembership).where(eq(schema.departmentMembership.studentId, studentId)),
  ]);
  const activeEnr = enr.filter((e) => e.status === "active");
  const reach = (scope: Scope, ids: string[]) => scope === "all" || ids.some((id) => inScope(scope, id));
  // A grade admin also reaches students without a class, so that they can be placed.
  const course = reach(g.course, enr.map((e) => e.levelId)) || (hasAny(g.course) && activeEnr.length === 0 && enr.length === 0);
  const teaches: Kind[] = [];
  if (g.teaches) {
    const ids = (rows: { status: string; id?: string | null }[]) => rows.filter((r) => r.status === "active" && r.id).map((r) => r.id!);
    const hit = async (kind: "section" | "hymn" | "abinet" | "abinet_group", list: string[]) => {
      if (!list.length) return;
      const t = { section: schema.section, hymn: schema.hymnGroup, abinet: schema.abinetLevel, abinet_group: schema.abinetGroup }[kind] as typeof schema.section;
      const [row] = await db.select({ id: t.id }).from(t).where(and(inArray(t.id, list), teachingIn(kind, actor.id))).limit(1);
      if (row) teaches.push(kind);
    };
    await hit("section", activeEnr.map((e) => e.sectionId));
    await hit("hymn", ids(hymn));
    await hit("abinet", ids(abinet));
    await hit("abinet_group", ids(abinet.map((a) => ({ status: a.status, id: a.group }))));
  }
  const departments = g.department === "all" ? "all" : g.department;
  const mineInDept = departments === "all" || dep.some((d) => inScope(departments, d.id));
  const inHymn = reach(g.hymn, hymn.map((h) => h.id));
  const inAbinet = reach(g.abinet, abinet.map((h) => h.id));
  const teachesPillar = (p: string) => teaches.some((k) => PILLAR_OF[k] === p);
  return {
    basic: g.main || isPillarAdmin(actor) || teaches.length > 0,
    contact: course || inHymn || inAbinet || (hasAny(g.department) && mineInDept) || teaches.length > 0,
    account: course || inHymn || inAbinet,
    course: course || teachesPillar("course"),
    hymn: inHymn || teachesPillar("hymn"),
    abinet: inAbinet || teachesPillar("abinet"),
    departments: mineInDept ? departments : [],
    teaches,
  };
}

export async function loadProfile(id: string) {
  const u = schema.user;
  const sp = schema.studentProfile;
  const [row] = await db
    .select({
      id: u.id, name: u.name, nameAm: u.nameAm, username: u.username, phone: u.phone, banned: u.banned, role: u.role,
      code: sp.code, birthDate: sp.birthDate, gender: sp.gender, guardianName: sp.guardianName, guardianRelation: sp.guardianRelation,
      guardianPhone: sp.guardianPhone, status: sp.status, joinedOn: sp.joinedOn,
    })
    .from(u)
    .innerJoin(sp, eq(sp.userId, u.id))
    .where(eq(u.id, id));
  if (!row) throw new ActionError("not_found");
  return row;
}

/** Placements of the one profile in all four pillars, current and past, cut down to what this viewer may see. */
export async function placementHistory(studentId: string, see: { course: boolean; hymn: boolean; abinet: boolean; departments: Scope }) {
  const [course, hymn, abinet, departments] = await Promise.all([
    see.course
      ? db
          .select({ e: schema.enrollment, section: schema.section.name, level: schema.level.name, levelAm: schema.level.nameAm, levelId: schema.level.id, year: schema.academicYear.name })
          .from(schema.enrollment)
          .innerJoin(schema.section, eq(schema.section.id, schema.enrollment.sectionId))
          .innerJoin(schema.level, eq(schema.level.id, schema.section.levelId))
          .innerJoin(schema.academicYear, eq(schema.academicYear.id, schema.enrollment.academicYearId))
          .where(eq(schema.enrollment.studentId, studentId))
          .orderBy(desc(schema.enrollment.startDate), desc(schema.enrollment.createdAt))
      : [],
    see.hymn
      ? db
          .select({ m: schema.hymnMembership, name: schema.hymnGroup.name, nameAm: schema.hymnGroup.nameAm })
          .from(schema.hymnMembership)
          .innerJoin(schema.hymnGroup, eq(schema.hymnGroup.id, schema.hymnMembership.hymnGroupId))
          .where(eq(schema.hymnMembership.studentId, studentId))
          .orderBy(desc(schema.hymnMembership.startDate), desc(schema.hymnMembership.createdAt))
      : [],
    see.abinet
      ? db
          .select({ m: schema.abinetPlacement, name: schema.abinetLevel.name, nameAm: schema.abinetLevel.nameAm, group: schema.abinetGroup.name, groupAm: schema.abinetGroup.nameAm })
          .from(schema.abinetPlacement)
          .innerJoin(schema.abinetLevel, eq(schema.abinetLevel.id, schema.abinetPlacement.abinetLevelId))
          .leftJoin(schema.abinetGroup, eq(schema.abinetGroup.id, schema.abinetPlacement.abinetGroupId))
          .where(eq(schema.abinetPlacement.studentId, studentId))
          .orderBy(desc(schema.abinetPlacement.startDate), desc(schema.abinetPlacement.createdAt))
      : [],
    hasAny(see.departments)
      ? db
          .select({ m: schema.departmentMembership, name: schema.serviceDepartment.name, nameAm: schema.serviceDepartment.nameAm })
          .from(schema.departmentMembership)
          .innerJoin(schema.serviceDepartment, eq(schema.serviceDepartment.id, schema.departmentMembership.departmentId))
          .where(and(eq(schema.departmentMembership.studentId, studentId), see.departments === "all" ? undefined : inArray(schema.departmentMembership.departmentId, see.departments)))
          .orderBy(desc(schema.departmentMembership.startDate), desc(schema.departmentMembership.createdAt))
      : [],
  ]);
  return { course, hymn, abinet, departments };
}

/* ─────────────────────────────── Search ─────────────────────────────── */

export type StudentFilter = { q?: string; status?: string; levelId?: string; sectionId?: string; hymnGroupId?: string; abinetLevelId?: string; departmentId?: string; missing?: "course" | "hymn" | "abinet" | "department" };

/** Admins find any student by name or code; teachers only their own. Filters work only inside the searcher's scope. */
export async function searchStudents(actor: Actor, f: StudentFilter, page: number, size = 20) {
  const g = actor.grants;
  const u = schema.user;
  const sp = schema.studentProfile;
  const conds: (SQL | undefined)[] = [];
  const one = sql`1`;
  const active = {
    enrollment: (extra?: SQL) =>
      db
        .select({ one })
        .from(schema.enrollment)
        .innerJoin(schema.section, eq(schema.section.id, schema.enrollment.sectionId))
        .innerJoin(schema.academicYear, eq(schema.academicYear.id, schema.enrollment.academicYearId))
        .where(and(eq(schema.enrollment.studentId, u.id), eq(schema.enrollment.status, "active"), eq(schema.academicYear.isCurrent, true), extra)),
    hymn: (extra?: SQL) => db.select({ one }).from(schema.hymnMembership).where(and(eq(schema.hymnMembership.studentId, u.id), eq(schema.hymnMembership.status, "active"), extra)),
    abinet: (extra?: SQL) => db.select({ one }).from(schema.abinetPlacement).where(and(eq(schema.abinetPlacement.studentId, u.id), eq(schema.abinetPlacement.status, "active"), extra)),
    department: (extra?: SQL) => db.select({ one }).from(schema.departmentMembership).where(and(eq(schema.departmentMembership.studentId, u.id), eq(schema.departmentMembership.status, "active"), extra)),
  };
  if (!isPillarAdmin(actor)) {
    if (!g.teaches) throw new ActionError("forbidden");
    const inUnits = (kind: "section" | "hymn" | "abinet" | "abinet_group") => {
      const t = { section: schema.section, hymn: schema.hymnGroup, abinet: schema.abinetLevel, abinet_group: schema.abinetGroup }[kind] as typeof schema.section;
      return db.select({ id: t.id }).from(t).where(teachingIn(kind, actor.id));
    };
    conds.push(
      or(
        exists(active.enrollment(inArray(schema.enrollment.sectionId, inUnits("section")))),
        exists(active.hymn(inArray(schema.hymnMembership.hymnGroupId, inUnits("hymn")))),
        exists(active.abinet(or(inArray(schema.abinetPlacement.abinetLevelId, inUnits("abinet")), inArray(schema.abinetPlacement.abinetGroupId, inUnits("abinet_group"))))),
      ),
    );
  }
  if (f.q) {
    const like = `%${f.q.replace(/[%_\\]/g, "\\$&")}%`;
    conds.push(or(ilike(u.name, like), ilike(u.nameAm, like), ilike(sp.code, like), ilike(u.username, like)));
  }
  if (f.status) conds.push(eq(sp.status, f.status as "active"));
  // A filter on someone else's pillar would give away its data, so it is ignored.
  const allowed = { course: hasAny(g.course), hymn: hasAny(g.hymn), abinet: hasAny(g.abinet) };
  if (f.levelId && inScope(g.course, f.levelId)) conds.push(exists(active.enrollment(eq(schema.section.levelId, f.levelId))));
  if (f.sectionId && allowed.course) conds.push(exists(active.enrollment(and(eq(schema.enrollment.sectionId, f.sectionId), g.course === "all" ? undefined : inArray(schema.section.levelId, g.course)))));
  if (f.hymnGroupId && inScope(g.hymn, f.hymnGroupId)) conds.push(exists(active.hymn(eq(schema.hymnMembership.hymnGroupId, f.hymnGroupId))));
  if (f.abinetLevelId && inScope(g.abinet, f.abinetLevelId)) conds.push(exists(active.abinet(eq(schema.abinetPlacement.abinetLevelId, f.abinetLevelId))));
  if (f.departmentId && inScope(g.department, f.departmentId)) conds.push(exists(active.department(eq(schema.departmentMembership.departmentId, f.departmentId))));
  if (f.missing === "department" ? g.main : f.missing && allowed[f.missing]) {
    const q = f.missing === "course" ? active.enrollment() : f.missing === "department" ? active.department() : active[f.missing as "hymn"]();
    conds.push(sql`not exists ${q}`);
  }
  const where = and(...conds);
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({ id: u.id, name: u.name, nameAm: u.nameAm, username: u.username, code: sp.code, status: sp.status })
      .from(u)
      .innerJoin(sp, eq(sp.userId, u.id))
      .where(where)
      .orderBy(asc(u.name), asc(u.id))
      .limit(size)
      .offset((page - 1) * size),
    db.select({ total: count() }).from(u).innerJoin(sp, eq(sp.userId, u.id)).where(where),
  ]);
  return { rows, total };
}

/** Active students who could be added to a unit, for the picker. */
export async function candidateStudents(actor: Actor, kind: Kind, unitId: string, yearId: string | null) {
  if (!isPillarAdmin(actor)) throw new ActionError("forbidden");
  const u = schema.user;
  const placed =
    kind === "section"
      ? db.select({ x: sql`1` }).from(schema.enrollment).where(and(eq(schema.enrollment.studentId, u.id), eq(schema.enrollment.status, "active"), eq(schema.enrollment.academicYearId, yearId!)))
      : kind === "hymn"
        ? db.select({ x: sql`1` }).from(schema.hymnMembership).where(and(eq(schema.hymnMembership.studentId, u.id), eq(schema.hymnMembership.status, "active")))
        : kind === "department"
          ? db.select({ x: sql`1` }).from(schema.departmentMembership).where(and(eq(schema.departmentMembership.studentId, u.id), eq(schema.departmentMembership.status, "active"), eq(schema.departmentMembership.departmentId, unitId)))
          : db.select({ x: sql`1` }).from(schema.abinetPlacement).where(and(eq(schema.abinetPlacement.studentId, u.id), eq(schema.abinetPlacement.status, "active")));
  const isPlaced = sql<boolean>`exists ${placed}`;
  const rows = await db
    .select({ id: u.id, name: u.name, nameAm: u.nameAm, username: schema.studentProfile.code, placed: isPlaced })
    .from(u)
    .innerJoin(schema.studentProfile, eq(schema.studentProfile.userId, u.id))
    .where(eq(schema.studentProfile.status, "active"))
    .orderBy(sql`${isPlaced}`, asc(u.name))
    .limit(3000);
  // Already in a class or department: nothing to add. Hymn and Abinet placements can be moved.
  return kind === "section" || kind === "department" ? rows.filter((r) => !r.placed) : rows;
}

/* ─────────────────────────────── Admin roles and teachers ─────────────────────────────── */

export type AssignmentRole = "course" | "hymn" | "abinet" | "department" | "content";
const SCOPE_COLUMN = { course: "levelId", hymn: "hymnGroupId", abinet: "abinetLevelId", department: "departmentId" } as const;

export async function assignAdmin(actor: Actor, v: { userId: string; role: AssignmentRole; scopeId: string | null; startDate: string; endDate: string | null }) {
  if (!actor.grants.main) throw new ActionError("forbidden");
  if (v.role === "department" && !v.scopeId) throw new UserError("departmentNeeded");
  if (v.endDate && v.endDate < v.startDate) throw new UserError("endDateAfterStart");
  const [person] = await db.select({ role: schema.user.role, banned: schema.user.banned }).from(schema.user).where(eq(schema.user.id, v.userId));
  if (!person || person.banned) throw new ActionError("not_found");
  if (person.role === "admin") throw new UserError("alreadyMainAdmin");
  const a = schema.adminAssignment;
  const scope = v.role !== "content" && v.scopeId ? { [SCOPE_COLUMN[v.role]]: v.scopeId } : {};
  await db.transaction(async (tx) => {
    const [row] = await tx.insert(a).values({ userId: v.userId, role: v.role, ...scope, startDate: v.startDate, endDate: v.endDate, createdBy: actor.id }).returning({ id: a.id });
    await audit({ actorId: actor.id, action: "admin_assignment.create", entity: "admin_assignment", entityId: row.id, after: v }, tx);
  });
}

export async function endAdminAssignment(actor: Actor, id: string) {
  if (!actor.grants.main) throw new ActionError("forbidden");
  const a = schema.adminAssignment;
  await db.transaction(async (tx) => {
    const rows = await tx.update(a).set({ status: "ended", endDate: sql`greatest(${todaySql}, ${a.startDate})` }).where(and(eq(a.id, id), ne(a.status, "ended"))).returning();
    if (!rows.length) throw new UserError("alreadyClosed");
    await audit({ actorId: actor.id, action: "admin_assignment.end", entity: "admin_assignment", entityId: id, before: rows[0] }, tx);
  });
}

/** Lets anyone teach (a student, an admin) without a second account, or stops it. */
export async function setTeacherProfile(actor: Actor, userId: string, active: boolean, specialties: string | null) {
  if (!actor.grants.main) throw new ActionError("forbidden");
  const status = active ? ("active" as const) : ("inactive" as const);
  await db.transaction(async (tx) => {
    await tx.insert(schema.teacherProfile).values({ userId, specialties, status }).onConflictDoUpdate({ target: schema.teacherProfile.userId, set: { status, ...(specialties ? { specialties } : {}) } });
    await audit({ actorId: actor.id, action: "teacher_profile.save", entity: "teacher_profile", entityId: userId, after: { status, specialties } }, tx);
  });
}

/** Everyone who can be given classes. */
export async function listTeachers() {
  return db
    .select({ id: schema.user.id, name: schema.user.name, nameAm: schema.user.nameAm })
    .from(schema.user)
    .leftJoin(schema.teacherProfile, eq(schema.teacherProfile.userId, schema.user.id))
    .where(and(sql`coalesce(${schema.user.banned}, false) = false`, or(eq(schema.teacherProfile.status, "active"), and(eq(schema.user.role, "teacher"), sql`${schema.teacherProfile.status} is null`))))
    .orderBy(asc(schema.user.name));
}
