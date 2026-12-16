import { forbidden, notFound } from "next/navigation";
import { AttendanceGrid } from "@/components/portal/attendance-grid";
import { TextField } from "@/components/portal/fields";
import { ActionForm, FormDialog, InlineAction, SubmitButton } from "@/components/portal/forms";
import { EmptyState, PageHeader, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { getSession, hhmm, sessionRoster } from "@/domain/schedule";
import { addisToday, formatDate, pick, placeLabel } from "@/i18n";
import { ActionError } from "@/lib/errors";
import { portalPage } from "@/lib/page";
import { isStaff } from "@/lib/permissions";
import { cancelSessionAction, saveAttendanceAction } from "@/server/pillars";

export default async function SessionPage({ params }: PageProps<"/[lang]/portal/attendance/[id]">) {
  const { t, locale, user, p } = await portalPage(isStaff);
  const { id } = await params;
  const found = await getSession(user, id).catch((e) => {
    if (e instanceof ActionError) return e.message;
    throw e;
  });
  if (found === "not_found") notFound();
  if (typeof found === "string") forbidden();
  const { session: s, target, unit } = found;
  const A = t.pillars.attendance;
  const roster = await sessionRoster(target, s);
  const recorded = roster.some((r) => r.status);
  const future = s.date > addisToday();
  const locked = unit.yearClosed && !user.grants.main;
  return (
    <>
      <PageHeader
        title={pick(locale, unit.name, unit.nameAm)}
        subtitle={[formatDate(locale, s.date, { weekday: "long", day: "numeric", month: "short", year: "numeric" }), s.startTime ? `${hhmm(s.startTime)}${s.endTime ? `-${hhmm(s.endTime)}` : ""}` : null, s.place ? placeLabel(locale, s.place) : null].filter(Boolean).join(" · ")}
        back={{ href: p("/attendance"), label: A.title }}
        actions={
          locked ? null : s.status === "cancelled" ? (
            <InlineAction action={cancelSessionAction} fields={{ id, cancelled: "false" }}>{A.restore}</InlineAction>
          ) : !recorded ? (
            <FormDialog title={A.cancel} description={A.cancelBody} action={cancelSessionAction} submitLabel={A.cancel} trigger={<Button variant="outline" size="sm">{A.cancel}</Button>}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="cancelled" value="true" />
              <TextField label={t.pillars.note} name="note" />
            </FormDialog>
          ) : null
        }
      />
      {s.status === "cancelled" ? (
        <EmptyState title={s.note ?? A.cancelled}><Pill tone="red">{A.cancelled}</Pill></EmptyState>
      ) : future ? (
        <EmptyState title={A.notYet} />
      ) : roster.length === 0 ? (
        <EmptyState title={A.noStudents} />
      ) : (
        <ActionForm action={saveAttendanceAction} className="space-y-4">
          <input type="hidden" name="sessionId" value={id} />
          <AttendanceGrid
            students={roster.map((r) => ({ id: r.id, name: pick(locale, r.name, r.nameAm) }))}
            initial={Object.fromEntries(roster.flatMap((r) => (r.status ? [[r.id, r.status]] : [])))}
            notes={Object.fromEntries(roster.flatMap((r) => (r.note ? [[r.id, r.note]] : [])))}
            labels={{ present: t.teacher.present, absent: t.teacher.absent, late: t.teacher.lateStatus, excused: t.teacher.excused, markAll: t.teacher.markAll, note: t.pillars.note, unmarked: A.unmarked }}
          />
          <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0">
            <p className="text-xs text-muted-foreground">{A.by}</p>
            {locked ? <Pill>{t.pillars.academic.closed}</Pill> : <SubmitButton pendingLabel={t.common.saving} className="h-11 sm:h-9">{t.teacher.saveAttendance}</SubmitButton>}
          </div>
        </ActionForm>
      )}
    </>
  );
}
