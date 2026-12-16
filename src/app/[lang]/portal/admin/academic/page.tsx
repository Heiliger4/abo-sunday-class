import Link from "next/link";
import { asc, count, eq } from "drizzle-orm";
import { Archive, CalendarRange, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog, InlineAction } from "@/components/portal/forms";
import { EmptyState, PageHeader, Panel, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { db, schema } from "@/db";
import { listTeachers } from "@/domain/people";
import { formatDate, pick, termLabel } from "@/i18n";
import { portalPage } from "@/lib/page";
import { inScope, isCourseAdmin, isFullCourseAdmin } from "@/lib/permissions";
import { archiveUnitAction } from "@/server/pillars";
import {
  closeYearAction,
  deleteLevelAction,
  deleteSectionAction,
  deleteTermAction,
  deleteYearAction,
  saveLevelAction,
  saveSectionAction,
  saveTermAction,
  saveYearAction,
  setCurrentYearAction,
} from "@/server/admin";

export default async function AcademicPage() {
  const { t, locale, user, p } = await portalPage(isCourseAdmin);
  const [years, terms, levels, sections, teachers, enrollCounts] = await Promise.all([
    db.select().from(schema.academicYear).orderBy(asc(schema.academicYear.startDate)),
    db.select().from(schema.term).orderBy(asc(schema.term.sortOrder)),
    db.select().from(schema.level).orderBy(asc(schema.level.sortOrder)),
    db.select().from(schema.section).orderBy(asc(schema.section.name)),
    listTeachers(),
    db.select({ sectionId: schema.enrollment.sectionId, n: count() }).from(schema.enrollment).where(eq(schema.enrollment.status, "active")).groupBy(schema.enrollment.sectionId),
  ]);
  const current = years.find((y) => y.isCurrent) ?? years.at(-1);
  const enrolled = new Map(enrollCounts.map((e) => [e.sectionId, e.n]));
  const teacherName = new Map(teachers.map((x) => [x.id, pick(locale, x.name, x.nameAm)]));
  const yearOpts = years.map((y) => ({ value: y.id, label: y.name }));
  const full = isFullCourseAdmin(user);
  const mine = levels.filter((l) => inScope(user.grants.course, l.id));
  // New classes belong to grades 1 to 12; older levels are kept for their history only.
  const levelOpts = mine.filter((l) => l.gradeNumber).map((l) => ({ value: l.id, label: pick(locale, l.name, l.nameAm) }));
  const teacherOpts = teachers.map((x) => ({ value: x.id, label: pick(locale, x.name, x.nameAm) }));
  const del = { confirmLabel: t.common.delete, cancelLabel: t.common.cancel, title: t.common.confirmDelete };

  const yearForm = (y?: (typeof years)[number]) => (
    <>
      {y ? <input type="hidden" name="id" value={y.id} /> : null}
      <TextField label={t.common.name} name="name" defaultValue={y?.name} placeholder="2026/27" required />
      <div className="grid grid-cols-2 gap-3">
        <TextField label={t.academic.start} name="startDate" type="date" defaultValue={y?.startDate} required />
        <TextField label={t.academic.end} name="endDate" type="date" defaultValue={y?.endDate} required />
      </div>
      <CheckboxField label={t.academic.current} name="isCurrent" defaultChecked={y?.isCurrent ?? years.length === 0} />
    </>
  );
  const sectionForm = (s?: (typeof sections)[number]) => (
    <>
      {s ? <input type="hidden" name="id" value={s.id} /> : null}
      <TextField label={t.common.name} name="name" defaultValue={s?.name} placeholder="A" required />
      <SelectField label={t.academic.year} name="academicYearId" options={yearOpts} defaultValue={s?.academicYearId ?? current?.id} required />
      <SelectField label={t.academic.level} name="levelId" options={s && !levelOpts.some((o) => o.value === s.levelId) ? [{ value: s.levelId, label: levels.find((l) => l.id === s.levelId)?.name ?? "" }, ...levelOpts] : levelOpts} defaultValue={s?.levelId} required />
      <SelectField label={t.academic.homeroom} name="homeroomTeacherId" options={teacherOpts} placeholder={t.academic.unassigned} defaultValue={s?.homeroomTeacherId ?? ""} />
      <TextField label={t.academic.capacity} name="capacity" type="number" min={1} defaultValue={s?.capacity ?? ""} />
    </>
  );
  const levelForm = (l?: (typeof levels)[number]) => (
    <>
      {l ? <input type="hidden" name="id" value={l.id} /> : null}
      <TextField label={`${t.common.name} (${t.common.english})`} name="name" defaultValue={l?.name} required />
      <TextField label={`${t.common.name} (${t.common.amharic})`} name="nameAm" defaultValue={l?.nameAm ?? ""} />
      <TextAreaField label={t.common.description} name="description" defaultValue={l?.description ?? ""} rows={2} />
      <TextField label={t.pillars.academic.gradeNumber} name="gradeNumber" type="number" min={1} max={12} defaultValue={l?.gradeNumber ?? ""} />
      <TextField label={t.academic.order} name="sortOrder" type="number" defaultValue={l?.sortOrder ?? levels.length + 1} />
    </>
  );

  return (
    <>
      <PageHeader title={t.academic.title} subtitle={t.academic.subtitle} />
      <Tabs defaultValue="sections">
        <TabsList className="mb-4">
          <TabsTrigger value="sections">{t.academic.sections}</TabsTrigger>
          {full ? <TabsTrigger value="years">{t.academic.years}</TabsTrigger> : null}
          {full ? <TabsTrigger value="levels">{t.academic.levels}</TabsTrigger> : null}
        </TabsList>

        <TabsContent value="years" className="space-y-4">
          <div className="flex justify-end">
            <FormDialog title={t.academic.newYear} action={saveYearAction} submitLabel={t.common.create} trigger={<Button><Plus className="size-4" />{t.academic.newYear}</Button>}>
              {yearForm()}
            </FormDialog>
          </div>
          {years.length === 0 ? <EmptyState title={t.common.noResults} /> : null}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {years.map((y) => (
              <Panel
                key={y.id}
                title={
                  <span className="flex items-center gap-2">
                    <CalendarRange className="size-5 text-gold" /> {y.name} {y.isCurrent ? <Pill tone="gold"><Star className="size-3" />{t.academic.current}</Pill> : null} {y.closedAt ? <Pill>{t.pillars.academic.closed}</Pill> : null}
                  </span>
                }
                actions={
                  <>
                    {!y.closedAt || user.grants.main ? (
                      <ConfirmAction
                        action={closeYearAction}
                        fields={{ id: y.id, close: y.closedAt ? "false" : "true" }}
                        title={`${y.closedAt ? t.pillars.academic.reopenYear : t.pillars.academic.closeYear}: ${y.name}`}
                        description={t.pillars.promotion.closeBody}
                        confirmLabel={y.closedAt ? t.pillars.academic.reopenYear : t.pillars.academic.closeYear}
                        cancelLabel={t.common.cancel}
                        trigger={<Button variant="ghost" size="sm">{y.closedAt ? t.pillars.academic.reopenYear : t.pillars.academic.closeYear}</Button>}
                      />
                    ) : null}
                    {!y.isCurrent ? (
                      <InlineAction action={setCurrentYearAction} fields={{ id: y.id }} variant="ghost">
                        {t.academic.makeCurrent}
                      </InlineAction>
                    ) : null}
                    <FormDialog title={y.name} action={saveYearAction} submitLabel={t.common.save} trigger={<Button variant="ghost" size="icon" aria-label={t.common.edit}><Pencil className="size-4" /></Button>}>
                      {yearForm(y)}
                    </FormDialog>
                    <ConfirmAction action={deleteYearAction} fields={{ id: y.id }} {...del} description={y.name} trigger={<Button variant="ghost" size="icon" aria-label={t.common.delete}><Trash2 className="size-4 text-destructive" /></Button>} />
                  </>
                }
              >
                <p className="text-sm text-muted-foreground">
                  {formatDate(locale, y.startDate)} - {formatDate(locale, y.endDate)}
                </p>
                <div className="mt-4 flex items-center justify-between">
                  <h3 className="font-medium">{t.academic.terms}</h3>
                  <FormDialog title={t.academic.newTerm} action={saveTermAction} submitLabel={t.common.create} trigger={<Button variant="outline" size="sm"><Plus className="size-3.5" />{t.academic.newTerm}</Button>}>
                    <input type="hidden" name="academicYearId" value={y.id} />
                    <TextField label={t.common.name} name="name" required placeholder="Term 1" />
                    <div className="grid grid-cols-2 gap-3">
                      <TextField label={t.academic.start} name="startDate" type="date" />
                      <TextField label={t.academic.end} name="endDate" type="date" />
                    </div>
                    <TextField label={t.academic.order} name="sortOrder" type="number" defaultValue={terms.filter((x) => x.academicYearId === y.id).length + 1} />
                  </FormDialog>
                </div>
                <ul className="mt-2 divide-y divide-border">
                  {terms
                    .filter((x) => x.academicYearId === y.id)
                    .map((tm) => (
                      <li key={tm.id} className="flex items-center justify-between py-2 text-sm">
                        <span>
                          {termLabel(locale, tm.name)}{" "}
                          <span className="text-muted-foreground">
                            {tm.startDate ? `· ${formatDate(locale, tm.startDate)} - ${formatDate(locale, tm.endDate)}` : ""}
                          </span>
                        </span>
                        <ConfirmAction action={deleteTermAction} fields={{ id: tm.id }} {...del} description={tm.name} trigger={<Button variant="ghost" size="icon" aria-label={t.common.delete}><Trash2 className="size-3.5 text-destructive" /></Button>} />
                      </li>
                    ))}
                </ul>
              </Panel>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="levels" className="space-y-4">
          <div className="flex justify-end">
            <FormDialog title={t.academic.newLevel} action={saveLevelAction} submitLabel={t.common.create} trigger={<Button><Plus className="size-4" />{t.academic.newLevel}</Button>}>
              {levelForm()}
            </FormDialog>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {levels.map((l) => (
              <div key={l.id} className="card-sacred flex items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
                <div>
                  <p className="font-heading text-lg font-semibold">{l.name}</p>
                  {l.nameAm ? <p className="text-sm text-muted-foreground">{l.nameAm}</p> : null}
                  {l.gradeNumber ? null : <Pill tone="gold">{t.pillars.academic.legacy}</Pill>}
                  <p className="mt-1 text-xs text-muted-foreground">
                    {sections.filter((s) => s.levelId === l.id && s.academicYearId === current?.id).length} {t.academic.sections}
                  </p>
                </div>
                <div className="flex">
                  <FormDialog title={l.name} action={saveLevelAction} submitLabel={t.common.save} trigger={<Button variant="ghost" size="icon" aria-label={t.common.edit}><Pencil className="size-4" /></Button>}>
                    {levelForm(l)}
                  </FormDialog>
                  <ConfirmAction action={deleteLevelAction} fields={{ id: l.id }} {...del} description={l.name} trigger={<Button variant="ghost" size="icon" aria-label={t.common.delete}><Trash2 className="size-4 text-destructive" /></Button>} />
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="sections" className="space-y-4">
          <div className="flex justify-end">
            {years.length && levelOpts.length ? (
              <FormDialog title={t.academic.newSection} action={saveSectionAction} submitLabel={t.common.create} trigger={<Button><Plus className="size-4" />{t.academic.newSection}</Button>}>
                {sectionForm()}
              </FormDialog>
            ) : null}
          </div>
          {mine.map((l) => {
            const list = sections.filter((s) => s.levelId === l.id && s.academicYearId === current?.id);
            if (!list.length) return null;
            return (
              <Panel key={l.id} title={pick(locale, l.name, l.nameAm)} bodyClassName="p-0">
                <ul className="divide-y divide-border">
                  {list.map((s) => (
                    <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                      <div>
                        <p className="font-medium">
                          <Link href={p(`/units/section/${s.id}`)} className="underline decoration-gold/50 underline-offset-4 hover:text-primary">{t.academic.section} {s.name}</Link>{" "}
                          {s.archivedAt ? <Pill>{t.pillars.academic.archived}</Pill> : null}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {t.academic.homeroom}: {s.homeroomTeacherId ? teacherName.get(s.homeroomTeacherId) : t.academic.unassigned}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Pill tone="primary">
                          {enrolled.get(s.id) ?? 0}
                          {s.capacity ? ` / ${s.capacity}` : ""} {t.academic.enrolled}
                        </Pill>
                        <FormDialog title={`${t.academic.section} ${s.name}`} action={saveSectionAction} submitLabel={t.common.save} trigger={<Button variant="ghost" size="icon" aria-label={t.common.edit}><Pencil className="size-4" /></Button>}>
                          {sectionForm(s)}
                        </FormDialog>
                        {enrolled.get(s.id) ? null : s.archivedAt ? (
                          <InlineAction action={archiveUnitAction} fields={{ target: `section:${s.id}`, archived: "false" }} variant="ghost">{t.pillars.units.restore}</InlineAction>
                        ) : (
                          <ConfirmAction action={archiveUnitAction} fields={{ target: `section:${s.id}`, archived: "true" }} title={`${t.pillars.academic.archiveSection}: ${s.name}`} description={t.pillars.units.archiveBody} confirmLabel={t.pillars.units.archive} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="icon" aria-label={t.pillars.academic.archiveSection}><Archive className="size-4" /></Button>} />
                        )}
                        <ConfirmAction action={deleteSectionAction} fields={{ id: s.id }} {...del} description={s.name} trigger={<Button variant="ghost" size="icon" aria-label={t.common.delete}><Trash2 className="size-4 text-destructive" /></Button>} />
                      </div>
                    </li>
                  ))}
                </ul>
              </Panel>
            );
          })}
          {sections.filter((s) => s.academicYearId === current?.id).length === 0 ? <EmptyState title={t.common.noResults} /> : null}
        </TabsContent>
      </Tabs>
    </>
  );
}
