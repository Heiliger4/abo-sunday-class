import Link from "next/link";
import { and, count, desc, eq, gte } from "drizzle-orm";
import { BookOpen, CalendarCheck, GraduationCap, Library, Users } from "lucide-react";
import { ColumnChart, PieChart, TrendChart } from "@/components/portal/charts";
import { Panel, PageHeader, Pill, StatCard } from "@/components/portal/ui";
import { db, schema } from "@/db";
import { BarList } from "@/components/portal/bar-list";
import { placementRows } from "@/domain/reports";
import { formatDateTime, pick, type Dictionary, type Locale } from "@/i18n";
import { PILLARS } from "@/lib/permissions";
import { getCurrentYear } from "@/lib/access";
import { attendanceSlices, attendanceTrend, publishedPercents, scoreBins, shortLevel } from "@/lib/chart-data";
import { portalPage } from "@/lib/page";
import { displayName } from "@/lib/session";

export default async function AdminDashboard() {
  const { t, locale, user, p, now } = await portalPage(["admin"]);
  const year = await getCurrentYear();
  const since = new Date(now - 30 * 864e5).toISOString().slice(0, 10);

  const [roles, [sections], [courses], att, recentAudit, byLevel, trend, percents] = await Promise.all([
    db.select({ role: schema.user.role, n: count() }).from(schema.user).groupBy(schema.user.role),
    year
      ? db.select({ n: count() }).from(schema.section).where(eq(schema.section.academicYearId, year.id))
      : Promise.resolve([{ n: 0 }]),
    year
      ? db
          .select({ n: count() })
          .from(schema.course)
          .innerJoin(schema.section, eq(schema.section.id, schema.course.sectionId))
          .where(eq(schema.section.academicYearId, year.id))
      : Promise.resolve([{ n: 0 }]),
    db
      .select({ status: schema.attendance.status, n: count() })
      .from(schema.attendance)
      .where(gte(schema.attendance.date, since))
      .groupBy(schema.attendance.status),
    db
      .select({ a: schema.auditLog, actor: schema.user.name })
      .from(schema.auditLog)
      .leftJoin(schema.user, eq(schema.user.id, schema.auditLog.actorId))
      .orderBy(desc(schema.auditLog.createdAt))
      .limit(8),
    year
      ? db
          .select({ name: schema.level.name, nameAm: schema.level.nameAm, n: count(schema.enrollment.id) })
          .from(schema.level)
          .leftJoin(schema.section, and(eq(schema.section.levelId, schema.level.id), eq(schema.section.academicYearId, year.id)))
          .leftJoin(schema.enrollment, and(eq(schema.enrollment.sectionId, schema.section.id), eq(schema.enrollment.status, "active")))
          .groupBy(schema.level.id, schema.level.name, schema.level.nameAm, schema.level.sortOrder)
          .orderBy(schema.level.sortOrder)
      : Promise.resolve([]),
    attendanceTrend(locale, year?.startDate ?? "1970-01-01"),
    year ? publishedPercents(null, year.id) : [],
  ]);
  const placements = await placementRows(year?.id ?? null);
  const by = Object.fromEntries(roles.map((r) => [r.role, r.n]));
  const attTotal = att.reduce((a, r) => a + r.n, 0);
  const attPresent = att.filter((r) => r.status === "present" || r.status === "late").reduce((a, r) => a + r.n, 0);
  const rate = attTotal ? Math.round((attPresent / attTotal) * 100) : null;

  return (
    <>
      <PageHeader
        title={`${t.portal.welcome}, ${displayName(locale, user).split(" ")[0]}`}
        subtitle={year ? `${t.academic.year}: ${year.name}` : t.portal.empty.noCurrentYear}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard index={0} label={t.portal.stats.students} value={placements.length} icon={<GraduationCap className="size-5" />} />
        <StatCard index={1} label={t.portal.stats.teachers} value={by.teacher ?? 0} icon={<Users className="size-5" />} tone="gold" />
        <StatCard index={2} label={t.portal.stats.sections} value={sections.n} icon={<Library className="size-5" />} tone="green" />
        <StatCard
          index={3}
          label={t.portal.stats.attendanceRate}
          value={rate === null ? "-" : `${rate}%`}
          hint="30d"
          icon={<CalendarCheck className="size-5" />}
          tone="blue"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Panel title={t.reports.attendanceTrend} hint={t.reports.attendanceTrendHint} className="lg:col-span-3">
          <TrendChart title={t.reports.attendanceTrend} data={trend} empty={t.portal.empty.attendance} />
        </Panel>
        <Panel title={t.reports.attendanceSplit} className="lg:col-span-2">
          <PieChart
            title={t.reports.attendanceSplit}
            data={attendanceSlices(t, Object.fromEntries(att.map((r) => [r.status, r.n])))}
            total={rate === null ? undefined : `${rate}%`}
            totalLabel={t.reports.present}
            empty={t.portal.empty.attendance}
          />
        </Panel>
        <Panel title={t.reports.scoreSpread} hint={t.reports.scoreSpreadHint} className="lg:col-span-3">
          <ColumnChart histogram title={t.reports.scoreSpread} data={scoreBins(percents)} empty={t.portal.empty.grades} />
        </Panel>
        <Panel title={t.reports.enrollmentByLevel} className="lg:col-span-2" actions={<Pill tone="primary"><BookOpen className="size-3" />{courses.n} {t.portal.stats.courses}</Pill>}>
          <ColumnChart
            title={t.reports.enrollmentByLevel}
            empty={t.common.noResults}
            data={byLevel.map((l) => ({ label: shortLevel(pick(locale, l.name, l.nameAm)), value: l.n, detail: t.reports.students }))}
          />
        </Panel>
      </div>
      <PillarOverview t={t} locale={locale} p={p} rows={placements} />
      <QuickLinks p={p} t={t} />
      <div className="mt-6">
        <Panel
          title={t.audit.title}
          actions={
            <Link href={p("/admin/audit")} className="text-sm font-medium text-primary hover:underline dark:text-gold">
              {t.common.view}
            </Link>
          }
        >
          <ul className="space-y-3">
            {recentAudit.length === 0 ? <li className="text-sm text-muted-foreground">{t.common.noResults}</li> : null}
            {recentAudit.map(({ a, actor }) => (
              <li key={a.id} className="flex items-start gap-3 text-sm">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-gold" />
                <span className="min-w-0">
                  <span className="font-medium">{actor ?? "-"}</span> <code className="text-xs text-muted-foreground">{a.action}</code>
                  <span className="block text-xs text-muted-foreground">{formatDateTime(locale, a.createdAt)}</span>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}

function QuickLinks({ p, t }: { p: (s: string) => string; t: Awaited<ReturnType<typeof portalPage>>["t"] }) {
  const items = [
    { href: p("/students"), label: t.pillars.students.register },
    { href: p("/roles"), label: t.pillars.roles.assign },
    { href: p("/admin/academic"), label: t.academic.newSection },
    { href: p("/admin/courses"), label: t.academic.newCourse },
    { href: p("/admin/enrollments"), label: t.academic.enroll },
    { href: p("/announcements"), label: t.teacher.newAnnouncement },
  ];
  return (
    <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {items.map((it) => (
        <Link
          key={it.href}
          href={it.href}
          className="card-sacred rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium shadow-sm transition hover:shadow-md"
        >
          + {it.label}
        </Link>
      ))}
    </div>
  );
}


/** Every pillar at a glance: how many students it has, in which groups, and who is still without a place. */
function PillarOverview({ t, locale, p, rows }: { t: Dictionary; locale: Locale; p: (s: string) => string; rows: Awaited<ReturnType<typeof placementRows>> }) {
  const c = t.pillars;
  return (
    <section className="mt-6">
      <h2 className="mb-3 font-heading text-2xl font-semibold">{c.staff.perPillar}</h2>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {PILLARS.map((x) => {
          const placed = rows.filter((r) => r[x]);
          const groups = new Map<string, number>();
          for (const r of placed) {
            const label = pick(locale, r[x], r[`${x}Am`]);
            // Several departments are joined in one text; classes are counted per grade.
            for (const name of x === "department" ? label.split(", ") : [x === "course" ? label.split(" · ")[0] : label]) groups.set(name, (groups.get(name) ?? 0) + 1);
          }
          const without = rows.length - placed.length;
          return (
            <Panel
              key={x}
              title={c.pillar[x]}
              hint={c.staff.placed.replace("{a}", String(placed.length)).replace("{b}", String(rows.length))}
              actions={without ? <Link href={p(`/students?missing=${x}`)} className="text-sm font-medium underline decoration-gold/50 underline-offset-4">{c.students.missing[x]}: {without}</Link> : null}
            >
              <BarList empty={c.units.noMembers} rows={[...groups].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([label, value]) => ({ label, value, detail: String(value) }))} />
            </Panel>
          );
        })}
      </div>
    </section>
  );
}
