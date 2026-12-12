import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { CheckCircle2, Lock, Play, Timer, XCircle } from "lucide-react";
import { InlineAction } from "@/components/portal/forms";
import { QuizRunner } from "@/components/portal/quiz-runner";
import { quizState } from "@/components/portal/quiz-status";
import { PageHeader, Panel } from "@/components/portal/ui";
import { db, schema } from "@/db";
import { formatDateTime, pick } from "@/i18n";
import { portalPage, requireEnrolledCourse } from "@/lib/page";
import { cn } from "@/lib/utils";
import { startQuizAction, submitQuizAction } from "@/server/student";

export default async function StudentQuiz({ params }: PageProps<"/[lang]/portal/student/quizzes/[id]">) {
  const { t, locale, user, p, now } = await portalPage(["student"]);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [q] = await db
    .select()
    .from(schema.quiz)
    .where(and(eq(schema.quiz.id, id), eq(schema.quiz.published, true)));
  if (!q) notFound();
  const course = await requireEnrolledCourse(user, q.courseId);
  const [[attempt], questions] = await Promise.all([
    db
      .select()
      .from(schema.quizAttempt)
      .where(and(eq(schema.quizAttempt.quizId, id), eq(schema.quizAttempt.studentId, user.id))),
    db.select().from(schema.quizQuestion).where(eq(schema.quizQuestion.quizId, id)).orderBy(asc(schema.quizQuestion.sortOrder)),
  ]);
  const state = quizState(q, attempt, now);
  const totalPts = questions.reduce((a, x) => a + Number(x.points), 0);
  const deadline = attempt && q.timeLimitMinutes ? attempt.startedAt.getTime() + q.timeLimitMinutes * 60_000 : null;
  // Answer keys are revealed only once the quiz window has closed for everyone.
  const reveal = state === "done" && !!q.closesAt && q.closesAt.getTime() < now;

  return (
    <>
      <PageHeader
        back={{ href: p(`/student/courses/${course.id}`), label: pick(locale, course.subjectName, course.subjectNameAm) }}
        title={q.title}
        subtitle={[
          `${questions.length} ${t.teacher.questions}`,
          `${totalPts} ${t.student.pointsShort}`,
          q.timeLimitMinutes ? `${q.timeLimitMinutes} ${t.common.minutes}` : null,
          q.closesAt ? `${t.teacher.closes}: ${formatDateTime(locale, q.closesAt)}` : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      />
      {q.description ? <p className="mb-6 max-w-3xl whitespace-pre-line text-muted-foreground">{q.description}</p> : null}

      {state === "notOpen" || state === "closed" ? (
        <Panel className="mx-auto max-w-lg text-center">
          <Lock className="mx-auto size-10 text-gold" />
          <p className="mt-3 font-heading text-2xl">{state === "closed" ? t.student.quizClosed : t.student.quizNotOpen}</p>
          {state === "notOpen" && q.opensAt ? <p className="mt-1 text-sm text-muted-foreground">{t.teacher.opens}: {formatDateTime(locale, q.opensAt)}</p> : null}
        </Panel>
      ) : null}

      {state === "open" ? (
        <Panel className="mx-auto max-w-lg text-center">
          <span className="glow mx-auto grid size-16 place-items-center rounded-full bg-primary/10 text-primary dark:text-gold">
            <Play className="size-7" />
          </span>
          {q.timeLimitMinutes ? (
            <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Timer className="size-4" /> {t.student.timedNote}
            </p>
          ) : null}
          <InlineAction action={startQuizAction} fields={{ quizId: q.id }} className="mt-5" size="lg" variant="default">
            {t.student.startQuiz}
          </InlineAction>
        </Panel>
      ) : null}

      {state === "inProgress" ? (
        <div className="mx-auto max-w-3xl">
          <QuizRunner
            action={submitQuizAction}
            quizId={q.id}
            deadline={deadline}
            questions={questions.map((x) => ({ id: x.id, prompt: x.prompt, type: x.type, options: x.options, points: Number(x.points) }))}
            labels={{
              submit: t.student.submitQuiz,
              submitting: t.common.saving,
              timeLeft: t.student.timeLeft,
              timeUp: t.student.timeUp,
              question: t.student.question,
              pts: t.student.pointsShort,
              selectAll: t.student.selectAll,
              trueLabel: t.student.trueLabel,
              falseLabel: t.student.falseLabel,
              confirm: t.common.confirm,
            }}
          />
        </div>
      ) : null}

      {state === "done" && attempt ? (
        <div className="mx-auto max-w-3xl space-y-5">
          <Panel className="border-gold/40 text-center">
            <p className="text-sm tracking-wide text-muted-foreground uppercase">{t.student.yourScore}</p>
            <p className="mt-1 font-heading text-6xl font-semibold text-gold-gradient">
              {Number(attempt.score)}
              <span className="text-3xl text-muted-foreground">/{Number(attempt.maxScore)}</span>
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {t.student.submittedOn}: {formatDateTime(locale, attempt.submittedAt!)}
            </p>
            {!reveal ? <p className="mt-3 text-xs text-muted-foreground">{t.student.reviewLater}</p> : null}
          </Panel>
          {questions.map((x, i) => {
            const given = attempt.answers[x.id] ?? [];
            const label = (n: number) => (x.type === "true_false" ? (n === 0 ? t.student.trueLabel : t.student.falseLabel) : x.options[n]);
            const mine = x.type === "short" ? String(given[0] ?? "-") : given.map((g) => label(Number(g))).join(", ") || "-";
            const ok =
              x.type === "short"
                ? (x.correct as string[]).some((c) => c.trim().toLowerCase() === String(given[0] ?? "").trim().toLowerCase() && given[0])
                : given.length === x.correct.length && given.every((g) => (x.correct as number[]).includes(Number(g)));
            return (
              <div key={x.id} className={cn("rounded-2xl border bg-card p-5", reveal ? (ok ? "border-emerald-500/40" : "border-destructive/40") : "border-border")}>
                <div className="flex items-start gap-3">
                  {reveal ? ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" /> : <XCircle className="mt-0.5 size-5 shrink-0 text-destructive" /> : <span className="font-heading text-lg text-gold">{i + 1}.</span>}
                  <div className="min-w-0">
                    <p className="font-medium">{x.prompt}</p>
                    <p className="mt-2 text-sm">
                      <span className="text-muted-foreground">{t.student.yourAnswer}:</span> {mine}
                    </p>
                    {reveal && !ok ? (
                      <p className="mt-1 text-sm">
                        <span className="text-muted-foreground">{t.student.correctAnswer}:</span>{" "}
                        {x.type === "short" ? (x.correct as string[]).join(" / ") : (x.correct as number[]).map(label).join(", ")}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </>
  );
}
