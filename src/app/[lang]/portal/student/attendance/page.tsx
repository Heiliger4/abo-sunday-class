import { CalendarCheck } from "lucide-react";
import { EmptyState, PageHeader, Panel, Pill, StatCard } from "@/components/portal/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate } from "@/i18n";
import { portalPage } from "@/lib/page";
import { PILLARS } from "@/lib/permissions";
import { attendanceFor } from "@/lib/student-data";

export default async function StudentAttendance() {
  const { t, locale, user } = await portalPage(["student"]);
  const rows = await attendanceFor(user.id);
  const n = (s: string) => rows.filter((r) => r.status === s).length;
  const present = n("present");
  const late = n("late");
  const rate = rows.length ? Math.round(((present + late) / rows.length) * 100) : null;
  const label = { present: t.teacher.present, absent: t.teacher.absent, late: t.teacher.lateStatus, excused: t.teacher.excused } as const;
  const tone = { present: "green", absent: "red", late: "gold", excused: "muted" } as const;
  return (
    <>
      <PageHeader title={t.portal.sidebar.attendance} />
      {rows.length === 0 ? (
        <EmptyState title={t.portal.empty.attendance} icon={<CalendarCheck className="size-8" />} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard index={0} label={t.portal.stats.attendanceRate} value={`${rate}%`} icon={<CalendarCheck className="size-5" />} tone="green" />
            <StatCard index={1} label={t.teacher.present} value={present} icon={<CalendarCheck className="size-5" />} />
            <StatCard index={2} label={t.teacher.lateStatus} value={late} icon={<CalendarCheck className="size-5" />} tone="gold" />
            <StatCard index={3} label={t.teacher.absent} value={n("absent")} icon={<CalendarCheck className="size-5" />} tone="blue" />
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{t.pillars.rateFormula}</p>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {PILLARS.flatMap((x) => {
              const mine = rows.filter((r) => r.pillar === x);
              if (!mine.length) return [];
              const here = mine.filter((r) => r.status === "present" || r.status === "late").length;
              return [
                <div key={x} className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 text-sm">
                  <span className="font-medium">{t.pillars.pillar[x]}</span>
                  <span className="tabular-nums"><strong>{Math.round((here / mine.length) * 100)}%</strong> <span className="text-muted-foreground">({here} / {mine.length})</span></span>
                </div>,
              ];
            })}
          </div>
          <Panel title={t.student.records} className="mt-8" bodyClassName="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.common.date}</TableHead>
                  <TableHead>{t.pillars.area}</TableHead>
                  <TableHead>{t.common.status}</TableHead>
                  <TableHead className="hidden sm:table-cell">{t.common.description}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r, i) => (
                  <TableRow key={i}>
                    <TableCell className="whitespace-nowrap">{formatDate(locale, r.date)}</TableCell>
                    <TableCell>{t.pillars.pillar[r.pillar]}</TableCell>
                    <TableCell>
                      <Pill tone={tone[r.status]}>{label[r.status]}</Pill>
                    </TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">{r.note}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        </>
      )}
    </>
  );
}
