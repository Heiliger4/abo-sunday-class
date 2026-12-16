import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { CheckCircle2, Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { SelectField, TextAreaField, TextField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog, InlineAction } from "@/components/portal/forms";
import { EmptyState, PageHeader, Panel, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { formatDateTime, toAddisInput } from "@/i18n";
import { rosterForSection } from "@/lib/access";
import { portalPage, requireTeachingCourse } from "@/lib/page";
import { isCourseAdmin, isTeacher } from "@/lib/permissions";
import { addQuestionAction, deleteQuestionAction, deleteQuizAction, saveQuizAction, toggleQuizAction } from "@/server/teacher";

export default async function QuizEditor({ params }: PageProps<"/[lang]/portal/teacher/courses/[id]/quizzes/[qid]">) {
  const { t, locale, user, p } = await portalPage((u) => isTeacher(u) || isCourseAdmin(u));
  const { id, qid } = await params;
  const course = await requireTeachingCourse(user, id);
  if (!/^[0-9a-f-]{36}$/i.test(qid)) notFound();
  const [q] = await db.select().from(schema.quiz).where(and(eq(schema.quiz.id, qid), eq(schema.quiz.courseId, id)));
  if (!q) notFound();
  const [questions, attempts, roster, assessments] = await Promise.all([
    db.select().from(schema.quizQuestion).where(eq(schema.quizQuestion.quizId, qid)).orderBy(asc(schema.quizQuestion.sortOrder)),
    db.select().from(schema.quizAttempt).where(eq(schema.quizAttempt.quizId, qid)),
    rosterForSection(course.sectionId),
    db.select({ id: schema.assessment.id, name: schema.assessment.name }).from(schema.assessment).where(eq(schema.assessment.courseId, id)),
  ]);
  const total = questions.reduce((a, x) => a + Number(x.points), 0);
  const attemptBy = new Map(attempts.map((a) => [a.studentId, a]));
  const typeLabel = { single: t.teacher.qSingle, multiple: t.teacher.qMultiple, true_false: t.teacher.qTrueFalse, short: t.teacher.qShort };
  return (
    <>
      <PageHeader
        back={{ href: p(`/teacher/courses/${id}?tab=quizzes`), label: t.teacher.quizzes }}
        title={q.title}
        subtitle={`${questions.length} ${t.teacher.questions} · ${total} ${t.teacher.points}${q.timeLimitMinutes ? ` · ${q.timeLimitMinutes} ${t.common.minutes}` : ""}`}
        actions={
          <>
            <InlineAction action={toggleQuizAction} fields={{ id: q.id }} variant={q.published ? "outline" : "default"} size="default">
              {q.published ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              {q.published ? t.teacher.unpublish : t.teacher.publish}
            </InlineAction>
            <FormDialog title={t.common.edit} action={saveQuizAction} submitLabel={t.common.save} trigger={<Button variant="outline"><Pencil className="size-4" /></Button>}>
              <input type="hidden" name="id" value={q.id} />
              <input type="hidden" name="courseId" value={id} />
              <TextField label={t.common.title} name="title" defaultValue={q.title} required />
              <TextAreaField label={t.common.description} name="description" defaultValue={q.description ?? ""} rows={3} />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <TextField label={t.teacher.opens} name="opensAt" type="datetime-local" defaultValue={toAddisInput(q.opensAt)} />
                <TextField label={t.teacher.closes} name="closesAt" type="datetime-local" defaultValue={toAddisInput(q.closesAt)} />
                <TextField label={t.teacher.timeLimit} name="timeLimitMinutes" type="number" min={1} defaultValue={q.timeLimitMinutes ?? ""} />
                <SelectField label={t.teacher.linkToGradebook} name="assessmentId" placeholder={t.common.none} defaultValue={q.assessmentId ?? ""} options={assessments.map((x) => ({ value: x.id, label: x.name }))} />
              </div>
            </FormDialog>
            <ConfirmAction action={deleteQuizAction} fields={{ id: q.id }} title={t.common.confirmDelete} description={q.title} confirmLabel={t.common.delete} cancelLabel={t.common.cancel} trigger={<Button variant="outline" className="text-destructive"><Trash2 className="size-4" /></Button>} />
          </>
        }
      />
      <div className="mb-4 flex flex-wrap gap-2 text-xs">
        {q.published ? <Pill tone="green">{t.common.published}</Pill> : <Pill>{t.common.draft}</Pill>}
        {q.opensAt ? <Pill>{t.teacher.opens}: {formatDateTime(locale, q.opensAt)}</Pill> : null}
        {q.closesAt ? <Pill>{t.teacher.closes}: {formatDateTime(locale, q.closesAt)}</Pill> : null}
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel
          title={t.teacher.questions}
          actions={
            <FormDialog wide title={t.teacher.addQuestion} action={addQuestionAction} submitLabel={t.common.add} trigger={<Button size="sm"><Plus className="size-4" />{t.teacher.addQuestion}</Button>}>
              <input type="hidden" name="quizId" value={q.id} />
              <TextAreaField label={t.teacher.prompt} name="prompt" rows={3} required />
              <div className="grid grid-cols-2 gap-3">
                <SelectField label={t.teacher.qType} name="type" defaultValue="single" options={Object.entries(typeLabel).map(([value, label]) => ({ value, label }))} />
                <TextField label={t.teacher.points} name="points" type="number" min={0.5} step="0.5" defaultValue={1} required />
              </div>
              <TextAreaField label={t.teacher.options} name="options" rows={4} placeholder={"Option 1\nOption 2\nOption 3"} />
              <TextField label={t.teacher.correct} name="correct" required hint={t.teacher.correctHelp} placeholder="1" />
            </FormDialog>
          }
        >
          {questions.length === 0 ? <EmptyState title={t.teacher.addQuestion} /> : null}
          <ol className="space-y-4">
            {questions.map((qq, i) => (
              <li key={qq.id} className="rounded-xl border border-border p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">
                    <span className="mr-2 text-muted-foreground">{i + 1}.</span>
                    {qq.prompt}
                  </p>
                  <div className="flex shrink-0 items-center gap-1">
                    <Pill>{typeLabel[qq.type]}</Pill>
                    <Pill tone="gold">{Number(qq.points)}</Pill>
                    <ConfirmAction action={deleteQuestionAction} fields={{ id: qq.id }} title={t.common.confirmDelete} confirmLabel={t.common.delete} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="icon" aria-label={t.common.delete}><Trash2 className="size-4 text-destructive" /></Button>} />
                  </div>
                </div>
                {qq.type === "short" ? (
                  <p className="mt-2 text-sm text-liturgical-green">✓ {(qq.correct as string[]).join(" | ")}</p>
                ) : (
                  <ul className="mt-2 space-y-1 text-sm">
                    {qq.options.map((o, oi) => (
                      <li key={oi} className={(qq.correct as number[]).includes(oi) ? "flex items-center gap-1.5 font-medium text-liturgical-green" : "pl-5 text-muted-foreground"}>
                        {(qq.correct as number[]).includes(oi) ? <CheckCircle2 className="size-3.5" /> : null}
                        {oi + 1}. {o}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </Panel>
        <Panel title={`${t.teacher.attempts} (${attempts.filter((a) => a.submittedAt).length}/${roster.length})`} bodyClassName="p-0">
          <ul className="divide-y divide-border">
            {roster.map((s) => {
              const at = attemptBy.get(s.id);
              return (
                <li key={s.id} className="flex items-center justify-between px-5 py-2.5 text-sm">
                  <span>{s.name}</span>
                  {at?.submittedAt ? (
                    <Pill tone="green">
                      {Number(at.score)} / {Number(at.maxScore)}
                    </Pill>
                  ) : at ? (
                    <Pill tone="gold">…</Pill>
                  ) : (
                    <Pill>-</Pill>
                  )}
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </>
  );
}
