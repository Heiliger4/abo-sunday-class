import "server-only";
import { and, asc, desc, eq, gte, inArray, isNull, lte, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { pick, termLabel, type Dictionary, type Locale } from "@/i18n";
import { getCurrentYear } from "@/lib/access";
import { ActionError } from "@/lib/errors";
import { hasAny, inScope, isCourseAdmin, isMain, isPillarAdmin, isStaff, type Actor } from "@/lib/permissions";
import { awardScope } from "./audience";
import { finalResults } from "./results";
import { countColumns, courseAttendance, rateOf } from "./schedule";
import { COLUMN_OF, fromColumns, managedUnits, targetKey, unitMembers, unitsByKey, workUnits, type Unit } from "./targets";
import { contentInventory, missingFor, type ShowcaseKind } from "./showcase";

/** A report is a plain table, so the page and the CSV export always show the same thing. */
export type Cell = string | number | null;
export type Report = { columns: string[]; rows: { cells: Cell[]; href?: string; flag?: boolean }[]; note?: string };
export type ReportParams = { from?: string; to?: string; unit?: string };

export const REPORTS = ["sections", "missing", "attendance", "followup", "results", "departments", "cross", "awards", "content"] as const;
export type ReportId = (typeof REPORTS)[number];

const ALLOWED: Record<ReportId, (a: Actor) => boolean> = {
  sections: isCourseAdmin,
  missing: isPillarAdmin,
  attendance: isStaff,
  followup: isStaff,
  results: isCourseAdmin,
  departments: (a) => hasAny(a.grants.department),
  cross: isMain,
  awards: isPillarAdmin,
  content: isMain,
};
export const reportsFor = (a: Actor) => REPORTS.filter((r) => ALLOWED[r](a));

export async function runReport(actor: Actor, id: ReportId, ctx: { t: Dictionary; locale: Locale; params: ReportParams; minResult: number; minAttendance: number }): Promise<Report> {
  if (!ALLOWED[id]?.(actor)) throw new ActionError("forbidden");
  const { t, locale, params } = ctx;
  const c = t.pillars;
  const R = c.reports;
  const nameOf = (x: { name: string; nameAm: string | null }) => pick(locale, x.name, x.nameAm);
  const year = await getCurrentYear();
  const from = params.from ?? year?.startDate ?? "1970-01-01";
  const to = params.to ?? year?.endDate ?? "2999-12-31";
  const none: Report = { columns: [], rows: [] };

  switch (id) {
    case "sections": {
      const rows = await db
        .select({ level: schema.level.name, levelAm: schema.level.nameAm, name: schema.section.name, capacity: schema.section.capacity, levelId: schema.level.id, id: schema.section.id, n: sql<number>`(select count(*) from ${schema.enrollment} e where e.section_id = ${schema.section.id} and e.status = 'active')`.mapWith(Number) })
        .from(schema.section)
        .innerJoin(schema.level, eq(schema.level.id, schema.section.levelId))
        .where(and(eq(schema.section.academicYearId, year?.id ?? "00000000-0000-0000-0000-000000000000"), isNull(schema.section.archivedAt)))
        .orderBy(asc(schema.level.sortOrder), asc(schema.section.name));
      return {
        columns: [t.academic.level, t.academic.section, R.students, t.academic.capacity, R.free],
        rows: rows.filter((r) => inScope(actor.grants.course, r.levelId)).map((r) => ({ href: `/units/section/${r.id}`, flag: !!r.capacity && r.n >= r.capacity, cells: [pick(locale, r.level, r.levelAm), r.name, r.n, r.capacity, r.capacity ? r.capacity - r.n : null] })),
      };
    }
    case "missing": {
      // Each admin sees the gaps of their own pillar only. Departments never learn who is in other departments.
      const g = actor.grants;
      const want = { course: g.course === "all", hymn: g.hymn === "all", abinet: g.abinet === "all", department: g.department === "all" };
      const rows = await placementRows(year?.id ?? null);
      const cols = (["course", "hymn", "abinet", "department"] as const).filter((p) => want[p]);
      if (!cols.length) return { ...none, note: R.wholePillarOnly };
      return {
        columns: [c.code, t.common.name, ...cols.map((p) => c.pillar[p])],
        rows: rows
          .filter((r) => cols.some((p) => !r[p]))
          .map((r) => ({ href: `/students/${r.id}`, cells: [r.code, nameOf(r), ...cols.map((p) => (r[p] ? "✓" : R.missing))] })),
      };
    }
    case "attendance": {
      const units = await workUnits(actor);
      const stats = await unitAttendance(units, from, to);
      return {
        note: c.rateFormula,
        columns: [c.area, t.common.name, t.teacher.present, t.teacher.lateStatus, t.teacher.excused, t.teacher.absent, `${c.rate} %`],
        rows: units.flatMap((u) => {
          const n = stats.get(targetKey(u));
          return n ? [{ href: `/units/${u.kind}/${u.id}`, flag: rateOf(n)! < ctx.minAttendance, cells: [c.pillar[u.pillar], nameOf(u), n.present, n.late, n.excused, n.absent, rateOf(n)] }] : [];
        }),
      };
    }
    case "followup": {
      const units = await workUnits(actor);
      const rows = await studentAttendance(units, from, to);
      const by = await unitsByKey(rows.map((r) => r.target));
      return {
        note: c.rateFormula,
        columns: [t.common.name, c.code, c.area, c.unit, t.teacher.absent, R.sessions, `${c.rate} %`],
        rows: rows
          .filter((r) => r.total >= 3 && rateOf(r)! < ctx.minAttendance)
          .sort((a, b) => rateOf(a)! - rateOf(b)!)
          .slice(0, 200)
          .map((r) => {
            const u = by.get(targetKey(r.target));
            return { href: `/students/${r.id}`, flag: true, cells: [nameOf(r), r.code, u ? c.pillar[u.pillar] : "", u ? nameOf(u) : "", r.absent, r.total, rateOf(r)] };
          }),
      };
    }
    case "results": {
      if (!year) return none;
      const sections = await managedUnits(actor, ["section"]);
      const finals = await finalResults(year.id);
      const chosen = sections.find((s) => s.id === params.unit);
      if (chosen) {
        const members = await unitMembers(chosen);
        return {
          note: R.finalFormula,
          columns: ["#", t.common.name, c.code, R.finalOf100, R.bySubject],
          rows: members
            .map((m) => ({ m, f: finals.get(m.id) }))
            .sort((a, b) => (b.f?.total ?? -1) - (a.f?.total ?? -1))
            .map(({ m, f }, i) => ({ href: `/students/${m.id}`, flag: !!f && f.total < ctx.minResult, cells: [f ? i + 1 : null, nameOf(m), m.code, f?.total ?? null, f ? f.parts.map((p) => `${pick(locale, p.subject, p.subjectAm)} (${termLabel(locale, p.term)}): ${p.percent}`).join("; ") : R.notPublished] })),
        };
      }
      const rows = await Promise.all(
        sections.map(async (s) => {
          const list = (await unitMembers(s)).flatMap((m) => finals.get(m.id)?.total ?? []);
          const sum = list.reduce((a, b) => a + b, 0);
          return {
            href: `/reports?view=results&unit=${s.id}`,
            cells: [nameOf(s), list.length, list.length ? Math.round((sum / list.length) * 10) / 10 : null, list.length ? Math.max(...list) : null, list.length ? Math.min(...list) : null, list.filter((x) => x < ctx.minResult).length],
          };
        }),
      );
      return { note: R.finalFormula, columns: [t.academic.section, R.withResult, R.average, R.highest, R.lowest, R.belowThreshold.replace("{n}", String(ctx.minResult))], rows };
    }
    case "departments": {
      const units = await managedUnits(actor, ["department"]);
      const lists = await Promise.all(units.map((u) => unitMembers(u)));
      // The main admin also sees who serves in more than one department.
      const times = new Map<string, number>();
      for (const m of lists.flat()) times.set(m.id, (times.get(m.id) ?? 0) + 1);
      const all = actor.grants.main;
      return {
        columns: [c.pillar.department, R.members, t.common.name, c.code, c.roleInDept, c.since, ...(all ? [R.alsoIn] : [])],
        rows: units.flatMap((u, i) =>
          lists[i].map((m) => ({ href: `/students/${m.id}`, flag: all && times.get(m.id)! > 1, cells: [nameOf(u), lists[i].length, nameOf(m), m.code, c.deptRole[m.role as "member"], m.startDate, ...(all ? [times.get(m.id)! - 1] : [])] })),
        ),
      };
    }
    case "cross": {
      const [rows, finals, att] = await Promise.all([placementRows(year?.id ?? null), year ? finalResults(year.id) : new Map<string, { total: number }>(), year ? courseAttendance(year.id) : new Map<string, { rate: number | null }>()]);
      return {
        note: `${c.rateFormula} ${R.finalFormula}`,
        columns: [c.code, t.common.name, c.pillar.course, c.pillar.hymn, c.pillar.abinet, c.pillar.department, `${c.rate} %`, R.finalOf100],
        rows: rows.map((r) => ({
          href: `/students/${r.id}`,
          flag: !r.course || !r.hymn || !r.abinet || !r.department,
          cells: [r.code, nameOf(r), pick(locale, r.course, r.courseAm), pick(locale, r.hymn, r.hymnAm), pick(locale, r.abinet, r.abinetAm), pick(locale, r.department, r.departmentAm), att.get(r.id)?.rate ?? null, finals.get(r.id)?.total ?? null],
        })),
      };
    }
    case "awards": {
      const rows = await db
        .select({ w: schema.award, name: schema.user.name, nameAm: schema.user.nameAm, code: schema.studentProfile.code })
        .from(schema.award)
        .innerJoin(schema.user, eq(schema.user.id, schema.award.studentId))
        .innerJoin(schema.studentProfile, eq(schema.studentProfile.userId, schema.award.studentId))
        .where(awardScope(actor))
        .orderBy(desc(schema.award.awardedOn));
      return {
        columns: [t.common.date, t.common.name, c.code, c.award.category, t.common.title, c.award.reason, t.common.status],
        rows: rows.map(({ w, ...s }) => ({ href: `/students/${w.studentId}`, cells: [w.awardedOn, nameOf(s), s.code, c.award.categories[w.category], pick(locale, w.title, w.titleAm), pick(locale, w.reason, w.reasonAm), w.status === "active" ? t.common.active : c.award.withdrawn] })),
      };
    }
    case "content": {
      const S = c.showcase;
      const inv = await contentInventory(actor);
      const line = (kind: ShowcaseKind, v: { id: string; status: "draft" | "published" | "archived"; featured: boolean; isSample: boolean }, title: string, photos = 0) => {
        const m = missingFor(kind, v, photos).missing;
        return { href: kind === "photo" ? undefined : `/content/${kind}/${v.id}`, flag: m.length > 0, cells: [S.kinds[kind], title, S.status[v.status], v.featured ? "★" : "", v.isSample ? S.sample : "", m.map((x) => S.missing[x]).join(", ")] as Cell[] };
      };
      return {
        columns: [R.type, t.common.title, t.common.status, S.featured, S.sample, R.missing],
        rows: [
          ...inv.servants.map((s) => line("servant", s, pick(locale, s.name, s.nameAm))),
          ...inv.events.map((e) => line("event", e, pick(locale, e.titleEn ?? e.titleAm, e.titleAm))),
          ...inv.albums.map((a) => line("album", a, pick(locale, a.titleEn ?? a.titleAm, a.titleAm), inv.photos.filter((p) => p.albumId === a.id).length)),
          ...inv.photos.map((p) => line("photo", p, pick(locale, p.captionEn ?? p.captionAm, p.captionAm) || "-")),
        ],
      };
    }
  }
}

/** One row per active student with their current place in each pillar (names, or null). */
export async function placementRows(yearId: string | null) {
  const { rows } = await db.execute<{ id: string; name: string; nameAm: string | null; code: string } & Record<"course" | "courseAm" | "hymn" | "hymnAm" | "abinet" | "abinetAm" | "department" | "departmentAm", string | null>>(sql`
    select u.id, u.name, u.name_am as "nameAm", p.code,
      split_part(l.name, ' (', 1) || ' · ' || s.name as course,
      split_part(coalesce(l.name_am, l.name), ' (', 1) || ' · ' || s.name as "courseAm",
      hg.name as hymn, coalesce(hg.name_am, hg.name) as "hymnAm",
      al.name as abinet, coalesce(al.name_am, al.name) as "abinetAm",
      d.names as department, d.names_am as "departmentAm"
    from student_profile p
    join "user" u on u.id = p.user_id
    left join enrollment e on e.student_id = u.id and e.status = 'active' and e.academic_year_id = ${yearId}::uuid
    left join section s on s.id = e.section_id
    left join level l on l.id = s.level_id
    left join hymn_membership hm on hm.student_id = u.id and hm.status = 'active'
    left join hymn_group hg on hg.id = hm.hymn_group_id
    left join abinet_placement ap on ap.student_id = u.id and ap.status = 'active'
    left join abinet_level al on al.id = ap.abinet_level_id
    left join lateral (
      select string_agg(sd.name, ', ' order by sd.sort_order) as names, string_agg(coalesce(sd.name_am, sd.name), ', ' order by sd.sort_order) as names_am
      from department_membership dm join service_department sd on sd.id = dm.department_id
      where dm.student_id = u.id and dm.status = 'active'
    ) d on true
    where p.status = 'active'
    order by u.name, u.id`);
  return rows;
}

const a = schema.activitySession;
const targetCols = { sectionId: a.sectionId, hymnGroupId: a.hymnGroupId, abinetLevelId: a.abinetLevelId, abinetGroupId: a.abinetGroupId, departmentId: a.departmentId };
const inUnits = (units: Unit[]) => {
  const parts = units.length ? Object.entries(COLUMN_OF).flatMap(([kind, col]) => {
    const ids = units.filter((u) => u.kind === kind).map((u) => u.id);
    return ids.length ? [inArray(a[col], ids)] : [];
  }) : [];
  return parts.length ? sql`(${sql.join(parts, sql` or `)})` : sql`false`;
};

export async function unitAttendance(units: Unit[], from: string, to: string) {
  const rows = await db
    .select({ ...targetCols, ...countColumns })
    .from(schema.attendance)
    .innerJoin(a, eq(a.id, schema.attendance.sessionId))
    .where(and(gte(schema.attendance.date, from), lte(schema.attendance.date, to), inUnits(units)))
    .groupBy(...Object.values(targetCols));
  return new Map(rows.map((r) => [targetKey(fromColumns(r)), r]));
}

async function studentAttendance(units: Unit[], from: string, to: string) {
  const rows = await db
    .select({ id: schema.user.id, name: schema.user.name, nameAm: schema.user.nameAm, code: schema.studentProfile.code, ...targetCols, ...countColumns })
    .from(schema.attendance)
    .innerJoin(a, eq(a.id, schema.attendance.sessionId))
    .innerJoin(schema.user, eq(schema.user.id, schema.attendance.studentId))
    .innerJoin(schema.studentProfile, eq(schema.studentProfile.userId, schema.user.id))
    .where(and(gte(schema.attendance.date, from), lte(schema.attendance.date, to), inUnits(units)))
    .groupBy(schema.user.id, schema.studentProfile.code, ...Object.values(targetCols));
  return rows.map((r) => ({ ...r, target: fromColumns(r) }));
}

/** CSV that Excel opens correctly in Amharic, with formulas in cells switched off. */
export function toCsv(r: Report) {
  const cell = (v: Cell) => {
    let s = v === null ? "" : String(v);
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [r.columns, ...r.rows.map((x) => x.cells)].map((line) => line.map(cell).join(",")).join("\r\n") + "\r\n";
}
