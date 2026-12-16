import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { forbidden, notFound } from "next/navigation";
import { CalendarCheck, CalendarClock, CalendarPlus2, CircleStop, Pencil, Plus, UserMinus, UserPlus } from "lucide-react";
import { EntryDialog } from "@/components/portal/entry-form";
import { SelectField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog, InlineAction } from "@/components/portal/forms";
import { StudentPicker } from "@/components/portal/student-picker";
import { PageHeader, Panel, Pill } from "@/components/portal/ui";
import { UnitFields } from "@/components/portal/unit-fields";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { candidateStudents, listTeachers } from "@/domain/people";
import { entriesOf, hhmm, teacherIdsOf } from "@/domain/schedule";
import { getUnit, KINDS, managesUnit, targetKey, teachesUnit, unitMembers, type Kind } from "@/domain/targets";
import { addisToday, formatDate, pick, placeLabel } from "@/i18n";
import { portalPage } from "@/lib/page";
import { isStaff } from "@/lib/permissions";
import { assignTeacherAction, endEntryAction, endMembershipAction, endTeacherAction, generateSessionsAction, placeStudentsAction, saveUnitAction } from "@/server/pillars";

/** One class, hymn group, Abinet level or department: its members, teachers and timetable. */
export default async function UnitPage({ params }: PageProps<"/[lang]/portal/units/[kind]/[id]">) {
  const { t, locale, user, p } = await portalPage(isStaff);
  const { kind, id } = (await params) as { kind: Kind; id: string };
  if (!KINDS.includes(kind) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const target = { kind, id };
  const unit = await getUnit(target);
  if (!unit) notFound();
  const manages = managesUnit(user, unit);
  if (!manages && !(await teachesUnit(user, target))) forbidden();
  const c = t.pillars;
  const U = c.units;
  const canEdit = manages && !unit.archived && (!unit.yearClosed || user.grants.main);
  const [members, past, teachers, entries, candidates, allTeachers, groups] = await Promise.all([
    unitMembers(target),
    unitMembers(target, { past: true }),
    teacherIdsOf(target),
    entriesOf(target),
    canEdit ? candidateStudents(user, kind, id, unit.yearId) : [],
    canEdit && kind !== "department" ? listTeachers() : [],
    kind === "abinet" ? db.select().from(schema.abinetGroup).where(eq(schema.abinetGroup.abinetLevelId, id)).orderBy(asc(schema.abinetGroup.name)) : [],
  ]);
  const key = targetKey(target);
  const roleLabel: Record<string, string> = { lead: U.lead, assistant: U.assistant, homeroom: U.homeroom, subject: U.subject };
  const days = c.days;
  const ready = new Set(members.map((m) => m.id));
  const back = kind === "section" ? { href: p(user.grants.course === "all" || user.grants.course.length ? "/admin/enrollments" : "/attendance"), label: c.pillar.course } : manages ? { href: p(`/pillar/${unit.pillar}`), label: c.pillar[unit.pillar] } : { href: p("/attendance"), label: c.nav.attendance };

  return (
    <>
      <PageHeader
        title={pick(locale, unit.name, unit.nameAm)}
        subtitle={c.kind[kind]}
        back={back}
        actions={
          <>
            {unit.archived ? <Pill>{U.archived}</Pill> : null}
            {unit.yearClosed ? <Pill>{c.academic.closed}</Pill> : null}
            <Button variant="outline" asChild>
              <Link href={p("/attendance")}><CalendarCheck className="size-4" /> {c.nav.attendance}</Link>
            </Button>
          </>
        }
      />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel
          title={<span className="flex items-center gap-2">{U.members} <Pill tone="primary">{members.length}</Pill></span>}
          bodyClassName="p-0"
          actions={
            canEdit ? (
              <FormDialog title={U.addMembers} description={kind === "hymn" || unit.pillar === "abinet" ? U.addHint : undefined} action={placeStudentsAction} submitLabel={t.common.add} trigger={<Button size="sm"><UserPlus className="size-4" /> {U.addMembers}</Button>}>
                <input type="hidden" name="target" value={key} />
                <StudentPicker searchLabel={t.common.search} students={candidates.filter((s) => !ready.has(s.id)).map((s) => ({ id: s.id, name: pick(locale, s.name, s.nameAm), nameAm: s.nameAm, username: s.username, note: s.placed ? null : "★" }))} />
              </FormDialog>
            ) : null
          }
        >
          {members.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">{U.noMembers}</p> : null}
          <ul className="divide-y divide-border">
            {members.map((m, i) => (
              <li key={m.membershipId} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                <span className="w-6 text-right text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                <Link href={p(`/students/${m.id}`)} className="min-w-0 flex-1 hover:text-primary">
                  <span className="block truncate font-medium">{pick(locale, m.name, m.nameAm)}</span>
                  <span className="text-xs text-muted-foreground"><span className="font-mono">{m.code}</span> · {c.since} {formatDate(locale, m.startDate)}</span>
                </Link>
                {m.role && m.role !== "member" ? <Pill tone="gold">{c.deptRole[m.role as "leader"]}</Pill> : null}
                {canEdit ? (
                  <ConfirmAction
                    action={endMembershipAction}
                    fields={{ kind, id: m.membershipId }}
                    title={`${c.profile360.leave}: ${pick(locale, m.name, m.nameAm)}`}
                    description={c.profile360.leaveConfirm}
                    confirmLabel={c.profile360.leave}
                    cancelLabel={t.common.cancel}
                    trigger={<Button variant="ghost" size="icon" aria-label={`${c.profile360.leave}: ${m.name}`}><UserMinus className="size-4 text-destructive" /></Button>}
                  />
                ) : null}
              </li>
            ))}
          </ul>
          {past.length ? (
            <details className="border-t border-border px-5 py-3 text-sm">
              <summary className="cursor-pointer font-medium">{U.past} ({past.length})</summary>
              <ul className="mt-2 space-y-1.5">
                {past.map((m) => (
                  <li key={m.membershipId} className="flex justify-between gap-3">
                    <span>{pick(locale, m.name, m.nameAm)}</span>
                    <span className="text-right text-xs text-muted-foreground">{c.membershipStatus[m.status]} · {formatDate(locale, m.startDate)} - {formatDate(locale, m.endDate)}</span>
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </Panel>

        <div className="space-y-6">
          <Panel
            title={U.timetable}
            actions={canEdit ? <EntryDialog target={key} entry={{ dayOfWeek: 0, startTime: "09:00", endTime: "10:00", place: "", startDate: addisToday(), endDate: null }} L={U} days={days} locale={locale} saveLabel={t.common.save} /> : null}
          >
            {entries.length === 0 ? <p className="text-sm text-muted-foreground">{U.noEntries}</p> : null}
            <ul className="divide-y divide-border">
              {entries.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span className="flex items-start gap-2">
                    <CalendarClock className="mt-0.5 size-4 text-gold" />
                    <span>
                      <span className="font-medium">{days[e.dayOfWeek]}, {hhmm(e.startTime)}-{hhmm(e.endTime)}</span>
                      <span className="block text-muted-foreground">{placeLabel(locale, e.place)}{e.endDate ? ` · ${c.until} ${formatDate(locale, e.endDate)}` : ""}</span>
                    </span>
                  </span>
                  {canEdit ? (
                    <span className="flex">
                      <InlineAction action={generateSessionsAction} fields={{ id: e.id }} variant="ghost" size="icon" title={U.generate}><CalendarPlus2 className="size-4" /><span className="sr-only">{U.generate}</span></InlineAction>
                      <EntryDialog target={key} entry={{ id: e.id, dayOfWeek: e.dayOfWeek, startTime: hhmm(e.startTime), endTime: hhmm(e.endTime), place: e.place, startDate: e.startDate, endDate: e.endDate }} L={U} days={days} locale={locale} saveLabel={t.common.save} trigger={<Button variant="ghost" size="icon" aria-label={t.common.edit}><Pencil className="size-4" /></Button>} />
                      <ConfirmAction action={endEntryAction} fields={{ id: e.id }} title={U.endEntry} description={U.endEntryBody} confirmLabel={U.endEntry} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="icon" aria-label={U.endEntry}><CircleStop className="size-4 text-destructive" /></Button>} />
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </Panel>

          {kind !== "department" ? (
            <Panel
              title={U.teachers}
              actions={
                canEdit && allTeachers.length ? (
                  <FormDialog title={U.assignTeacher} action={assignTeacherAction} submitLabel={t.common.add} trigger={<Button size="sm" variant="outline"><Plus className="size-4" /> {U.assignTeacher}</Button>}>
                    <input type="hidden" name="target" value={key} />
                    <SelectField label={t.academic.teacher} name="teacherId" required options={allTeachers.map((x) => ({ value: x.id, label: pick(locale, x.name, x.nameAm) }))} />
                    <SelectField label={c.roleInDept} name="role" options={[{ value: "lead", label: U.lead }, { value: "assistant", label: U.assistant }]} />
                  </FormDialog>
                ) : null
              }
            >
              {teachers.length === 0 ? <p className="text-sm text-muted-foreground">{U.noTeachers}</p> : null}
              <ul className="divide-y divide-border">
                {teachers.map((x) => (
                  <li key={x.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span><span className="font-medium">{pick(locale, x.name, x.nameAm)}</span> <span className="text-muted-foreground">· {roleLabel[x.role]}</span></span>
                    {canEdit && x.assignmentId ? (
                      <ConfirmAction action={endTeacherAction} fields={{ target: key, id: x.assignmentId }} title={`${U.endTeacher}: ${x.name}`} description={U.endTeacherBody} confirmLabel={U.endTeacher} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="icon" aria-label={`${U.endTeacher}: ${x.name}`}><UserMinus className="size-4 text-destructive" /></Button>} />
                    ) : null}
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}

          {kind === "abinet" ? (
            <Panel
              title={U.groups}
              actions={
                canEdit ? (
                  <FormDialog title={U.newAbinetGroup} action={saveUnitAction} submitLabel={t.common.create} trigger={<Button size="sm" variant="outline"><Plus className="size-4" /> {t.common.add}</Button>}>
                    <UnitFields t={t} kind="abinet_group" levelId={id} />
                  </FormDialog>
                ) : null
              }
            >
              {groups.length === 0 ? <p className="text-sm text-muted-foreground">-</p> : null}
              <ul className="divide-y divide-border">
                {groups.map((g) => (
                  <li key={g.id} className="py-2 text-sm">
                    <Link href={p(`/units/abinet_group/${g.id}`)} className="flex items-center justify-between font-medium hover:text-primary">
                      {pick(locale, g.name, g.nameAm)} {g.status === "archived" ? <Pill>{U.archived}</Pill> : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>
      </div>
    </>
  );
}
