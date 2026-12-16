import Link from "next/link";
import { and, asc, desc, eq } from "drizzle-orm";
import { CheckCircle2, ClipboardList, FileText, HelpCircle, Link2, Megaphone, MonitorPlay } from "lucide-react";
import { LiteYouTube } from "@/components/lite-youtube";
import { QuizStatus } from "@/components/portal/quiz-status";
import { EmptyState, PageHeader, Panel, Pill } from "@/components/portal/ui";
import { db, schema } from "@/db";
import { formatDate, formatDateTime, pick } from "@/i18n";
import { portalPage, requireEnrolledCourse } from "@/lib/page";
import { parseYouTubeId } from "@/lib/youtube";

export default async function StudentCourse({ params }: PageProps<"/[lang]/portal/student/courses/[id]">) {
  const { t, locale, user, p, now } = await portalPage(["student"]);
  const { id } = await params;
  const course = await requireEnrolledCourse(user, id);
  const [materials, assignments, subs, quizzes, attempts, news] = await Promise.all([
    db
      .select()
      .from(schema.material)
      .where(and(eq(schema.material.courseId, id), eq(schema.material.published, true)))
      .orderBy(asc(schema.material.topic), asc(schema.material.sortOrder), asc(schema.material.createdAt)),
    db
      .select()
      .from(schema.assignment)
      .where(and(eq(schema.assignment.courseId, id), eq(schema.assignment.published, true)))
      .orderBy(asc(schema.assignment.dueAt)),
    db
      .select({ assignmentId: schema.submission.assignmentId, score: schema.submission.score, gradedAt: schema.submission.gradedAt })
      .from(schema.submission)
      .where(eq(schema.submission.studentId, user.id)),
    db
      .select()
      .from(schema.quiz)
      .where(and(eq(schema.quiz.courseId, id), eq(schema.quiz.published, true)))
      .orderBy(asc(schema.quiz.opensAt)),
    db
      .select({ quizId: schema.quizAttempt.quizId, score: schema.quizAttempt.score, maxScore: schema.quizAttempt.maxScore, submittedAt: schema.quizAttempt.submittedAt })
      .from(schema.quizAttempt)
      .where(eq(schema.quizAttempt.studentId, user.id)),
    db.select().from(schema.announcement).where(eq(schema.announcement.courseId, id)).orderBy(desc(schema.announcement.createdAt)).limit(5),
  ]);
  const sub = new Map(subs.map((s) => [s.assignmentId, s]));
  const att = new Map(attempts.map((a) => [a.quizId, a]));
  const topics = [...new Set(materials.map((m) => m.topic))];

  return (
    <>
      <PageHeader
        back={{ href: p("/student/courses"), label: t.student.myCourses }}
        title={pick(locale, course.subjectName, course.subjectNameAm)}
        subtitle={`${pick(locale, course.levelName, course.levelNameAm)} · ${course.sectionName}${course.teacherName ? ` · ${t.student.teacher}: ${pick(locale, course.teacherName, course.teacherNameAm)}` : ""}`}
      />

      {news.length ? (
        <div className="mb-6 space-y-3">
          {news.map((n) => (
            <div key={n.id} className="flex gap-3 rounded-2xl border border-gold/30 bg-gold/5 p-4">
              <Megaphone className="mt-0.5 size-5 shrink-0 text-gold" />
              <div>
                <p className="font-medium">{pick(locale, n.titleEn, n.titleAm)}</p>
                <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">{pick(locale, n.bodyEn, n.bodyAm)}</p>
                <p className="mt-1 text-xs text-muted-foreground">{formatDate(locale, n.createdAt)}</p>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          <h2 className="font-heading text-2xl font-semibold">{t.teacher.materials}</h2>
          {materials.length === 0 ? <EmptyState title={t.common.noResults} /> : null}
          {topics.map((topic) => (
            <Panel key={topic} title={topic} bodyClassName="p-0">
              <ul className="divide-y divide-border">
                {materials
                  .filter((m) => m.topic === topic)
                  .map((m) => {
                    const yt = m.kind === "video" ? parseYouTubeId(m.url) : null;
                    const Icon = m.kind === "file" ? FileText : m.kind === "video" ? MonitorPlay : Link2;
                    const href = m.kind === "file" ? `/api/files/${m.filePath}` : (m.url ?? "#");
                    return (
                      <li key={m.id} className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary dark:text-gold">
                            <Icon className="size-5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            {yt ? (
                              <p className="font-medium">{m.title}</p>
                            ) : (
                              <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">
                                {m.title}
                              </a>
                            )}
                            {m.description ? <p className="text-sm text-muted-foreground">{m.description}</p> : null}
                          </div>
                        </div>
                        {yt ? <LiteYouTube id={yt} title={m.title} className="mt-3" /> : null}
                      </li>
                    );
                  })}
              </ul>
            </Panel>
          ))}
        </div>

        <div className="space-y-6">
          <Panel title={<span className="flex items-center gap-2"><ClipboardList className="size-4 text-gold" />{t.teacher.assignments}</span>} bodyClassName="p-0">
            {assignments.length === 0 ? <p className="p-5 text-sm text-muted-foreground">{t.portal.empty.assignments}</p> : null}
            <ul className="divide-y divide-border">
              {assignments.map((a) => {
                const s = sub.get(a.id);
                return (
                  <li key={a.id}>
                    <Link href={p(`/student/assignments/${a.id}`)} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-muted/50">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{a.title}</span>
                        <span className="text-xs text-muted-foreground">{a.dueAt ? `${t.teacher.due}: ${formatDateTime(locale, a.dueAt)}` : ""}</span>
                      </span>
                      {s?.gradedAt ? (
                        <Pill tone="green">{Number(s.score)}/{Number(a.maxScore)}</Pill>
                      ) : s ? (
                        <Pill tone="primary"><CheckCircle2 className="size-3" />{t.teacher.submitted}</Pill>
                      ) : a.dueAt && a.dueAt.getTime() < now ? (
                        <Pill tone="red">{t.student.overdue}</Pill>
                      ) : (
                        <Pill>{t.teacher.notSubmitted}</Pill>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Panel>
          <Panel title={<span className="flex items-center gap-2"><HelpCircle className="size-4 text-gold" />{t.teacher.quizzes}</span>} bodyClassName="p-0">
            {quizzes.length === 0 ? <p className="p-5 text-sm text-muted-foreground">{t.common.noResults}</p> : null}
            <ul className="divide-y divide-border">
              {quizzes.map((q) => {
                const a = att.get(q.id);
                return (
                  <li key={q.id}>
                    <Link href={p(`/student/quizzes/${q.id}`)} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-muted/50">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{q.title}</span>
                        <span className="text-xs text-muted-foreground">
                          {q.closesAt ? `${t.teacher.closes}: ${formatDateTime(locale, q.closesAt)}` : ""}
                        </span>
                      </span>
                      <QuizStatus t={t} q={q} a={a} now={now} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  );
}

