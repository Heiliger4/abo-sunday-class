import { Award } from "lucide-react";
import { EmptyState, PageHeader, Pill } from "@/components/portal/ui";
import { formatDate, pick, termLabel, word } from "@/i18n";
import { portalPage } from "@/lib/page";
import { studentOverview } from "@/lib/student-data";

export default async function StudentGrades() {
  const { t, locale, user } = await portalPage(["student"]);
  const { grades, allCourses } = await studentOverview(user.id);
  const course = new Map(allCourses.map((c) => [c.id, c]));
  const terms = [...new Map(grades.map((g) => [g.termId, `${termLabel(locale, g.termName)} · ${course.get(g.courseId)?.yearName ?? ""}`])).entries()];
  return (
    <>
      <PageHeader title={t.student.myGrades} />
      {grades.length === 0 ? <EmptyState title={t.portal.empty.grades} icon={<Award className="size-8" />} /> : null}
      {terms.map(([termId, termName]) => (
        <section key={termId} className="mb-10">
          <h2 className="mb-4 flex items-center gap-3 font-heading text-2xl font-semibold">
            {termName}
            <span className="gold-hairline h-px flex-1" />
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {grades
              .filter((g) => g.termId === termId)
              .map((g, i) => {
                const c = course.get(g.courseId);
                return (
                  <article
                    key={g.courseId}
                    className="card-sacred animate-in fade-in slide-in-from-bottom-3 fill-mode-both rounded-2xl border border-border bg-card p-5 shadow-sm"
                    style={{ animationDelay: `${i * 60}ms` }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-heading text-xl font-semibold">{pick(locale, c?.subjectName, c?.subjectNameAm)}</h3>
                        <p className="text-xs text-muted-foreground">
                          v{g.version} · {formatDate(locale, g.publishedAt)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-heading text-4xl leading-none font-semibold text-gold-gradient">{g.mine.letter}</p>
                        <p className="mt-1 text-sm font-medium tabular-nums">{g.mine.percent} / 100</p>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Pill tone={g.mine.passed ? "green" : "red"}>{g.mine.passed ? t.student.pass : t.student.fail}</Pill>
                      {g.mine.remark ? <span className="text-xs text-muted-foreground">{word(locale, g.mine.remark)}</span> : null}
                    </div>
                    {g.mine.breakdown.length ? (
                      <div className="mt-4 space-y-2.5 border-t border-border pt-4">
                        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{t.student.breakdown}</p>
                        {g.mine.breakdown.map((b) => (
                          <div key={b.category} title={`${pick(locale, b.category, b.categoryAm)}: ${b.percent}% (${b.weight}%)`}>
                            <div className="flex justify-between text-sm">
                              <span>
                                {pick(locale, b.category, b.categoryAm)} <span className="text-xs text-muted-foreground">· {b.weight}%</span>
                              </span>
                              <span className="font-medium tabular-nums">{b.points !== undefined ? `${b.points} / ${b.weight}` : `${b.percent}%`}</span>
                            </div>
                            <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                              <div className="h-full rounded-full bg-primary dark:bg-gold" style={{ width: `${Math.min(100, Math.max(0, b.percent))}%` }} />
                            </div>
                          </div>
                        ))}
                        <p className="text-xs text-muted-foreground">
                          {t.pillars.weights.formula} {g.mine.missing ? t.pillars.weights.missingShort.replace("{n}", String(g.mine.missing)) : null}
                        </p>
                      </div>
                    ) : null}
                  </article>
                );
              })}
          </div>
        </section>
      ))}
    </>
  );
}
