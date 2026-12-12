import "server-only";
import { and, count, desc, eq, gte, inArray, sql } from "drizzle-orm";
import type { Datum, Slice } from "@/components/portal/charts";
import { db, schema } from "@/db";
import { formatDate, type Dictionary, type Locale } from "@/i18n";

/** Share of students present (or late) on each of the last class days. `sections`: null = the whole school. */
export async function attendanceTrend(locale: Locale, since: string, sections: string[] | null = null, days = 14): Promise<Datum[]> {
  if (sections && !sections.length) return [];
  const rows = await db
    .select({
      date: schema.attendance.date,
      total: count(),
      here: sql<number>`count(*) filter (where ${schema.attendance.status} in ('present','late'))`.mapWith(Number),
    })
    .from(schema.attendance)
    .where(and(gte(schema.attendance.date, since), sections ? inArray(schema.attendance.sectionId, sections) : undefined))
    .groupBy(schema.attendance.date)
    .orderBy(desc(schema.attendance.date))
    .limit(days);
  return rows
    .reverse()
    .map((r) => ({ label: formatDate(locale, r.date, { day: "numeric", month: "short" }), value: Math.round((r.here / r.total) * 100), detail: `${r.here} / ${r.total}` }));
}

/** Present, late, excused, absent: always in this order and these colours. */
export function attendanceSlices(t: Dictionary, n: Partial<Record<"present" | "late" | "excused" | "absent", number>>): Slice[] {
  const a = t.teacher;
  return [
    { label: a.present, value: n.present ?? 0, color: 4 },
    { label: a.lateStatus, value: n.late ?? 0, color: 2 },
    { label: a.excused, value: n.excused ?? 0, color: 3 },
    { label: a.absent, value: n.absent ?? 0, color: 1 },
  ];
}

/** How many published results fall in each ten-point band, from the lowest one used up to 100. */
export function scoreBins(percents: number[]): Datum[] {
  const bins = Array.from({ length: 10 }, (_, i) => ({ label: i === 9 ? "90-100" : `${i * 10}-${i * 10 + 9}`, value: 0 }));
  for (const p of percents) bins[Math.min(9, Math.max(0, Math.floor(p / 10)))].value++;
  const first = bins.findIndex((b) => b.value > 0);
  return first < 0 ? [] : bins.slice(Math.min(first, 5));
}

/** Every current published result for these courses (null = the current year's courses). */
export async function publishedPercents(courseIds: string[] | null, yearId?: string) {
  if (courseIds && !courseIds.length) return [];
  const rows = await db
    .select({ rows: schema.gradePublication.rows })
    .from(schema.gradePublication)
    .innerJoin(schema.course, eq(schema.course.id, schema.gradePublication.courseId))
    .innerJoin(schema.section, eq(schema.section.id, schema.course.sectionId))
    .where(
      and(
        eq(schema.gradePublication.isCurrent, true),
        courseIds ? inArray(schema.gradePublication.courseId, courseIds) : undefined,
        yearId ? eq(schema.section.academicYearId, yearId) : undefined,
      ),
    );
  return rows.flatMap((r) => r.rows.map((x) => x.percent));
}

/** "Youth (Ages 14-18)" → "Youth", for axis labels. */
export const shortLevel = (name: string) => name.split(" (")[0];
