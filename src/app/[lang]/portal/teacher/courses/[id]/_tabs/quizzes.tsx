import Link from "next/link";
import { count, desc, eq, inArray } from "drizzle-orm";
import { ChevronRight, FileQuestion, Plus } from "lucide-react";
import { SelectField, TextAreaField, TextField } from "@/components/portal/fields";
import { FormDialog } from "@/components/portal/forms";
import { EmptyState, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { formatDateTime } from "@/i18n";
import type { CourseInfo } from "@/lib/access";
import { saveQuizAction } from "@/server/teacher";
import type { Ctx } from "./types";

export async function QuizzesTab({ ctx: { t, locale, p }, course }: { ctx: Ctx; course: CourseInfo }) {
  const [quizzes, assessments] = await Promise.all([
    db.select().from(schema.quiz).where(eq(schema.quiz.courseId, course.id)).orderBy(desc(schema.quiz.createdAt)),
    db.select({ id: schema.assessment.id, name: schema.assessment.name }).from(schema.assessment).where(eq(schema.assessment.courseId, course.id)),
  ]);
  const ids = quizzes.map((q) => q.id);
  const [qCounts, aCounts] = ids.length
    ? await Promise.all([
        db.select({ id: schema.quizQuestion.quizId, n: count() }).from(schema.quizQuestion).where(inArray(schema.quizQuestion.quizId, ids)).groupBy(schema.quizQuestion.quizId),
        db.select({ id: schema.quizAttempt.quizId, n: count() }).from(schema.quizAttempt).where(inArray(schema.quizAttempt.quizId, ids)).groupBy(schema.quizAttempt.quizId),
      ])
    : [[], []];
  const qBy = new Map(qCounts.map((c) => [c.id, c.n]));
  const aBy = new Map(aCounts.map((c) => [c.id, c.n]));
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <FormDialog title={t.teacher.newQuiz} action={saveQuizAction} submitLabel={t.common.create} trigger={<Button><Plus className="size-4" />{t.teacher.newQuiz}</Button>}>
          <input type="hidden" name="courseId" value={course.id} />
          <TextField label={t.common.title} name="title" required />
          <TextAreaField label={t.common.description} name="description" rows={3} />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField label={t.teacher.opens} name="opensAt" type="datetime-local" />
            <TextField label={t.teacher.closes} name="closesAt" type="datetime-local" />
            <TextField label={t.teacher.timeLimit} name="timeLimitMinutes" type="number" min={1} />
            <SelectField label={t.teacher.linkToGradebook} name="assessmentId" placeholder={t.common.none} options={assessments.map((x) => ({ value: x.id, label: x.name }))} />
          </div>
        </FormDialog>
      </div>
      {quizzes.length === 0 ? <EmptyState title={t.common.noResults} icon={<FileQuestion className="size-8" />} /> : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {quizzes.map((q) => (
          <Link
            key={q.id}
            href={p(`/teacher/courses/${course.id}/quizzes/${q.id}`)}
            className="card-sacred group flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary dark:text-gold">
              <FileQuestion className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-heading text-lg font-semibold">{q.title}</p>
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                {q.published ? <Pill tone="green">{t.common.published}</Pill> : <Pill>{t.common.draft}</Pill>}
                <span>
                  {qBy.get(q.id) ?? 0} {t.teacher.questions} · {aBy.get(q.id) ?? 0} {t.teacher.attempts}
                </span>
                {q.closesAt ? <span>· {formatDateTime(locale, q.closesAt)}</span> : null}
              </p>
            </div>
            <ChevronRight className="size-5 text-muted-foreground transition group-hover:translate-x-1" />
          </Link>
        ))}
      </div>
    </div>
  );
}
