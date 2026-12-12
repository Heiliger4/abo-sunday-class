import Link from "next/link";
import { and, asc, count, gte, inArray, isNull } from "drizzle-orm";
import { eq } from "drizzle-orm";
import { ClipboardCheck, Clock, Library, Users } from "lucide-react";
import { ColumnChart, TrendChart } from "@/components/portal/charts";
import { CourseCard } from "@/components/portal/course-card";
import { EmptyState, PageHeader, Panel, Pill, StatCard } from "@/components/portal/ui";
import { db, schema } from "@/db";
import { formatDateTime, pick } from "@/i18n";
import { coursesForTeacher } from "@/lib/access";
import { attendanceTrend, publishedPercents, scoreBins } from "@/lib/chart-data";
import { portalPage } from "@/lib/page";
import { displayName } from "@/lib/session";

export default async function TeacherDashboard() {
  const { t, locale, user, p } = await portalPage(["teacher", "admin"]);
  const courses = user.role === "teacher" ? await coursesForTeacher(user) : [];
  const ids = courses.map((c) => c.id);
  const sectionIds = [...new Set(courses.map((c) => c.sectionId))];
  const [students, pending, upcoming, trend, percents] = await Promise.all([
    sectionIds.length
      ? db.select({ n: count() }).from(schema.enrollment).where(inArray(schema.enrollment.sectionId, sectionIds))
      : [{ n: 0 }],
    ids.length
      ? db
          .select({ a: schema.assignment, n: count(schema.submission.id) })
          .from(schema.submission)
          .innerJoin(schema.assignment, eq(schema.assignment.id, schema.submission.assignmentId))
          .where(and(inArray(schema.assignment.courseId, ids), isNull(schema.submission.gradedAt)))
          .groupBy(schema.assignment.id)
      : [],
    ids.length
      ? db
          .select()
          .from(schema.assignment)
          .where(and(inArray(schema.assignment.courseId, ids), gte(schema.assignment.dueAt, new Date())))
          .orderBy(asc(schema.assignment.dueAt))
          .limit(6)
      : [],
    attendanceTrend(locale, "1970-01-01", sectionIds),
    publishedPercents(ids),
  ]);
  const pendingTotal = pending.reduce((a, r) => a + r.n, 0);
  const course = new Map(courses.map((c) => [c.id, c]));

  return (
    <>
      <PageHeader title={`${t.portal.welcome}, ${displayName(locale, user).split(" ")[0]}`} subtitle={t.portal.greeting} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard index={0} label={t.portal.stats.courses} value={courses.length} icon={<Library className="size-5" />} />
        <StatCard index={1} label={t.portal.stats.students} value={students[0]?.n ?? 0} icon={<Users className="size-5" />} tone="gold" />
        <StatCard index={2} label={t.portal.stats.pendingSubmissions} value={pendingTotal} icon={<ClipboardCheck className="size-5" />} tone="green" />
      </div>
      <h2 className="mt-10 mb-4 font-heading text-2xl font-semibold">{t.portal.sidebar.myClasses}</h2>
      {courses.length === 0 ? (
        <EmptyState title={t.portal.empty.courses} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((c, i) => (
            <CourseCard key={c.id} c={c} index={i} locale={locale} href={p(`/teacher/courses/${c.id}`)} />
          ))}
        </div>
      )}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title={t.reports.attendanceTrend} hint={t.reports.attendanceTrendHint}>
          <TrendChart title={t.reports.attendanceTrend} data={trend} empty={t.portal.empty.attendance} />
        </Panel>
        <Panel title={t.reports.scoreSpread} hint={t.reports.scoreSpreadHint}>
          <ColumnChart histogram title={t.reports.scoreSpread} data={scoreBins(percents)} empty={t.portal.empty.grades} />
        </Panel>
        <Panel title={t.portal.stats.pendingSubmissions}>
          {pending.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.common.noResults}</p>
          ) : (
            <ul className="divide-y divide-border">
              {pending.map(({ a, n }) => (
                <li key={a.id}>
                  <Link href={p(`/teacher/courses/${a.courseId}/assignments/${a.id}`)} className="flex items-center justify-between py-2.5 hover:text-primary">
                    <span>
                      <span className="font-medium">{a.title}</span>
                      <span className="block text-xs text-muted-foreground">
                        {pick(locale, course.get(a.courseId)?.subjectName, course.get(a.courseId)?.subjectNameAm)} · {course.get(a.courseId)?.sectionName}
                      </span>
                    </span>
                    <Pill tone="gold">{n}</Pill>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={t.portal.stats.upcoming}>
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.common.noResults}</p>
          ) : (
            <ul className="divide-y divide-border">
              {upcoming.map((a) => (
                <li key={a.id} className="flex items-center justify-between py-2.5">
                  <span className="font-medium">{a.title}</span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="size-3.5" /> {formatDateTime(locale, a.dueAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
