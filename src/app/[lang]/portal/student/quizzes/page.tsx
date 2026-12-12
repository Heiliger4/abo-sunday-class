import Link from "next/link";
import { HelpCircle, Timer } from "lucide-react";
import { QuizStatus } from "@/components/portal/quiz-status";
import { EmptyState, PageHeader } from "@/components/portal/ui";
import { formatDateTime, pick } from "@/i18n";
import { portalPage } from "@/lib/page";
import { studentOverview } from "@/lib/student-data";

export default async function StudentQuizzes() {
  const { t, locale, user, p, now } = await portalPage(["student"]);
  const { quizzes, attemptBy, courses } = await studentOverview(user.id);
  const course = new Map(courses.map((c) => [c.id, c]));
  return (
    <>
      <PageHeader title={t.portal.sidebar.exams} />
      {quizzes.length === 0 ? <EmptyState title={t.common.noResults} /> : null}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {quizzes.map((q, i) => {
          const c = course.get(q.courseId);
          return (
            <Link
              key={q.id}
              href={p(`/student/quizzes/${q.id}`)}
              className="card-sacred group animate-in fade-in slide-in-from-bottom-3 fill-mode-both rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="flex items-start justify-between gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary dark:text-gold">
                  <HelpCircle className="size-5" />
                </span>
                <QuizStatus t={t} q={q} a={attemptBy.get(q.id)} now={now} />
              </div>
              <h3 className="mt-4 font-heading text-xl font-semibold">{q.title}</h3>
              <p className="text-sm text-muted-foreground">{pick(locale, c?.subjectName, c?.subjectNameAm)}</p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {q.closesAt ? <span>{t.teacher.closes}: {formatDateTime(locale, q.closesAt)}</span> : null}
                {q.timeLimitMinutes ? (
                  <span className="inline-flex items-center gap-1">
                    <Timer className="size-3.5" /> {q.timeLimitMinutes} {t.common.minutes}
                  </span>
                ) : null}
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
