import Link from "next/link";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { Plus, Scale, Send, Trash2 } from "lucide-react";
import { SelectField, TextField } from "@/components/portal/fields";
import { ActionForm, ConfirmAction, FormDialog, SubmitButton } from "@/components/portal/forms";
import { EmptyState, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { formatDateTime, pick, termLabel } from "@/i18n";
import { rosterForSection, termsForYear, type CourseInfo } from "@/lib/access";
import { computeResults } from "@/lib/grading";
import { inScope } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { deleteAssessmentAction, publishGradesAction, saveAssessmentAction, saveCourseWeightsAction, saveMarksAction } from "@/server/teacher";
import type { Ctx } from "./types";

export async function GradebookTab({ ctx: { t, locale, user, p }, course, termParam }: { ctx: Ctx; course: CourseInfo; termParam?: string }) {
  const terms = await termsForYear(course.academicYearId);
  if (!terms.length) return <EmptyState title={t.academic.newTerm} />;
  const term = terms.find((x) => x.id === termParam) ?? terms[0];
  const [roster, categories, assessments, pub, own] = await Promise.all([
    rosterForSection(course.sectionId),
    db.select().from(schema.assessmentCategory).orderBy(asc(schema.assessmentCategory.sortOrder)),
    db
      .select()
      .from(schema.assessment)
      .where(and(eq(schema.assessment.courseId, course.id), eq(schema.assessment.termId, term.id)))
      .orderBy(asc(schema.assessment.createdAt)),
    db
      .select()
      .from(schema.gradePublication)
      .where(and(eq(schema.gradePublication.courseId, course.id), eq(schema.gradePublication.termId, term.id)))
      .orderBy(desc(schema.gradePublication.version))
      .limit(1),
    db.select().from(schema.courseWeight).where(eq(schema.courseWeight.courseId, course.id)),
  ]);
  const catOrder = new Map(categories.map((c, i) => [c.id, i]));
  assessments.sort((a, b) => (catOrder.get(a.categoryId) ?? 0) - (catOrder.get(b.categoryId) ?? 0));
  const catName = new Map(categories.map((c) => [c.id, pick(locale, c.name, c.nameAm)]));
  const marks = assessments.length
    ? await db.select().from(schema.mark).where(inArray(schema.mark.assessmentId, assessments.map((a) => a.id)))
    : [];
  const markMap = new Map(marks.map((m) => [`${m.assessmentId}:${m.studentId}`, m.score === null ? "" : String(Number(m.score))]));
  const { rows, usedWeight, missing } = await computeResults(course.id, term.id, roster.map((r) => ({ id: r.id, name: r.name })));
  const result = new Map(rows.map((r) => [r.studentId, r]));
  const canPublish = inScope(user.grants.course, course.levelId);
  const W = t.pillars.weights;
  const ownWeight = new Map(own.map((w) => [w.categoryId, w.weight]));
  const weightOf = (c: (typeof categories)[number]) => Number(ownWeight.get(c.id) ?? c.weight);
  const latest = pub[0];
  const base = p(`/teacher/courses/${course.id}?tab=gradebook`);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-lg border border-border bg-card p-1">
          {terms.map((tm) => (
            <Link
              key={tm.id}
              href={`${base}&term=${tm.id}`}
              scroll={false}
              className={cn("rounded-md px-3 py-1.5 text-sm", tm.id === term.id ? "bg-secondary font-medium" : "text-muted-foreground hover:bg-muted")}
            >
              {termLabel(locale, tm.name)}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {latest ? (
            <Pill tone="green">
              {t.teacher.publishedVersion} v{latest.version} · {formatDateTime(locale, latest.publishedAt)}
            </Pill>
          ) : (
            <Pill>{t.teacher.notPublished}</Pill>
          )}
          <FormDialog
            title={t.teacher.newAssessment}
            action={saveAssessmentAction}
            submitLabel={t.common.create}
            trigger={<Button variant="outline"><Plus className="size-4" />{t.teacher.newAssessment}</Button>}
          >
            <input type="hidden" name="courseId" value={course.id} />
            <input type="hidden" name="termId" value={term.id} />
            <SelectField
              label={t.grading.category}
              name="categoryId"
              required
              options={categories.map((c) => ({ value: c.id, label: `${pick(locale, c.name, c.nameAm)} (${weightOf(c)}%)` }))}
            />
            <TextField label={t.common.name} name="name" required placeholder="Quiz 1" />
            <div className="grid grid-cols-2 gap-3">
              <TextField label={t.grading.maxMarks} name="maxMarks" type="number" min={1} step="0.5" defaultValue={10} required />
              <TextField label={t.common.date} name="heldOn" type="date" />
            </div>
          </FormDialog>
          <FormDialog title={W.title} description={W.hint} action={saveCourseWeightsAction} submitLabel={t.common.save} trigger={<Button variant="outline"><Scale className="size-4" />{t.grading.weight}</Button>}>
            <input type="hidden" name="courseId" value={course.id} />
            {categories.map((c) => (
              <TextField key={c.id} label={pick(locale, c.name, c.nameAm)} name={`w:${c.id}`} type="number" min={0} max={100} step="0.5" required defaultValue={weightOf(c)} />
            ))}
          </FormDialog>
          {canPublish && assessments.length && usedWeight === 100 ? (
            <ConfirmAction
              action={publishGradesAction}
              fields={{ courseId: course.id, termId: term.id }}
              title={latest ? t.teacher.republish : t.teacher.publishGrades}
              description={`${missing ? `${W.missing.replace("{n}", String(missing))} ` : ""}${t.teacher.publishConfirm}`}
              confirmLabel={t.teacher.publish}
              cancelLabel={t.common.cancel}
              destructive={false}
              trigger={<Button><Send className="size-4" />{latest ? t.teacher.republish : t.teacher.publishGrades}</Button>}
            />
          ) : null}
        </div>
      </div>

      {assessments.length ? (
        <p role={usedWeight === 100 ? undefined : "alert"} className={cn("rounded-lg border p-3 text-sm", usedWeight === 100 ? "border-border bg-card" : "border-gold bg-gold/10")}>
          <strong>{W.inUse.replace("{n}", String(usedWeight))}</strong> {usedWeight === 100 ? (missing ? W.missing.replace("{n}", String(missing)) : W.formula) : W.blocked}
          {canPublish ? null : ` ${W.adminPublishes}`}
        </p>
      ) : null}

      {roster.length === 0 ? (
        <EmptyState title={t.common.noResults} />
      ) : assessments.length === 0 ? (
        <EmptyState title={t.teacher.newAssessment} />
      ) : (
        <ActionForm action={saveMarksAction} className="space-y-3">
          <input type="hidden" name="courseId" value={course.id} />
          <input type="hidden" name="termId" value={term.id} />
          <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-muted/50 text-left">
                  <th className="sticky left-0 z-10 min-w-44 bg-muted px-3 py-2 font-medium">{t.common.name}</th>
                  {assessments.map((a) => (
                    <th key={a.id} className="min-w-28 px-2 py-2 align-bottom font-medium">
                      <span className="block text-[11px] font-normal text-muted-foreground">{catName.get(a.categoryId)}</span>
                      <span className="flex items-center gap-1">
                        {a.name}
                        <ConfirmAction
                          action={deleteAssessmentAction}
                          fields={{ id: a.id }}
                          title={t.common.confirmDelete}
                          description={a.name}
                          confirmLabel={t.common.delete}
                          cancelLabel={t.common.cancel}
                          trigger={
                            <button type="button" className="text-muted-foreground hover:text-destructive" aria-label={t.common.delete}>
                              <Trash2 className="size-3" />
                            </button>
                          }
                        />
                      </span>
                      <span className="block text-[11px] font-normal text-muted-foreground">/ {Number(a.maxMarks)}</span>
                    </th>
                  ))}
                  <th className="min-w-20 bg-primary/5 px-3 py-2 text-right font-medium">%</th>
                  <th className="min-w-16 bg-primary/5 px-3 py-2 text-center font-medium">{t.student.letter}</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((s) => {
                  const r = result.get(s.id);
                  return (
                    <tr key={s.id} className="border-t border-border hover:bg-muted/30">
                      <td className="sticky left-0 z-10 bg-card px-3 py-1.5 font-medium">{s.name}</td>
                      {assessments.map((a) => (
                        <td key={a.id} className="px-2 py-1">
                          <input
                            name={`m:${a.id}:${s.id}`}
                            defaultValue={markMap.get(`${a.id}:${s.id}`) ?? ""}
                            inputMode="decimal"
                            type="number"
                            min={0}
                            max={Number(a.maxMarks)}
                            step="0.25"
                            aria-label={`${s.name} · ${a.name}`}
                            className="h-8 w-20 rounded-md border border-input bg-transparent px-2 text-right tabular-nums outline-none focus:border-ring focus:ring-2 focus:ring-ring/40"
                          />
                        </td>
                      ))}
                      <td className="bg-primary/5 px-3 text-right font-semibold tabular-nums" title={r?.breakdown.map((b) => `${b.category}: ${b.points} / ${b.weight}`).join("\n")}>
                        {r?.percent ?? 0}
                        {r?.missing ? <span className="block text-[11px] font-normal text-muted-foreground">{W.missingShort.replace("{n}", String(r.missing))}</span> : null}
                      </td>
                      <td className="bg-primary/5 px-3 text-center">
                        <Pill tone={r?.passed ? "green" : "red"}>{r?.letter ?? "-"}</Pill>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {latest ? <TextField label={W.reason} name="reason" hint={W.reasonHint} maxLength={500} /> : null}
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">{t.teacher.computed}: {t.grading.snapshotNote}</p>
            <SubmitButton pendingLabel={t.common.saving}>{t.teacher.saveMarks}</SubmitButton>
          </div>
        </ActionForm>
      )}
    </div>
  );
}
