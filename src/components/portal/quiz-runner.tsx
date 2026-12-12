"use client";
import { AlarmClock } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ActionForm, SubmitButton } from "@/components/portal/forms";
import type { FormAction } from "@/components/portal/forms";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type RunnerQuestion = { id: string; prompt: string; type: "single" | "multiple" | "true_false" | "short"; options: string[]; points: number };

/** Renders questions without answer keys; auto-submits when the server-given deadline passes. */
export function QuizRunner({
  action,
  quizId,
  questions,
  deadline,
  labels,
}: {
  action: FormAction;
  quizId: string;
  questions: RunnerQuestion[];
  deadline: number | null;
  labels: { submit: string; submitting: string; timeLeft: string; timeUp: string; question: string; pts: string; selectAll: string; trueLabel: string; falseLabel: string; confirm: string };
}) {
  const form = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState<number | null>(null);
  const fired = useRef(false);

  useEffect(() => {
    if (!deadline) return;
    const tick = () => {
      const ms = Math.max(0, deadline - Date.now());
      setLeft(ms);
      if (ms === 0 && !fired.current) {
        fired.current = true;
        form.current?.closest("form")?.requestSubmit();
      }
    };
    const first = setTimeout(tick, 0);
    const h = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(h);
    };
  }, [deadline]);

  const mm = left === null ? 0 : Math.floor(left / 60000);
  const ss = left === null ? 0 : Math.floor((left % 60000) / 1000);
  const urgent = left !== null && left < 60_000;

  return (
    <ActionForm action={action} className="space-y-5">
      <div ref={form} />
      <input type="hidden" name="quizId" value={quizId} />
      {deadline ? (
        <div
          role="timer"
          aria-live={urgent ? "assertive" : "off"}
          className={cn(
            "sticky top-16 z-10 ml-auto flex w-fit items-center gap-2 rounded-md border bg-card/90 px-4 py-2 font-mono text-sm font-semibold shadow-sm backdrop-blur",
            urgent ? "animate-pulse border-destructive text-destructive" : "border-gold/40 text-gold",
          )}
        >
          <AlarmClock className="size-4" />
          {left === 0 ? labels.timeUp : left === null ? `${labels.timeLeft} --:--` : `${labels.timeLeft} ${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`}
        </div>
      ) : null}
      {questions.map((q, i) => (
        <fieldset
          key={q.id}
          className="animate-in fade-in slide-in-from-bottom-2 fill-mode-both rounded-2xl border border-border bg-card p-5 shadow-sm"
          style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
        >
          <legend className="sr-only">
            {labels.question} {i + 1}
          </legend>
          <div className="flex items-start justify-between gap-4">
            <p className="font-medium leading-relaxed">
              <span className="mr-2 font-heading text-lg text-gold">{i + 1}.</span>
              {q.prompt}
            </p>
            <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {q.points} {labels.pts}
            </span>
          </div>
          {q.type === "multiple" ? <p className="mt-1 text-xs text-muted-foreground">{labels.selectAll}</p> : null}
          <div className="mt-4 grid gap-2">
            {q.type === "short" ? (
              <Input name={`q:${q.id}`} maxLength={500} autoComplete="off" aria-label={`${labels.question} ${i + 1}`} />
            ) : (
              q.options.map((o, oi) => (
                <label
                  key={oi}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-border px-4 py-3 transition-colors hover:border-gold/50 hover:bg-muted/50 has-[:checked]:border-primary has-[:checked]:bg-primary/5 dark:has-[:checked]:border-gold dark:has-[:checked]:bg-gold/10"
                >
                  <input
                    type={q.type === "multiple" ? "checkbox" : "radio"}
                    name={q.type === "multiple" ? `q:${q.id}[]` : `q:${q.id}`}
                    value={oi}
                    className="size-4 accent-[var(--primary)]"
                  />
                  <span>{q.type === "true_false" ? (oi === 0 ? labels.trueLabel : labels.falseLabel) : o}</span>
                </label>
              ))
            )}
          </div>
        </fieldset>
      ))}
      <SubmitButton pendingLabel={labels.submitting} className="w-full sm:w-auto" size="lg">
        {labels.submit}
      </SubmitButton>
    </ActionForm>
  );
}
