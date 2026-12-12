import { Pill } from "@/components/portal/ui";
import type { Dictionary } from "@/i18n";

/** Pure function of the given timestamp so lists and detail pages agree. */
export function quizState(q: { opensAt: Date | null; closesAt: Date | null }, a: { submittedAt: Date | null } | undefined, now: number) {
  if (a?.submittedAt) return "done" as const;
  if (q.closesAt && q.closesAt.getTime() < now) return "closed" as const;
  if (q.opensAt && q.opensAt.getTime() > now) return "notOpen" as const;
  return a ? ("inProgress" as const) : ("open" as const);
}

export function QuizStatus({
  t,
  q,
  a,
  now,
}: {
  t: Dictionary;
  now: number;
  q: { opensAt: Date | null; closesAt: Date | null };
  a?: { score: string | null; maxScore: string | null; submittedAt: Date | null };
}) {
  const s = quizState(q, a, now);
  if (s === "done") return <Pill tone="green">{Number(a!.score)}/{Number(a!.maxScore)}</Pill>;
  if (s === "closed") return <Pill tone="red">{t.student.quizClosed}</Pill>;
  if (s === "notOpen") return <Pill>{t.student.quizNotOpen}</Pill>;
  return <Pill tone="gold">{s === "inProgress" ? t.student.continueQuiz : t.student.startQuiz}</Pill>;
}
