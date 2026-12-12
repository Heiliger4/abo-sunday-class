import Link from "next/link";
import { count, eq } from "drizzle-orm";
import { Award, CalendarCheck, ClipboardList, Clock, Library, PlayCircle } from "lucide-react";
import { ColumnChart, PieChart } from "@/components/portal/charts";
import { CourseCard } from "@/components/portal/course-card";
import { EmptyState, PageHeader, Panel, Pill, StatCard } from "@/components/portal/ui";
import { Progress } from "@/components/ui/progress";
import { db, schema } from "@/db";
import { formatDateTime, pick } from "@/i18n";
import { attendanceSlices } from "@/lib/chart-data";
import { portalPage } from "@/lib/page";
import { displayName } from "@/lib/session";
import { attendanceFor, studentOverview } from "@/lib/student-data";

export default async function StudentDashboard() {
  const { t, locale, user, p, now } = await portalPage(["student"]);
  const [{ courses, assignments, subBy, grades }, att, [{ n: lessonsDone }]] = await Promise.all([
    studentOverview(user.id),
    attendanceFor(user.id),
    db.select({ n: count() }).from(schema.lessonProgress).where(eq(schema.lessonProgress.userId, user.id)),
  ]);
  const todo = assignments
    .filter((a) => !subBy.has(a.id))
    .sort((a, b) => (a.dueAt?.getTime() ?? Infinity) - (b.dueAt?.getTime() ?? Infinity));
  const submitted = assignments.filter((a) => subBy.has(a.id)).length;
  const present = att.filter((a) => a.status === "present" || a.status === "late").length;
  const rate = att.length ? Math.round((present / att.length) * 100) : null;
  const avg = grades.length ? Math.round(grades.reduce((a, g) => a + g.mine.percent, 0) / grades.length) : null;
  const course = new Map(courses.map((c) => [c.id, c]));

  return (
    <>
      <PageHeader title={`${t.portal.welcome}, ${displayName(locale, user).split(" ")[0]}`} subtitle={t.portal.greeting} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard index={0} label={t.portal.stats.courses} value={courses.length} icon={<Library className="size-5" />} />
        <StatCard index={1} label={t.student.assignmentsDone} value={`${submitted}/${assignments.length}`} icon={<ClipboardList className="size-5" />} tone="gold" />
        <StatCard index={2} label={t.portal.stats.attendanceRate} value={rate === null ? "-" : `${rate}%`} icon={<CalendarCheck className="size-5" />} tone="green" />
        <StatCard index={3} label={t.portal.stats.avgScore} value={avg === null ? "-" : `${avg}%`} icon={<Award className="size-5" />} tone="blue" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title={t.reports.resultsByCourse}>
          <ColumnChart
            title={t.reports.resultsByCourse}
            max={100}
            unit="%"
            empty={t.portal.empty.grades}
            data={grades.slice(0, 8).map((g) => ({
              label: pick(locale, course.get(g.courseId)?.subjectName, course.get(g.courseId)?.subjectNameAm),
              value: Math.round(g.mine.percent),
              detail: `${g.termName} · ${g.mine.letter}`,
            }))}
          />
        </Panel>
        <Panel title={t.reports.attendanceSplitAll}>
          <PieChart
            title={t.reports.attendanceSplitAll}
            data={attendanceSlices(t, att.reduce<Record<string, number>>((n, a) => ({ ...n, [a.status]: (n[a.status] ?? 0) + 1 }), {}))}
            total={rate === null ? undefined : `${rate}%`}
            totalLabel={t.reports.present}
            empty={t.portal.empty.attendance}
          />
        </Panel>
      </div>
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel title={t.portal.stats.upcoming}>
          {todo.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t.common.noResults}</p>
          ) : (
            <ul className="divide-y divide-border">
              {todo.slice(0, 6).map((a) => {
                const overdue = a.dueAt && a.dueAt.getTime() < now;
                const soon = a.dueAt && !overdue && a.dueAt.getTime() - now < 3 * 864e5;
                return (
                  <li key={a.id}>
                    <Link href={p(`/student/assignments/${a.id}`)} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3 hover:text-primary">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{a.title}</span>
                        <span className="text-xs text-muted-foreground">
                          {pick(locale, course.get(a.courseId)?.subjectName, course.get(a.courseId)?.subjectNameAm)}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2 text-xs">
                        {overdue ? <Pill tone="red">{t.student.overdue}</Pill> : soon ? <Pill tone="gold">{t.student.dueSoon}</Pill> : null}
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="size-3.5" />
                          {a.dueAt ? formatDateTime(locale, a.dueAt) : "-"}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
        <Panel title={t.student.progressTitle}>
          <div className="space-y-5">
            <div>
              <div className="flex justify-between text-sm">
                <span>{t.student.assignmentsDone}</span>
                <span className="font-medium tabular-nums">
                  {submitted}/{assignments.length}
                </span>
              </div>
              <Progress className="mt-2" value={assignments.length ? (submitted / assignments.length) * 100 : 0} />
            </div>
            <div>
              <div className="flex justify-between text-sm">
                <span>{t.portal.stats.attendanceRate}</span>
                <span className="font-medium tabular-nums">{rate ?? 0}%</span>
              </div>
              <Progress className="mt-2" value={rate ?? 0} />
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <PlayCircle className="size-4 text-gold" /> {t.student.lessonsDone}
              </span>
              <span className="font-medium tabular-nums">{lessonsDone}</span>
            </div>
            {grades.length ? (
              <ul className="space-y-2 border-t border-border pt-4">
                {grades.map((g) => (
                  <li key={`${g.courseId}${g.termId}`} className="flex items-center justify-between text-sm">
                    <span className="truncate">
                      {pick(locale, course.get(g.courseId)?.subjectName, course.get(g.courseId)?.subjectNameAm)} · {g.termName}
                    </span>
                    <Pill tone={g.mine.passed ? "green" : "red"}>
                      {g.mine.letter} · {g.mine.percent}%
                    </Pill>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </Panel>
      </div>

      <h2 className="mt-10 mb-4 font-heading text-2xl font-semibold">{t.student.myCourses}</h2>
      {courses.length === 0 ? (
        <EmptyState title={t.portal.empty.studentCourses} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((c, i) => (
            <CourseCard key={c.id} c={c} index={i} locale={locale} href={p(`/student/courses/${c.id}`)} meta={c.teacherName ? <Pill>{c.teacherName}</Pill> : null} />
          ))}
        </div>
      )}
    </>
  );
}
