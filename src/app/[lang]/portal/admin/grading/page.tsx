import { asc, desc } from "drizzle-orm";
import { Info, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { CheckboxField, TextAreaField, TextField } from "@/components/portal/fields";
import { ActionForm, ConfirmAction, FormDialog, InlineAction, SubmitButton } from "@/components/portal/forms";
import { PageHeader, Panel, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { db, schema } from "@/db";
import { pick, word } from "@/i18n";
import { portalPage } from "@/lib/page";
import { isFullCourseAdmin } from "@/lib/permissions";
import { getSiteSettings } from "@/lib/site";
import {
  deleteCategoryAction,
  deleteScaleAction,
  saveCategoryAction,
  saveScaleAction,
  saveSettingsAction,
  setDefaultScaleAction,
} from "@/server/admin";

export default async function GradingPage() {
  const { t, locale, user } = await portalPage(isFullCourseAdmin);
  const [cats, scales, bands, settings] = await Promise.all([
    db.select().from(schema.assessmentCategory).orderBy(asc(schema.assessmentCategory.sortOrder)),
    db.select().from(schema.gradingScale).orderBy(desc(schema.gradingScale.isDefault), asc(schema.gradingScale.createdAt)),
    db.select().from(schema.gradeBand).orderBy(desc(schema.gradeBand.minPercent)),
    getSiteSettings(),
  ]);
  const totalWeight = cats.reduce((a, c) => a + Number(c.weight), 0);
  const catForm = (c?: (typeof cats)[number]) => (
    <>
      {c ? <input type="hidden" name="id" value={c.id} /> : null}
      <div className="grid grid-cols-2 gap-3">
        <TextField label={`${t.common.name} (${t.common.english})`} name="name" defaultValue={c?.name} required />
        <TextField label={`${t.common.name} (${t.common.amharic})`} name="nameAm" defaultValue={c?.nameAm ?? ""} />
        <TextField label={t.grading.weight} name="weight" type="number" step="0.5" min={0} max={100} defaultValue={c ? Number(c.weight) : ""} required />
        <TextField label={t.grading.expected} name="expectedCount" type="number" min={0} defaultValue={c?.expectedCount ?? 1} required />
        <TextField label={t.grading.maxMarks} name="defaultMaxMarks" type="number" step="0.5" min={1} defaultValue={c ? Number(c.defaultMaxMarks) : 100} required />
        <TextField label={t.academic.order} name="sortOrder" type="number" defaultValue={c?.sortOrder ?? cats.length + 1} />
      </div>
    </>
  );
  const scaleForm = (s?: (typeof scales)[number]) => (
    <>
      {s ? <input type="hidden" name="id" value={s.id} /> : null}
      <div className="grid grid-cols-2 gap-3">
        <TextField label={t.common.name} name="name" defaultValue={s?.name} required />
        <TextField label={t.grading.passing} name="passingPercent" type="number" step="0.5" min={0} max={100} defaultValue={s ? Number(s.passingPercent) : 50} required />
      </div>
      <TextAreaField
        label={t.grading.bands}
        name="bands"
        rows={6}
        required
        className="font-mono"
        hint={`${t.grading.label} ${t.grading.minPercent} ${t.grading.remark} · e.g. "A 90 Excellent"`}
        defaultValue={
          s
            ? bands
                .filter((b) => b.scaleId === s.id)
                .map((b) => `${b.label} ${Number(b.minPercent)} ${b.remark ?? ""}`.trim())
                .join("\n")
            : "A 90 Excellent\nB 80 Very good\nC 65 Good\nD 50 Satisfactory\nF 0 Needs improvement"
        }
      />
    </>
  );
  return (
    <>
      <PageHeader title={t.grading.title} subtitle={t.grading.subtitle} />
      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-gold/40 bg-gold/10 p-4 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-gold" />
        {t.grading.snapshotNote}
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Panel
          title={t.grading.categories}
          actions={
            <FormDialog title={t.grading.category} action={saveCategoryAction} submitLabel={t.common.create} trigger={<Button size="sm"><Plus className="size-4" />{t.common.add}</Button>}>
              {catForm()}
            </FormDialog>
          }
          bodyClassName="p-0"
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t.grading.category}</TableHead>
                <TableHead className="text-right">{t.grading.weight}</TableHead>
                <TableHead className="text-right">{t.grading.expected}</TableHead>
                <TableHead className="text-right">{t.grading.maxMarks}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {cats.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{pick(locale, c.name, c.nameAm)}</TableCell>
                  <TableCell className="text-right tabular-nums">{Number(c.weight)}%</TableCell>
                  <TableCell className="text-right tabular-nums">{c.expectedCount}</TableCell>
                  <TableCell className="text-right tabular-nums">{Number(c.defaultMaxMarks)}</TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <FormDialog title={c.name} action={saveCategoryAction} submitLabel={t.common.save} trigger={<Button variant="ghost" size="icon" aria-label={t.common.edit}><Pencil className="size-4" /></Button>}>
                      {catForm(c)}
                    </FormDialog>
                    <ConfirmAction action={deleteCategoryAction} fields={{ id: c.id }} title={t.common.confirmDelete} description={c.name} confirmLabel={t.common.delete} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="icon" aria-label={t.common.delete}><Trash2 className="size-4 text-destructive" /></Button>} />
                  </TableCell>
                </TableRow>
              ))}
              <TableRow className="bg-muted/40 font-semibold">
                <TableCell>{t.grading.weightTotal}</TableCell>
                <TableCell className="text-right">
                  <Pill tone={Math.abs(totalWeight - 100) < 0.01 ? "green" : "red"}>{totalWeight}%</Pill>
                </TableCell>
                <TableCell colSpan={3} className="text-xs font-normal text-destructive">
                  {Math.abs(totalWeight - 100) < 0.01 ? "" : t.grading.weightWarning}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </Panel>

        <div className="space-y-6">
          <Panel
            title={t.grading.scales}
            actions={
              <FormDialog title={t.grading.newScale} action={saveScaleAction} submitLabel={t.common.create} trigger={<Button size="sm"><Plus className="size-4" />{t.grading.newScale}</Button>}>
                {scaleForm()}
              </FormDialog>
            }
          >
            <div className="space-y-4">
              {scales.map((s) => (
                <div key={s.id} className="rounded-xl border border-border p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-heading text-lg font-semibold">
                      {s.name}{" "}
                      {s.isDefault ? (
                        <Pill tone="gold">
                          <Star className="size-3" /> {t.grading.default}
                        </Pill>
                      ) : null}
                    </p>
                    <div className="flex items-center">
                      {!s.isDefault ? (
                        <InlineAction action={setDefaultScaleAction} fields={{ id: s.id }} variant="ghost">
                          {t.grading.makeDefault}
                        </InlineAction>
                      ) : null}
                      <FormDialog title={s.name} action={saveScaleAction} submitLabel={t.common.save} trigger={<Button variant="ghost" size="icon" aria-label={t.common.edit}><Pencil className="size-4" /></Button>}>
                        {scaleForm(s)}
                      </FormDialog>
                      {!s.isDefault ? (
                        <ConfirmAction action={deleteScaleAction} fields={{ id: s.id }} title={t.common.confirmDelete} description={s.name} confirmLabel={t.common.delete} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="icon" aria-label={t.common.delete}><Trash2 className="size-4 text-destructive" /></Button>} />
                      ) : null}
                    </div>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t.grading.passing}: <strong>{Number(s.passingPercent)}%</strong>
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {bands
                      .filter((b) => b.scaleId === s.id)
                      .map((b) => (
                        <span key={b.id} className="rounded-lg border border-border bg-muted/40 px-3 py-1.5 text-sm">
                          <strong className="font-heading text-base">{b.label}</strong> ≥ {Number(b.minPercent)}%
                          {b.remark ? <span className="text-muted-foreground"> · {word(locale, b.remark)}</span> : null}
                        </span>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </Panel>
          {user.grants.main ? (
            <Panel title={t.pillars.rules.title}>
              <ActionForm action={saveSettingsAction} className="space-y-4">
                <input type="hidden" name="__rules" value="1" />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <TextField label={t.pillars.rules.minResult} name="promotionMinResult" type="number" min={0} max={100} required defaultValue={settings.promotionMinResult} />
                  <TextField label={t.pillars.rules.minAttendance} name="promotionMinAttendance" type="number" min={0} max={100} required defaultValue={settings.promotionMinAttendance} />
                </div>
                <CheckboxField label={t.pillars.rules.blockConflicts} hint={t.pillars.rules.blockConflictsHint} name="blockScheduleConflicts" defaultChecked={settings.blockScheduleConflicts} />
                <CheckboxField label={t.pillars.rules.showcasePublic} hint={t.pillars.rules.showcasePublicHint} name="showcasePublic" defaultChecked={settings.showcasePublic} />
                <SubmitButton>{t.common.save}</SubmitButton>
              </ActionForm>
            </Panel>
          ) : null}
        </div>
      </div>
    </>
  );
}
