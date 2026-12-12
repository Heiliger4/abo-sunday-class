"use client";
import { CheckCircle2, Circle, PlayCircle } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { LiteYouTube } from "@/components/lite-youtube";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

type Lesson = { id: string; title: string; summary: string | null; videoId: string | null; duration: string | null };

export function LessonPlayer({
  lessons,
  completed,
  canTrack,
  toggleAction,
  labels,
}: {
  lessons: Lesson[];
  completed: string[];
  canTrack: boolean;
  toggleAction: (lessonId: string, done: boolean) => Promise<void>;
  labels: { lesson: string; markComplete: string; completed: string; progress: string; play: string };
}) {
  const [index, setIndex] = useState(0);
  const [done, setDone] = useOptimistic(new Set(completed), (state, action: { id: string; done: boolean }) => {
    const next = new Set(state);
    if (action.done) next.add(action.id);
    else next.delete(action.id);
    return next;
  });
  const [, startTransition] = useTransition();
  const current = lessons[index];
  if (!current) return null;
  const pct = lessons.length ? Math.round((done.size / lessons.length) * 100) : 0;

  const toggle = (id: string) => {
    const next = !done.has(id);
    startTransition(async () => {
      setDone({ id, done: next });
      await toggleAction(id, next);
    });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div>
        {current.videoId ? (
          <LiteYouTube key={current.id} id={current.videoId} title={current.title} playLabel={labels.play} className="shadow-2xl ring-1 ring-gold/30" />
        ) : null}
        <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase dark:text-gold">
              {labels.lesson} {index + 1}
            </p>
            <h2 className="mt-1 font-heading text-3xl font-semibold">{current.title}</h2>
          </div>
          {canTrack ? (
            <button
              type="button"
              onClick={() => toggle(current.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-md border px-4 py-2 text-sm font-medium transition",
                done.has(current.id)
                  ? "border-liturgical-green/40 bg-liturgical-green/10 text-liturgical-green"
                  : "border-border hover:border-gold",
              )}
            >
              {done.has(current.id) ? <CheckCircle2 className="size-4" /> : <Circle className="size-4" />}
              {done.has(current.id) ? labels.completed : labels.markComplete}
            </button>
          ) : null}
        </div>
        {current.summary ? <p className="mt-4 leading-relaxed whitespace-pre-line text-muted-foreground">{current.summary}</p> : null}
      </div>
      <aside className="h-fit rounded-3xl border border-border bg-card p-4 shadow-sm lg:sticky lg:top-24">
        {canTrack ? (
          <div className="px-2 pt-1 pb-4">
            <div className="flex justify-between text-sm">
              <span className="font-medium">{labels.progress}</span>
              <span className="text-muted-foreground">{pct}%</span>
            </div>
            <Progress value={pct} className="mt-2" />
          </div>
        ) : null}
        <ol className="max-h-[60vh] space-y-1 overflow-y-auto">
          {lessons.map((l, i) => (
            <li key={l.id}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-2xl p-3 text-left transition",
                  i === index ? "bg-primary text-primary-foreground" : "hover:bg-muted",
                )}
              >
                {done.has(l.id) ? (
                  <CheckCircle2 className={cn("mt-0.5 size-5 shrink-0", i === index ? "text-gold" : "text-liturgical-green")} />
                ) : (
                  <PlayCircle className={cn("mt-0.5 size-5 shrink-0", i === index ? "text-gold" : "text-muted-foreground")} />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-sm leading-snug font-medium">
                    {i + 1}. {l.title}
                  </span>
                  {l.duration ? <span className="mt-0.5 block text-xs opacity-70">{l.duration}</span> : null}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
