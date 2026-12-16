import Link from "next/link";
import { and, count, desc, eq } from "drizzle-orm";
import { Award, CalendarCheck, ClipboardList, Clock, GraduationCap, HandHeart, Library, Music, PlayCircle, ScrollText } from "lucide-react";
import { ColumnChart, PieChart } from "@/components/portal/charts";
import { CourseCard } from "@/components/portal/course-card";
import { EmptyState, PageHeader, Panel, Pill, StatCard } from "@/components/portal/ui";
import { Progress } from "@/components/ui/progress";
import { db, schema } from "@/db";
import { AgendaList } from "@/components/portal/agenda-list";
import { Portrait, ShowcaseImage } from "@/components/site/showcase";
import { studentNotices } from "@/domain/audience";
import { addDays, agenda, attendanceByPillar, studentUnits, teacherIdsOf } from "@/domain/schedule";
import { featuredFirst, publishedAlbums, publishedServants, type PublicAlbum, type PublicServant } from "@/domain/showcase";
import type { Unit } from "@/domain/targets";
import { addisToday, formatDate, formatDateTime, lp, pick, termLabel, type Dictionary, type Locale } from "@/i18n";
import { getCurrentYear } from "@/lib/access";
import { attendanceSlices } from "@/lib/chart-data";
import { portalPage } from "@/lib/page";
import { displayName } from "@/lib/session";
import { attendanceFor, studentOverview } from "@/lib/student-data";

export default async function StudentDashboard() {
  const { t, locale, user, p, now } = await portalPage(["student"]);
  const today = addisToday();
  const year = await getCurrentYear();
  const [{ courses, allCourses, assignments, subBy, grades: everyGrade }, att, [{ n: lessonsDone }], units, perPillar, awards, servants, albums] = await Promise.all([
    studentOverview(user.id),
    attendanceFor(user.id),
    db.select({ n: count() }).from(schema.lessonProgress).where(eq(schema.lessonProgress.userId, user.id)),
    studentUnits(user.id),
    year ? attendanceByPillar(user.id, year.startDate, year.endDate) : [],
    db.select().from(schema.award).where(and(eq(schema.award.studentId, user.id), eq(schema.award.status, "active"))).orderBy(desc(schema.award.awardedOn)),
    publishedServants(),
    publishedAlbums(),
  ]);
  const [upcoming, notices, teachers] = await Promise.all([
    agenda(units, today, addDays(today, 13)),
    studentNotices(user.id, courses.map((c) => c.id), 5),
    Promise.all(units.map((u) => teacherIdsOf(u))),
  ]);
  const thisYear = new Set(allCourses.filter((c) => c.academicYearId === year?.id).map((c) => c.id));
  const grades = everyGrade.filter((g) => thisYear.has(g.courseId));
  const todo = assignments
    .filter((a) => !subBy.has(a.id))
    .sort((a, b) => (a.dueAt?.getTime() ?? Infinity) - (b.dueAt?.getTime() ?? Infinity));
  const submitted = assignments.filter((a) => subBy.has(a.id)).length;
  const present = att.filter((a) => a.status === "present" || a.status === "late").length;
  const rate = att.length ? Math.round((present / att.length) * 100) : null;
  const avg = grades.length ? Math.round(grades.reduce((a, g) => a + g.mine.percent, 0) / grades.length) : null;
  const course = new Map(allCourses.map((c) => [c.id, c]));

  const H = t.pillars.home;

  return (
    <>
      <PageHeader title={`${t.portal.welcome}, ${displayName(locale, user).split(" ")[0]}`} subtitle={t.portal.greeting} />
      <MyPlace t={t} locale={locale} units={units} teachers={teachers} />
      <div className="mb-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Panel title={H.upcoming} actions={<Link href={p("/student/schedule")} className="text-sm font-medium underline decoration-gold/50 underline-offset-4">{t.common.viewAll}</Link>}>
          {upcoming.length ? <AgendaList items={upcoming.slice(0, 8)} locale={locale} t={t} /> : <p className="text-sm text-muted-foreground">{H.nothingUpcoming}</p>}
        </Panel>
        <div className="space-y-6">
          <Panel title={H.notices} actions={<Link href={p("/announcements")} className="text-sm font-medium underline decoration-gold/50 underline-offset-4">{t.common.viewAll}</Link>}>
            {notices.length ? (
              <ul className="space-y-3">
                {notices.map(({ a }) => (
                  <li key={a.id}>
                    <p className="font-medium">{pick(locale, a.titleEn, a.titleAm)}</p>
                    <p className="line-clamp-2 text-sm text-muted-foreground">{pick(locale, a.bodyEn, a.bodyAm)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">{t.home.noAnnouncements}</p>
            )}
          </Panel>
          <Panel title={H.byPillar} hint={t.pillars.rateFormula}>
            {perPillar.length ? (
              <ul className="space-y-2 text-sm">
                {perPillar.map((x) => (
                  <li key={x.pillar} className="flex justify-between">
                    <span>{t.pillars.pillar[x.pillar]}</span>
                    <span className="tabular-nums"><strong>{x.rate}%</strong> <span className="text-muted-foreground">({x.present + x.late} / {x.total})</span></span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">{t.portal.empty.attendance}</p>
            )}
          </Panel>
          {awards.length ? (
            <Panel title={H.awards}>
              <ul className="space-y-3 text-sm">
                {awards.map((w) => (
                  <li key={w.id} className="flex gap-3">
                    <Award className="mt-0.5 size-5 shrink-0 text-gold" />
                    <span><span className="font-medium">{pick(locale, w.title, w.titleAm)}</span><span className="block text-muted-foreground">{pick(locale, w.reason, w.reasonAm)} · {formatDate(locale, w.awardedOn)}</span></span>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>
      </div>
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
              detail: `${termLabel(locale, g.termName)} · ${g.mine.letter}`,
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
                      {pick(locale, course.get(g.courseId)?.subjectName, course.get(g.courseId)?.subjectNameAm)} · {termLabel(locale, g.termName)}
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
            <CourseCard key={c.id} c={c} index={i} locale={locale} href={p(`/student/courses/${c.id}`)} meta={c.teacherName ? <Pill>{pick(locale, c.teacherName, c.teacherNameAm)}</Pill> : null} />
          ))}
        </div>
      )}
      <ShowcaseStrip t={t} locale={locale} servants={servants} albums={albums} />
    </>
  );
}


function MyPlace({ t, locale, units, teachers }: { t: Dictionary; locale: Locale; units: Unit[]; teachers: { id: string; name: string; nameAm: string | null }[][] }) {
  const H = t.pillars.home;
  const boxes = [
    { label: H.class, icon: GraduationCap, kinds: ["section"] },
    { label: H.hymn, icon: Music, kinds: ["hymn"] },
    { label: H.abinet, icon: ScrollText, kinds: ["abinet", "abinet_group"] },
    { label: H.departments, icon: HandHeart, kinds: ["department"] },
  ];
  return (
    <section aria-label={H.myPlace} className="mb-8 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {boxes.map(({ label, icon: Icon, kinds }) => {
        let mine = units.map((u, i) => ({ u, teachers: teachers[i] })).filter((x) => kinds.includes(x.u.kind));
        // A group's name already contains its level.
        if (mine.some((x) => x.u.kind === "abinet_group")) mine = mine.filter((x) => x.u.kind === "abinet_group").map((x) => ({ ...x, teachers: [...x.teachers, ...units.flatMap((u, i) => (u.kind === "abinet" ? teachers[i] : []))] }));
        return (
          <div key={label} className="rounded-lg border border-border border-t-2 border-t-gold bg-card p-4 shadow-sm">
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><Icon className="size-4 text-gold" /> {label}</p>
            {mine.length === 0 ? <p className="mt-2 text-sm">{H.notPlaced}</p> : null}
            {mine.map((x) => (
              <div key={x.u.id} className="mt-2">
                <p className="font-heading text-xl leading-tight font-semibold">{pick(locale, x.u.name, x.u.nameAm)}</p>
                {x.teachers.length ? <p className="text-sm text-muted-foreground">{[...new Set(x.teachers.map((y) => pick(locale, y.name, y.nameAm)))].join(", ")}</p> : null}
              </div>
            ))}
          </div>
        );
      })}
    </section>
  );
}

/** A small look at the church's servants and photos, so its story is part of the week. */
function ShowcaseStrip({ t, locale, servants, albums }: { t: Dictionary; locale: Locale; servants: PublicServant[]; albums: PublicAlbum[] }) {
  const items = [
    ...featuredFirst(servants).slice(0, 4).map((s) => ({ href: `/servants/${s.id}`, portrait: true, src: s.photo, title: pick(locale, s.name, s.nameAm), sub: pick(locale, s.role, s.roleAm) })),
    ...albums.slice(0, 4).map((a) => ({ href: `/gallery/${a.id}`, portrait: false, src: a.cover.image as string | null, title: pick(locale, a.titleEn ?? a.titleAm, a.titleAm), sub: t.pillars.showcase.photos.replace("{n}", String(a.count)) })),
  ];
  if (!items.length) return null;
  return (
    <section className="mt-10">
      <h2 className="mb-4 font-heading text-2xl font-semibold">{servants.length ? t.pillars.home.servants : t.pillars.showcase.gallery}</h2>
      <ul className="flex snap-x gap-4 overflow-x-auto pb-3">
        {items.map((x) => (
          <li key={x.href} className="w-40 shrink-0 snap-start">
            <Link href={lp(locale, x.href)} className="group block">
              {x.portrait || !x.src ? <Portrait src={x.src} name="" /> : <ShowcaseImage src={x.src} alt="" className="aspect-[4/5] w-full rounded-lg" />}
              <span className="mt-2 block truncate font-medium group-hover:text-primary">{x.title}</span>
              <span className="block truncate text-sm text-muted-foreground">{x.sub}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
