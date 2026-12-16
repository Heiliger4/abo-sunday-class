"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { parseAudience, EVERYONE, giveAward, withdrawAward } from "@/domain/audience";
import { assignAdmin, canRegister, endAdminAssignment, findDuplicates, registerStudent, resetStudentPassword, setStudentStatus, setTeacherProfile, updateStudent, type StudentInput } from "@/domain/people";
import { assignTeacher, endMembership, endTeacherAssignment, placeStudents, saveUnit, setDepartmentRole, setUnitArchived, transferStudent } from "@/domain/placements";
import { confirmPromotion, type Decision } from "@/domain/promotion";
import { addSession, endEntry, generateSessions, openSession, saveAttendance, saveEntry, setSessionCancelled, type Presence } from "@/domain/schedule";
import { KINDS, parseTarget } from "@/domain/targets";
import { lp } from "@/i18n";
import { defineAction, UserError, zs } from "@/lib/actions";
import { audit } from "@/lib/audit";
import { ActionError } from "@/lib/errors";
import { getActionLocale } from "@/lib/i18n-server";
import { isMain, isPillarAdmin, isStaff } from "@/lib/permissions";
import { getSiteSettings } from "@/lib/site";
import { saveUpload, UploadError } from "@/lib/storage";

const target = z.string().max(80).transform(parseTarget);
const personId = z.string().min(1).max(64);
const time = z.string().regex(/^\d{2}:\d{2}$/);
const optTime = z.union([z.literal(""), time]).optional().transform((v) => v || null);

/* ─────────────────────────────── Students ─────────────────────────────── */

const studentShape = {
  name: zs.text(120),
  nameAm: zs.optText(120),
  birthDate: zs.optDate,
  gender: z.enum(["male", "female", ""]).optional().transform((v) => v || null),
  phone: zs.optText(40),
  guardianName: zs.optText(120),
  guardianRelation: zs.optText(60),
  guardianPhone: zs.optText(40),
};

export const registerStudentAction = defineAction(
  {
    roles: canRegister,
    schema: z.object({ ...studentShape, sectionId: z.union([z.literal(""), zs.id]).optional().transform((v) => v || null), different: zs.bool }),
  },
  async ({ sectionId, different, ...v }, { user, t }) => {
    if (!different) {
      const duplicates = await findDuplicates(v);
      if (duplicates.length) return { ok: false, message: t.pillars.students.duplicateTitle, data: { duplicates } };
    }
    const { password, code, id } = await registerStudent(user, v, { sectionId });
    updateTag("stats");
    return { message: t.pillars.students.registered, data: { login: { id, name: v.name, username: code, password } } };
  },
);

export const updateStudentAction = defineAction({ roles: canRegister, schema: z.object({ id: personId, ...studentShape }) }, async ({ id, ...v }, { user }) => {
  await updateStudent(user, id, v);
});

export const setStudentStatusAction = defineAction(
  { roles: canRegister, schema: z.object({ id: personId, status: z.enum(["active", "inactive", "graduated", "transferred_out"]) }) },
  async ({ id, status }, { user }) => {
    await setStudentStatus(user, id, status);
    updateTag("stats");
  },
);

export const resetStudentPasswordAction = defineAction({ roles: isPillarAdmin, schema: z.object({ id: personId }) }, async ({ id }, { user, t }) => {
  const password = await resetStudentPassword(user, id);
  const [u] = await db.select({ name: schema.user.name, username: schema.user.username }).from(schema.user).where(eq(schema.user.id, id));
  return { message: t.users.passwordReset, data: { login: { id, name: u.name, username: u.username, password } } };
});

const importRow = z.object({
  name: zs.text(120),
  nameAm: zs.optText(120),
  birthDate: zs.optDate,
  gender: z.string().optional().transform((v) => (/^(m|male|ወንድ)$/i.test(v ?? "") ? ("male" as const) : /^(f|female|ሴት)$/i.test(v ?? "") ? ("female" as const) : null)),
  phone: zs.optText(40),
  guardianName: zs.optText(120),
  guardianRelation: zs.optText(60),
  guardianPhone: zs.optText(40),
});
const MAX_IMPORT = 200;

/** Reads rows sent as JSON. Bad rows are reported, never silently dropped. */
function readRows(json: string) {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new ActionError("bad json");
  }
  return z.array(z.record(z.string(), z.string())).max(MAX_IMPORT).parse(raw);
}

/** Step 1: nothing is saved, every row is checked. */
export const checkImportAction = defineAction({ roles: canRegister, refresh: false, schema: z.object({ rows: z.string().max(500_000) }) }, async ({ rows }, { t }) => {
  const I = t.pillars.import;
  const seen = new Set<string>();
  const result = [];
  for (const raw of readRows(rows)) {
    const p = importRow.safeParse(raw);
    if (!p.success) {
      result.push({ raw, state: "problem", detail: p.error.issues[0]?.path[0] === "birthDate" ? I.badDate : I.noName });
      continue;
    }
    const key = `${p.data.name.toLowerCase().replace(/\s+/g, " ")}|${p.data.birthDate ?? ""}`;
    if (seen.has(key)) {
      result.push({ raw, state: "duplicate", detail: I.duplicateInList });
      continue;
    }
    seen.add(key);
    const [d] = await findDuplicates(p.data);
    result.push(d ? { raw, state: "duplicate", detail: `${I.duplicate}: ${d.name} (${d.code})` } : { raw, state: "ready", detail: "" });
  }
  return { message: "", data: { result } };
});

/** Step 2: registers exactly the rows the admin left ticked. */
export const runImportAction = defineAction({ roles: canRegister, schema: z.object({ rows: z.string().max(500_000) }) }, async ({ rows }, { user, t }) => {
  const list: StudentInput[] = readRows(rows).map((r) => importRow.parse(r));
  const logins = [];
  for (const v of list) {
    const { password, code } = await registerStudent(user, v);
    logins.push({ name: v.name, code, username: code, password });
  }
  await audit({ actorId: user.id, action: "student.import", entity: "student", after: { count: logins.length } });
  updateTag("stats");
  return { message: t.pillars.import.result.replace("{n}", String(logins.length)), data: { logins } };
});

/* ─────────────────────────────── Placements ─────────────────────────────── */

const STAFF = { roles: isPillarAdmin };

export const placeStudentsAction = defineAction(
  { ...STAFF, schema: z.object({ target, studentIds: z.union([z.array(personId), personId.transform((v) => [v])]), note: zs.optText(500), advanced: zs.bool }) },
  async ({ target, studentIds, note, advanced }, { user, t }) => {
    if (!studentIds.length) throw new UserError(t.common.required);
    const { added, skipped } = await placeStudents(user, target, studentIds, { note, advanced });
    return { message: t.pillars.units.addedSkipped.replace("{a}", String(added)).replace("{s}", String(skipped.length)) };
  },
);

export const transferStudentAction = defineAction({ ...STAFF, schema: z.object({ enrollmentId: zs.id, sectionId: zs.id, note: zs.optText(500) }) }, async (v, { user }) => {
  await transferStudent(user, v.enrollmentId, v.sectionId, v.note);
});

export const endMembershipAction = defineAction({ ...STAFF, schema: z.object({ kind: z.enum(KINDS), id: zs.id, note: zs.optText(500) }) }, async (v, { user }) => {
  await endMembership(user, v.kind, v.id, v.note);
});

export const departmentRoleAction = defineAction({ ...STAFF, schema: z.object({ id: zs.id, role: z.enum(["member", "leader", "other"]) }) }, async (v, { user }) => {
  await setDepartmentRole(user, v.id, v.role);
});

export const assignTeacherAction = defineAction({ ...STAFF, schema: z.object({ target, teacherId: personId, role: z.enum(["lead", "assistant"]) }) }, async (v, { user }) => {
  await assignTeacher(user, v.target, v.teacherId, v.role);
});

export const endTeacherAction = defineAction({ ...STAFF, schema: z.object({ target, id: zs.id }) }, async (v, { user }) => {
  await endTeacherAssignment(user, v.target, v.id);
});

export const saveUnitAction = defineAction(
  {
    ...STAFF,
    schema: z.object({
      kind: z.enum(["hymn", "abinet", "abinet_group", "department"]),
      id: zs.id.optional(),
      name: zs.text(120),
      nameAm: zs.optText(120),
      description: zs.optText(1000),
      descriptionAm: zs.optText(1000),
      category: z.enum(["children", "central", "youth"]).optional(),
      abinetLevelId: zs.id.optional(),
      sortOrder: z.coerce.number().int().min(0).max(999).default(0),
    }),
  },
  async ({ kind, ...v }, { user }) => {
    await saveUnit(user, kind, v);
  },
);

export const archiveUnitAction = defineAction({ ...STAFF, schema: z.object({ target, archived: zs.bool }) }, async (v, { user }) => {
  await setUnitArchived(user, v.target, v.archived);
});

/* ─────────────────────────── Timetable, sessions, attendance ─────────────────────────── */

export const saveEntryAction = defineAction(
  {
    ...STAFF,
    schema: z.object({
      target,
      id: zs.id.optional(),
      dayOfWeek: z.coerce.number().int().min(0).max(6),
      startTime: time,
      endTime: time,
      place: zs.text(120),
      startDate: zs.date,
      endDate: zs.optDate,
      acceptConflicts: zs.bool,
    }),
  },
  async ({ target, id, acceptConflicts, ...e }, { user, t }) => {
    const { blockScheduleConflicts: block } = await getSiteSettings();
    const r = await saveEntry(user, target, e, { id, acceptConflicts, block });
    if (r.id) return;
    const conflicts = r.conflicts.map((c) => ({ why: c.why, name: c.unit.name, nameAm: c.unit.nameAm, time: `${c.startTime}-${c.endTime}`, place: c.place, people: c.people.slice(0, 5), more: Math.max(0, c.people.length - 5) }));
    return { ok: false, message: block ? t.pillars.units.conflictBlocked : t.pillars.units.conflictTitle, data: { conflicts, block } };
  },
);

export const endEntryAction = defineAction({ ...STAFF, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  await endEntry(user, id);
});

export const generateSessionsAction = defineAction({ ...STAFF, schema: z.object({ id: zs.id }) }, async ({ id }, { user, t }) => {
  return { message: t.pillars.units.generated.replace("{n}", String(await generateSessions(user, id, 12))) };
});

const toSession = async (id: string) => redirect(lp(await getActionLocale(), `/portal/attendance/${id}`));

export const openSessionAction = defineAction({ roles: isStaff, schema: z.object({ entryId: zs.id, date: zs.date }) }, async (v, { user }) => {
  await toSession(await openSession(user, v.entryId, v.date));
});

export const addSessionAction = defineAction(
  { roles: isStaff, schema: z.object({ target, date: zs.date, startTime: optTime, endTime: optTime, place: zs.optText(120), note: zs.optText(300) }) },
  async ({ target, ...v }, { user }) => {
    await toSession(await addSession(user, target, v));
  },
);

export const cancelSessionAction = defineAction({ roles: isStaff, schema: z.object({ id: zs.id, cancelled: zs.bool, note: zs.optText(300) }) }, async (v, { user }) => {
  await setSessionCancelled(user, v.id, v.cancelled, v.note);
});

/** Inputs are named s:<studentId> (status) and n:<studentId> (note). */
export const saveAttendanceAction = defineAction({ roles: isStaff, schema: z.object({ sessionId: zs.id }).catchall(z.unknown()) }, async (input, { user, t }) => {
  const rows = Object.entries(input).flatMap(([k, v]) => {
    if (!k.startsWith("s:") || !["present", "absent", "late", "excused"].includes(String(v))) return [];
    const studentId = k.slice(2);
    return [{ studentId, status: v as Presence, note: String(input[`n:${studentId}`] ?? "").trim().slice(0, 300) || null }];
  });
  const n = await saveAttendance(user, input.sessionId, rows);
  return { message: `${t.common.saved} (${n})` };
});

/* ─────────────────────────────── Roles ─────────────────────────────── */

export const assignAdminAction = defineAction(
  { roles: isMain, schema: z.object({ userId: personId, role: z.enum(["course", "hymn", "abinet", "department", "content"]), scopeId: z.union([z.literal(""), zs.id]).optional().transform((v) => v || null), startDate: zs.date, endDate: zs.optDate }) },
  async (v, { user }) => {
    await assignAdmin(user, v);
  },
);

export const endAdminAction = defineAction({ roles: isMain, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  await endAdminAssignment(user, id);
});

export const teacherProfileAction = defineAction({ roles: isMain, schema: z.object({ userId: personId, active: zs.bool, specialties: zs.optText(500) }) }, async (v, { user }) => {
  await setTeacherProfile(user, v.userId, v.active, v.specialties);
});

/* ─────────────────────────────── Promotion ─────────────────────────────── */

/** Inputs are named d:<enrollmentId> (promote, retain or empty = later) and n:<enrollmentId> (reason). */
export const confirmPromotionAction = defineAction(
  { ...STAFF, schema: z.object({ sectionId: zs.id, promoteTo: z.string().optional(), retainTo: z.string().optional(), reviewed: zs.bool }).catchall(z.unknown()) },
  async (input, { user, t }) => {
    if (!input.reviewed) throw new UserError("confirmFirst");
    const decisions: Decision[] = Object.entries(input).flatMap(([k, v]) =>
      k.startsWith("d:") && (v === "promote" || v === "retain") ? [{ enrollmentId: k.slice(2), decision: v as "promote" | "retain", note: String(input[`n:${k.slice(2)}`] ?? "").trim().slice(0, 500) || null }] : [],
    );
    const s = await getSiteSettings();
    const r = await confirmPromotion(user, input.sectionId, decisions, { promoteTo: input.promoteTo || null, retainTo: input.retainTo || null }, { minResult: s.promotionMinResult, minAttendance: s.promotionMinAttendance });
    return { message: t.pillars.promotion.done.replace("{p}", String(r.promoted)).replace("{r}", String(r.retained)).replace("{g}", String(r.graduated)) };
  },
);

/* ─────────────────────────── Awards and shared materials ─────────────────────────── */

export const giveAwardAction = defineAction(
  {
    ...STAFF,
    schema: z.object({
      studentId: personId,
      category: z.enum(["result", "attendance", "hymn", "abinet", "service", "other"]),
      title: zs.text(160),
      titleAm: zs.optText(160),
      reason: zs.text(1000),
      reasonAm: zs.optText(1000),
      awardedOn: zs.date,
      departmentId: z.union([z.literal(""), zs.id]).optional().transform((v) => v || null),
    }),
  },
  async (v, { user }) => {
    await giveAward(user, v);
  },
);

export const withdrawAwardAction = defineAction({ ...STAFF, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  await withdrawAward(user, id);
});

export const shareMaterialAction = defineAction(
  { roles: isStaff, schema: z.object({ title: zs.text(200), titleAm: zs.optText(200), description: zs.optText(2000), descriptionAm: zs.optText(2000), url: zs.url, file: zs.file, target: z.string().min(1).max(80) }) },
  async ({ file, target, ...v }, { user }) => {
    if (!file && !v.url) throw new UserError("chooseOne");
    if (target === "students" && !user.grants.main) throw new ActionError("forbidden");
    const audience = target === "students" ? EVERYONE : await parseAudience(user, target);
    let up = null;
    if (file) {
      try {
        up = await saveUpload(file, "materials");
      } catch (e) {
        if (e instanceof UploadError) throw new UserError(e.message === "too_large" ? "fileTooLarge" : "fileType");
        throw e;
      }
    }
    const [row] = await db
      .insert(schema.sharedMaterial)
      .values({ ...v, url: up ? null : v.url, filePath: up?.key ?? null, fileName: up?.fileName ?? null, ...audience, createdBy: user.id })
      .returning({ id: schema.sharedMaterial.id });
    await audit({ actorId: user.id, action: "shared_material.create", entity: "shared_material", entityId: row.id, after: { title: v.title, target } });
  },
);

export const archiveMaterialAction = defineAction({ roles: isStaff, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  const m = schema.sharedMaterial;
  const [row] = await db.select().from(m).where(eq(m.id, id));
  if (!row || !(user.grants.main || row.createdBy === user.id)) throw new ActionError("forbidden");
  await db.update(m).set({ status: "archived" }).where(eq(m.id, id));
  await audit({ actorId: user.id, action: "shared_material.archive", entity: "shared_material", entityId: id });
});
