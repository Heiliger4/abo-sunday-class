import Form from "next/form";
import { and, count, desc, eq } from "drizzle-orm";
import { AttendanceGrid } from "@/components/portal/attendance-grid";
import { selectClass } from "@/components/portal/fields";
import { ActionForm, SubmitButton } from "@/components/portal/forms";
import { EmptyState, PageHeader, Panel } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { db, schema } from "@/db";
import { addisToday, formatDate, pick } from "@/i18n";
import { rosterForSection, sectionsForTeacher } from "@/lib/access";
import { portalPage } from "@/lib/page";
import { saveAttendanceAction } from "@/server/teacher";

export default async function AttendancePage({ searchParams }: PageProps<"/[lang]/portal/teacher/attendance">) {
  const { t, locale, user, p } = await portalPage(["teacher", "admin"]);
  const sp = await searchParams;
  const sections = await sectionsForTeacher(user);
  if (!sections.length) {
    return (
      <>
        <PageHeader title={t.teacher.attendance} />
        <EmptyState title={t.portal.empty.courses} />
      </>
    );
  }
  const sectionId = typeof sp.section === "string" && sections.some((s) => s.id === sp.section) ? sp.section : sections[0].id;
  const date = typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : addisToday();
  const [roster, existing, history] = await Promise.all([
    rosterForSection(sectionId),
    db.select().from(schema.attendance).where(and(eq(schema.attendance.sectionId, sectionId), eq(schema.attendance.date, date))),
    db
      .select({ date: schema.attendance.date, status: schema.attendance.status, n: count() })
      .from(schema.attendance)
      .where(eq(schema.attendance.sectionId, sectionId))
      .groupBy(schema.attendance.date, schema.attendance.status)
      .orderBy(desc(schema.attendance.date))
      .limit(60),
  ]);
  const initial = Object.fromEntries(existing.map((e) => [e.studentId, e.status]));
  const notes = Object.fromEntries(existing.filter((e) => e.note).map((e) => [e.studentId, e.note!]));
  const dates = [...new Set(history.map((h) => h.date))].slice(0, 12);

  return (
    <>
      <PageHeader title={t.teacher.attendance} />
      <Form action={p("/teacher/attendance")} className="mb-5 flex flex-wrap gap-2">
        <select name="section" defaultValue={sectionId} className={`${selectClass} max-w-xs`} aria-label={t.academic.section}>
          {sections.map((s) => (
            <option key={s.id} value={s.id}>
              {pick(locale, s.levelName, s.levelNameAm)} · {s.name}
            </option>
          ))}
        </select>
        <Input type="date" name="date" defaultValue={date} className="w-44" aria-label={t.common.date} />
        <Button type="submit" variant="secondary">
          {t.common.open}
        </Button>
      </Form>
      <div className="grid gap-6 xl:grid-cols-[1fr_280px]">
        <div>
          <h2 className="mb-3 font-heading text-xl font-semibold">{formatDate(locale, date, { weekday: "long", day: "numeric", month: "short", year: "numeric" })}</h2>
          {roster.length === 0 ? (
            <EmptyState title={t.common.noResults} />
          ) : (
            <ActionForm action={saveAttendanceAction} className="space-y-4">
              <input type="hidden" name="sectionId" value={sectionId} />
              <input type="hidden" name="date" value={date} />
              <AttendanceGrid
                students={roster.map((r) => ({ id: r.id, name: pick(locale, r.name, r.nameAm) }))}
                initial={initial}
                notes={notes}
                labels={{
                  present: t.teacher.present,
                  absent: t.teacher.absent,
                  late: t.teacher.lateStatus,
                  excused: t.teacher.excused,
                  markAll: t.teacher.markAll,
                  note: t.grading.remark,
                }}
              />
              <div className="flex justify-end">
                <SubmitButton pendingLabel={t.common.saving}>{t.teacher.saveAttendance}</SubmitButton>
              </div>
            </ActionForm>
          )}
        </div>
        <Panel title={t.teacher.history} className="h-fit" bodyClassName="p-0">
          <ul className="divide-y divide-border text-sm">
            {dates.length === 0 ? <li className="p-4 text-muted-foreground">{t.portal.empty.attendance}</li> : null}
            {dates.map((d) => {
              const rows = history.filter((h) => h.date === d);
              const total = rows.reduce((a, r) => a + r.n, 0);
              const present = rows.filter((r) => r.status === "present" || r.status === "late").reduce((a, r) => a + r.n, 0);
              return (
                <li key={d}>
                  <a href={`${p("/teacher/attendance")}?section=${sectionId}&date=${d}`} className="flex justify-between px-4 py-2.5 hover:bg-muted">
                    <span>{formatDate(locale, d)}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {present}/{total}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </>
  );
}
