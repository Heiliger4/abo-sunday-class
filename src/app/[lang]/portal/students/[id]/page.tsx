import { and, desc, eq, or, sql } from "drizzle-orm";
import { notFound, forbidden } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowRightLeft, Award as AwardIcon, CalendarCheck, LogOut, Pencil, UserCog } from "lucide-react";
import { CheckboxField, SelectField, TextField } from "@/components/portal/fields";
import { FormDialog } from "@/components/portal/forms";
import { ResetStudentPassword, StudentFields } from "@/components/portal/student-forms";
import { Detail, PageHeader, Panel, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { awardScope, studentNotices } from "@/domain/audience";
import { canRegister, loadProfile, placementHistory, studentAccess } from "@/domain/people";
import { finalResults } from "@/domain/results";
import { attendanceByPillar } from "@/domain/schedule";
import { managedUnits, targetKey, type Kind } from "@/domain/targets";
import { formatDate, pick, termLabel } from "@/i18n";
import { coursesForStudent, getCurrentYear } from "@/lib/access";
import { commonLabels } from "@/lib/form-labels";
import { portalPage } from "@/lib/page";
import { inScope, isCourseAdmin, isStaff } from "@/lib/permissions";
import { departmentRoleAction, endMembershipAction, placeStudentsAction, setStudentStatusAction, transferStudentAction, updateStudentAction } from "@/server/pillars";

/** Student 360: one student in all four pillars, cut down to what this viewer may see. */
export default async function StudentProfilePage({ params }: PageProps<"/[lang]/portal/students/[id]">) {
  const { t, locale, user, p } = await portalPage(isStaff);
  const { id } = await params;
  const s = await loadProfile(id).catch(() => null);
  if (!s) notFound();
  const see = await studentAccess(user, id);
  if (!see.basic) forbidden();
  const c = t.pillars;
  const P = c.profile360;
  const year = await getCurrentYear();
  const asCourseAdmin = see.course && isCourseAdmin(user);

  const [places, units, attendance, finals, awards, notices] = await Promise.all([
    placementHistory(id, see),
    managedUnits(user),
    year ? attendanceByPillar(id, year.startDate, year.endDate) : [],
    see.course && year ? finalResults(year.id, [id]) : new Map(),
    db.select().from(schema.award).where(and(eq(schema.award.studentId, id), eq(schema.award.status, "active"), or(awardScope(user), sql`false`))).orderBy(desc(schema.award.awardedOn)),
    user.grants.main ? coursesForStudent(id).then((cs) => studentNotices(id, cs.map((x) => x.id), 5)) : [],
  ]);
  // A subject teacher sees only the results of the courses they teach.
  const taught = asCourseAdmin || !see.course ? null : new Set((await db.select({ id: schema.course.id }).from(schema.course).where(eq(schema.course.teacherId, user.id))).map((x) => x.id));
  const final = finals.get(id) as { total: number; parts: { courseId: string; subject: string; subjectAm: string | null; term: string; percent: number }[] } | undefined;
  const parts = (final?.parts ?? []).filter((x) => !taught || taught.has(x.courseId));
  const seesPillar = { course: see.course, hymn: see.hymn, abinet: see.abinet, department: see.departments === "all" };
  const options = (kinds: Kind[], except?: string[]) => units.filter((u) => kinds.includes(u.kind) && !except?.includes(u.id)).map((u) => ({ value: targetKey(u), label: pick(locale, u.name, u.nameAm) }));
  const status = (v: string) => <Pill tone={v === "active" ? "green" : "muted"}>{c.membershipStatus[v]}</Pill>;
  const dates = (m: { startDate: string; endDate: string | null }) => `${formatDate(locale, m.startDate)} - ${m.endDate ? formatDate(locale, m.endDate) : ""}`;
  const isActive = s.status === "active";

  const leave = (kind: Kind, membershipId: string, name: string) => (
    <FormDialog
      title={`${P.leave}: ${name}`}
      description={P.leaveConfirm}
      action={endMembershipAction}
      submitLabel={P.leave}
      trigger={
        <Button variant="ghost" size="sm" aria-label={`${P.leave}: ${name}`}>
          <LogOut className="size-4 text-destructive" /> {P.leave}
        </Button>
      }
    >
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={membershipId} />
      <TextField label={c.note} name="note" hint={c.noteHint} />
    </FormDialog>
  );
  const place = (title: string, label: string, opts: { value: string; label: string }[], extra?: ReactNode) =>
    opts.length && isActive ? (
      <FormDialog title={title} action={placeStudentsAction} submitLabel={label} trigger={<Button variant="outline" size="sm"><ArrowRightLeft className="size-4" /> {label}</Button>}>
        <input type="hidden" name="studentIds" value={id} />
        <SelectField label={c.unit} name="target" options={opts} required />
        {extra}
        <TextField label={c.note} name="note" hint={c.noteHint} />
      </FormDialog>
    ) : null;

  const course = places.course.find((x) => x.e.status === "active" && x.e.academicYearId === year?.id) ?? places.course.find((x) => x.e.status === "active");
  const hymn = places.hymn.find((x) => x.m.status === "active");
  const abinet = places.abinet.find((x) => x.m.status === "active");
  const abinetName = (x: (typeof places.abinet)[number]) => [pick(locale, x.name, x.nameAm), x.group ? pick(locale, x.group, x.groupAm) : null].filter(Boolean).join(" · ");
  const courseName = (x: (typeof places.course)[number]) => `${pick(locale, x.level, x.levelAm).split(" (")[0]} · ${x.section}`;

  return (
    <>
      <PageHeader
        title={pick(locale, s.name, s.nameAm)}
        subtitle={locale === "am" ? s.name : (s.nameAm ?? undefined)}
        back={{ href: p("/students"), label: c.students.title }}
        actions={
          <>
            {canRegister(user) && asCourseAdmin ? (
              <>
                <FormDialog wide title={`${t.common.edit}: ${s.name}`} action={updateStudentAction} submitLabel={t.common.save} trigger={<Button variant="outline" size="sm"><Pencil className="size-4" /> {t.common.edit}</Button>}>
                  <input type="hidden" name="id" value={id} />
                  <StudentFields L={c.students} C={commonLabels(t)} v={s} />
                </FormDialog>
                <FormDialog title={c.students.changeStatus} description={c.students.statusHint} action={setStudentStatusAction} submitLabel={t.common.save} trigger={<Button variant="outline" size="sm"><UserCog className="size-4" /> {c.students.changeStatus}</Button>}>
                  <input type="hidden" name="id" value={id} />
                  <SelectField label={t.common.status} name="status" defaultValue={s.status} options={Object.entries(c.students.status).map(([value, label]) => ({ value, label }))} />
                </FormDialog>
              </>
            ) : null}
            {see.account && s.role === "student" ? <ResetStudentPassword id={id} name={s.name} L={c.students} C={commonLabels(t)} /> : null}
          </>
        }
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title={P.contact} actions={<Pill tone={isActive ? "green" : "muted"}>{c.students.status[s.status]}</Pill>}>
          <dl className="grid grid-cols-2 gap-4">
            <Detail label={c.code}><span className="font-mono">{s.code}</span></Detail>
            <Detail label={t.users.username}><span className="font-mono">{s.username}</span></Detail>
            <Detail label={c.students.joined}>{formatDate(locale, s.joinedOn)}</Detail>
            {see.contact ? (
              <>
                <Detail label={c.students.birthDate}>{s.birthDate ? formatDate(locale, s.birthDate) : null}</Detail>
                <Detail label={t.users.phone}>{s.phone ? <a href={`tel:${s.phone}`} className="underline">{s.phone}</a> : null}</Detail>
                <Detail label={c.students.guardian}>{[s.guardianName, s.guardianRelation].filter(Boolean).join(", ")}</Detail>
                <Detail label={c.students.guardianPhone}>{s.guardianPhone ? <a href={`tel:${s.guardianPhone}`} className="underline">{s.guardianPhone}</a> : null}</Detail>
              </>
            ) : null}
          </dl>
          {!see.contact ? <p className="mt-4 text-xs text-muted-foreground">{c.students.contactHidden}</p> : null}
        </Panel>

        {see.course ? (
          <PillarPanel title={c.pillar.course} current={course ? courseName(course) : null} since={course ? formatDate(locale, course.e.startDate) : null} c={c}
            actions={
              asCourseAdmin ? (
                course && inScope(user.grants.course, course.levelId) ? (
                  <>
                    <FormDialog title={P.transfer} action={transferStudentAction} submitLabel={P.transfer} trigger={<Button variant="outline" size="sm"><ArrowRightLeft className="size-4" /> {P.transfer}</Button>}>
                      <input type="hidden" name="enrollmentId" value={course.e.id} />
                      <SelectField label={P.toSection} name="sectionId" required options={units.filter((u) => u.kind === "section" && u.id !== course.e.sectionId).map((u) => ({ value: u.id, label: pick(locale, u.name, u.nameAm) }))} />
                      <TextField label={c.note} name="note" hint={c.noteHint} />
                    </FormDialog>
                    {leave("section", course.e.id, courseName(course))}
                  </>
                ) : !course ? place(c.pillar.course, P.place, options(["section"])) : null
              ) : null
            }
            history={places.course.map((x) => ({ id: x.e.id, name: `${courseName(x)} (${x.year})`, dates: dates(x.e), status: status(x.e.status), note: x.e.note }))}
          />
        ) : null}
        {see.hymn ? (
          <PillarPanel title={c.pillar.hymn} current={hymn ? pick(locale, hymn.name, hymn.nameAm) : null} since={hymn ? formatDate(locale, hymn.m.startDate) : null} c={c}
            actions={
              <>
                {place(c.pillar.hymn, hymn ? P.move : P.place, options(["hymn"], hymn ? [hymn.m.hymnGroupId] : []))}
                {hymn && inScope(user.grants.hymn, hymn.m.hymnGroupId) ? leave("hymn", hymn.m.id, hymn.name) : null}
              </>
            }
            history={places.hymn.map((x) => ({ id: x.m.id, name: pick(locale, x.name, x.nameAm), dates: dates(x.m), status: status(x.m.status), note: x.m.note }))}
          />
        ) : null}
        {see.abinet ? (
          <PillarPanel title={c.pillar.abinet} current={abinet ? abinetName(abinet) : null} since={abinet ? formatDate(locale, abinet.m.startDate) : null} c={c}
            actions={
              <>
                {place(c.pillar.abinet, abinet ? P.move : P.place, options(["abinet", "abinet_group"], abinet ? [abinet.m.abinetGroupId ?? abinet.m.abinetLevelId] : []), abinet ? <CheckboxField label={c.units.advance} name="advanced" /> : null)}
                {abinet && inScope(user.grants.abinet, abinet.m.abinetLevelId) ? leave("abinet", abinet.m.id, abinet.name) : null}
              </>
            }
            history={places.abinet.map((x) => ({ id: x.m.id, name: abinetName(x), dates: dates(x.m), status: status(x.m.status), note: x.m.note }))}
          />
        ) : null}
        {see.departments === "all" || see.departments.length || units.some((u) => u.kind === "department") ? (
          <Panel title={c.pillar.department} actions={place(c.pillar.department, t.common.add, options(["department"], places.departments.filter((d) => d.m.status === "active").map((d) => d.m.departmentId)))}>
            {places.departments.length === 0 ? <p className="text-sm text-muted-foreground">{user.grants.main ? c.none : c.notInYours}</p> : null}
            <ul className="divide-y divide-border">
              {places.departments.map((x) => (
                <li key={x.m.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span>
                    <span className="font-medium">{pick(locale, x.name, x.nameAm)}</span> · {c.deptRole[x.m.role]}
                    <span className="block text-xs text-muted-foreground">{dates(x.m)}{x.m.note ? ` · ${x.m.note}` : ""}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    {status(x.m.status)}
                    {x.m.status === "active" && inScope(user.grants.department, x.m.departmentId) ? (
                      <>
                        <FormDialog title={c.roleInDept} action={departmentRoleAction} submitLabel={t.common.save} trigger={<Button variant="ghost" size="icon" aria-label={c.roleInDept}><Pencil className="size-4" /></Button>}>
                          <input type="hidden" name="id" value={x.m.id} />
                          <SelectField label={c.roleInDept} name="role" defaultValue={x.m.role} options={Object.entries(c.deptRole).map(([value, label]) => ({ value, label }))} />
                        </FormDialog>
                        {leave("department", x.m.id, x.name)}
                      </>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}

        <Panel title={P.attendance} hint={c.rateFormula}>
          <ul className="space-y-3">
            {attendance.filter((a) => seesPillar[a.pillar]).map((a) => (
              <li key={a.pillar} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2"><CalendarCheck className="size-4 text-gold" /> {c.pillar[a.pillar]}</span>
                <span className="tabular-nums"><strong>{a.rate}%</strong> <span className="text-muted-foreground">({a.present + a.late} / {a.total})</span></span>
              </li>
            ))}
          </ul>
          {attendance.some((a) => seesPillar[a.pillar]) ? null : <p className="text-sm text-muted-foreground">{t.portal.empty.attendance}</p>}
        </Panel>
        {see.course ? (
          <Panel title={P.results} hint={P.draftNote} actions={final && !taught ? <Pill tone="primary">{final.total} / 100</Pill> : null}>
            {parts.length === 0 ? <p className="text-sm text-muted-foreground">{P.noResults}</p> : null}
            <ul className="space-y-2">
              {parts.map((x) => (
                <li key={`${x.courseId}${x.term}`} className="flex justify-between text-sm">
                  <span>{pick(locale, x.subject, x.subjectAm)} <span className="text-muted-foreground">· {termLabel(locale, x.term)}</span></span>
                  <span className="font-medium tabular-nums">{x.percent}</span>
                </li>
              ))}
            </ul>
            {parts.length && !taught ? <p className="mt-3 text-xs text-muted-foreground">{c.reports.finalFormula}</p> : null}
          </Panel>
        ) : null}
        {awards.length ? (
          <Panel title={P.awards}>
            <ul className="space-y-3">
              {awards.map((w) => (
                <li key={w.id} className="flex gap-3 text-sm">
                  <AwardIcon className="mt-0.5 size-4 shrink-0 text-gold" />
                  <span>
                    <span className="font-medium">{pick(locale, w.title, w.titleAm)}</span> · {c.award.categories[w.category]}
                    <span className="block text-muted-foreground">{pick(locale, w.reason, w.reasonAm)} · {formatDate(locale, w.awardedOn)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}
        {notices.length ? (
          <Panel title={P.notices}>
            <ul className="space-y-2 text-sm">
              {notices.map(({ a }) => (
                <li key={a.id} className="flex justify-between gap-3">
                  <span className="truncate font-medium">{pick(locale, a.titleEn, a.titleAm)}</span>
                  <span className="shrink-0 text-muted-foreground">{formatDate(locale, a.createdAt)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        ) : null}
      </div>
    </>
  );
}

function PillarPanel({ title, current, since, history, actions, c }: { title: string; current: string | null; since: string | null; history: { id: string; name: string; dates: string; status: ReactNode; note: string | null }[]; actions: ReactNode; c: Awaited<ReturnType<typeof portalPage>>["t"]["pillars"] }) {
  return (
    <Panel title={title} actions={actions}>
      <p className={current ? "font-heading text-2xl font-semibold" : "text-muted-foreground"}>{current ?? c.none}</p>
      {since ? <p className="text-sm text-muted-foreground">{c.since} {since}</p> : null}
      {history.length ? (
        <details className="mt-4 border-t border-border pt-3 text-sm" open={history.length > 1}>
          <summary className="cursor-pointer font-medium">{c.profile360.history} ({history.length})</summary>
          <ul className="mt-2 divide-y divide-border">
            {history.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 py-2">
                <span>
                  {h.name}
                  <span className="block text-xs text-muted-foreground">{h.dates}{h.note ? ` · ${h.note}` : ""}</span>
                </span>
                {h.status}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </Panel>
  );
}
