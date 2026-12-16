import { and, count, eq, gte, inArray, sql } from "drizzle-orm";
import { BarList } from "@/components/portal/bar-list";
import { ColumnChart, PieChart, TrendChart, type Slice } from "@/components/portal/charts";
import { PageHeader, Panel } from "@/components/portal/ui";
import { db, schema } from "@/db";
import { pick } from "@/i18n";
import { coursesForTeacher, getCurrentYear } from "@/lib/access";
import { attendanceTrend, scoreBins, shortLevel } from "@/lib/chart-data";
import { portalPage } from "@/lib/page";
import { isCourseAdmin } from "@/lib/permissions";

export default async function ReportsPage() {
  const { t, locale, user } = await portalPage(isCourseAdmin);
  const year = await getCurrentYear();
  const courses = await coursesForTeacher(user);
  const courseIds = courses.map((c) => c.id);
  const sectionIds = [...new Set(courses.map((c) => c.sectionId))];
  const since = year?.startDate ?? "1970-01-01";

  const [byLevel, attendance, pubs, assignments, submissions, enrolled, load, trend] = await Promise.all([
    year
      ? db
          .select({ name: schema.level.name, nameAm: schema.level.nameAm, n: count(schema.enrollment.id) })
          .from(schema.level)
          .leftJoin(schema.section, and(eq(schema.section.levelId, schema.level.id), eq(schema.section.academicYearId, year.id)))
          .leftJoin(schema.enrollment, and(eq(schema.enrollment.sectionId, schema.section.id), eq(schema.enrollment.status, "active")))
          .groupBy(schema.level.id, schema.level.name, schema.level.nameAm, schema.level.sortOrder)
          .orderBy(schema.level.sortOrder)
      : [],
    sectionIds.length
      ? db
          .select({
            sectionId: schema.attendance.sectionId,
            total: count(),
            present: sql<number>`count(*) filter (where ${schema.attendance.status} in ('present','late'))`.mapWith(Number),
          })
          .from(schema.attendance)
          .where(and(inArray(schema.attendance.sectionId, sectionIds), gte(schema.attendance.date, since)))
          .groupBy(schema.attendance.sectionId)
      : [],
    courseIds.length
      ? db
          .select({ courseId: schema.gradePublication.courseId, rows: schema.gradePublication.rows })
          .from(schema.gradePublication)
          .where(and(inArray(schema.gradePublication.courseId, courseIds), eq(schema.gradePublication.isCurrent, true)))
      : [],
    courseIds.length
      ? db
          .select({ id: schema.assignment.id, courseId: schema.assignment.courseId })
          .from(schema.assignment)
          .where(and(inArray(schema.assignment.courseId, courseIds), eq(schema.assignment.published, true)))
      : [],
    courseIds.length
      ? db
          .select({ courseId: schema.assignment.courseId, n: count() })
          .from(schema.submission)
          .innerJoin(schema.assignment, eq(schema.assignment.id, schema.submission.assignmentId))
          .where(inArray(schema.assignment.courseId, courseIds))
          .groupBy(schema.assignment.courseId)
      : [],
    sectionIds.length
      ? db
          .select({ sectionId: schema.enrollment.sectionId, n: count() })
          .from(schema.enrollment)
          .where(and(inArray(schema.enrollment.sectionId, sectionIds), eq(schema.enrollment.status, "active")))
          .groupBy(schema.enrollment.sectionId)
      : [],
    db
      .select({ name: schema.user.name, n: count(schema.course.id) })
      .from(schema.user)
      .leftJoin(schema.course, eq(schema.course.teacherId, schema.user.id))
      .where(eq(schema.user.role, "teacher"))
      .groupBy(schema.user.id, schema.user.name),
    attendanceTrend(locale, since, sectionIds, 30),
  ]);

  const sectionLabel = new Map(courses.map((c) => [c.sectionId, `${shortLevel(pick(locale, c.levelName, c.levelNameAm))} ${c.sectionName}`]));
  const courseLabel = (id: string) => {
    const c = courses.find((x) => x.id === id);
    // The level without its age range: "Youth", not "Youth (Ages 14-18)".
    return c ? `${pick(locale, c.subjectName, c.subjectNameAm)} · ${shortLevel(pick(locale, c.levelName, c.levelNameAm))} ${c.sectionName}` : id;
  };
  const enrolledBy = new Map(enrolled.map((e) => [e.sectionId, e.n]));
  const subsBy = new Map(submissions.map((s) => [s.courseId, s.n]));

  const perf = new Map<string, number[]>();
  for (const p of pubs) for (const r of p.rows) perf.set(p.courseId, [...(perf.get(p.courseId) ?? []), r.percent]);

  const completion = courses
    .map((c) => {
      const a = assignments.filter((x) => x.courseId === c.id).length;
      const expected = a * (enrolledBy.get(c.sectionId) ?? 0);
      return { label: courseLabel(c.id), value: expected ? Math.round(((subsBy.get(c.id) ?? 0) / expected) * 100) : 0, expected };
    })
    .filter((r) => r.expected > 0)
    .sort((a, b) => b.value - a.value);

  // Four colours can be told apart; any further levels share the last slice.
  const slices: Slice[] = [];
  byLevel.forEach((l, i) => {
    const label = shortLevel(pick(locale, l.name, l.nameAm));
    if (i < 4) slices.push({ label, value: l.n, color: (i + 1) as Slice["color"] });
    else slices[3] = { ...slices[3], label: `${slices[3].label}, ${label}`, value: slices[3].value + l.n };
  });

  return (
    <>
      <PageHeader title={t.reports.title} subtitle={year ? `${t.academic.year}: ${year.name}` : undefined} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title={t.reports.attendanceTrend} hint={t.reports.attendanceTrendHint} className="lg:col-span-2">
          <TrendChart title={t.reports.attendanceTrend} data={trend} empty={t.portal.empty.attendance} />
        </Panel>
        <Panel title={t.reports.enrollmentByLevel}>
          <PieChart title={t.reports.enrollmentByLevel} data={slices} totalLabel={t.reports.students} empty={t.common.noResults} />
        </Panel>
        <Panel title={t.reports.attendanceByClass}>
          <ColumnChart
            title={t.reports.attendanceByClass}
            empty={t.portal.empty.attendance}
            max={100}
            unit="%"
            data={[...sectionLabel].flatMap(([id, label]) => {
              const a = attendance.find((x) => x.sectionId === id);
              return a ? [{ label, value: Math.round((a.present / a.total) * 100), detail: `${a.present} / ${a.total}` }] : [];
            })}
          />
        </Panel>
        <Panel title={t.reports.scoreSpread} hint={t.reports.scoreSpreadHint} className="lg:col-span-2">
          <ColumnChart histogram title={t.reports.scoreSpread} data={scoreBins([...perf.values()].flat())} empty={t.portal.empty.grades} />
        </Panel>
        <Panel title={t.reports.performanceByCourse}>
          <BarList
            empty={t.portal.empty.grades}
            max={100}
            unit="%"
            rows={[...perf.entries()]
              .map(([id, list]) => ({
                label: courseLabel(id),
                value: Math.round(list.reduce((a, b) => a + b, 0) / list.length),
                detail: `n = ${list.length}`,
              }))
              .sort((a, b) => b.value - a.value)}
          />
        </Panel>
        <Panel title={t.reports.completion}>
          <BarList empty={t.portal.empty.assignments} max={100} unit="%" rows={completion} />
        </Panel>
        <Panel title={t.reports.teacherLoad} className="lg:col-span-2">
          <BarList
            empty={t.common.noResults}
            rows={load.sort((a, b) => b.n - a.n).map((l) => ({ label: l.name, value: l.n, detail: `${l.n} ${t.reports.coursesTaught}` }))}
          />
        </Panel>
      </div>
    </>
  );
}
