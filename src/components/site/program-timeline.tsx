"use client";
import { useEffect, useId, useState } from "react";
import { ChevronDown, Clock, Image as ImageIcon, User } from "lucide-react";
import type { ProgramStep } from "@/db/schema";
import { cn } from "@/lib/utils";

const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
/** Minutes past midnight and today's date, in Addis Ababa (UTC+3, no DST). */
function addisNow() {
  const d = new Date(Date.now() + 3 * 3600_000);
  return { date: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

type Status = "done" | "now" | "next" | "later";

/**
 * A vertical timeline of a day's steps. On the programme's own day it marks
 * what is happening now and what comes next, refreshing every half minute.
 * A step with content (lyrics, a reading, an image) opens from its "Content" link,
 * one at a time.
 */
export function ProgramTimeline({
  date,
  steps,
  am,
  labels,
}: {
  date: string;
  steps: ProgramStep[];
  am: boolean;
  labels: { now: string; nextUp: string; done: string; lead: string; content: string; hideContent: string };
}) {
  const uid = useId();
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [clock, setClock] = useState<{ date: string; min: number } | null>(null);
  useEffect(() => {
    const tick = () => setClock(addisNow());
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const live = clock?.date === date;
  const statuses: Status[] = steps.map(() => "later");
  if (live && clock) {
    let nextSet = false;
    steps.forEach((s, i) => {
      const start = toMin(s.start);
      const end = s.end ? toMin(s.end) : steps[i + 1] ? toMin(steps[i + 1].start) : start + 60;
      if (clock.min >= end) statuses[i] = "done";
      else if (clock.min >= start) statuses[i] = "now";
      else if (!nextSet) {
        statuses[i] = "next";
        nextSet = true;
      }
    });
  } else if (clock && clock.date > date) {
    statuses.fill("done");
  }

  return (
    <ol className="relative">
      {steps.map((s, i) => {
        const st = statuses[i];
        const title = am && s.titleAm ? s.titleAm : s.titleEn;
        const details = am && s.detailsAm ? s.detailsAm : s.detailsEn;
        const content = am ? s.contentAm || s.contentEn : s.contentEn || s.contentAm;
        const contentAm = content === s.contentAm;
        const hasContent = Boolean(content || s.image);
        const isOpen = hasContent && openIdx === i;
        const panelId = `${uid}-step-${i}`;
        return (
          <li key={i} className="relative grid grid-cols-[4.75rem_1.5rem_1fr] gap-x-3 pb-7 last:pb-0 sm:grid-cols-[6rem_2rem_1fr]">
            <div className="pt-0.5 text-right font-mono text-sm tabular-nums">
              <span className={cn("font-semibold", st === "now" ? "text-gold" : "text-foreground")}>{s.start}</span>
              {s.end ? <span className="block text-xs text-muted-foreground">{s.end}</span> : null}
            </div>
            <div className="relative flex justify-center">
              {i < steps.length - 1 ? (
                <span className={cn("absolute top-5 -bottom-7 w-px", st === "done" ? "bg-gold/60" : "bg-border")} aria-hidden />
              ) : null}
              <span
                className={cn(
                  "relative z-10 mt-1 grid size-4 place-items-center rounded-full ring-4 ring-background transition",
                  st === "now" ? "bg-gold" : st === "done" ? "bg-gold/60" : st === "next" ? "bg-primary dark:bg-gold/40" : "bg-border",
                )}
              >
                {st === "now" ? <span className="absolute inset-0 rounded-full bg-gold motion-safe:animate-ping" aria-hidden /> : null}
              </span>
            </div>
            <div
              className={cn(
                "overflow-hidden rounded-lg border transition",
                st === "now" ? "border-gold bg-gold/10 shadow-lg shadow-gold/10" : "border-border bg-card",
                st === "done" && !isOpen && "opacity-60",
                isOpen && "border-gold/60 shadow-md",
              )}
            >
              <h4>
                <button
                  type="button"
                  disabled={!hasContent}
                  aria-expanded={hasContent ? isOpen : undefined}
                  aria-controls={hasContent ? panelId : undefined}
                  onClick={() => setOpenIdx(isOpen ? null : i)}
                  className={cn(
                    "flex min-h-14 w-full items-center gap-2 px-4 py-3 text-left transition-colors",
                    hasContent && "cursor-pointer hover:bg-gold/10 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none focus-visible:ring-inset",
                  )}
                >
                  <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                    <span className="font-heading text-xl font-semibold" lang={am && s.titleAm ? "am" : undefined}>
                      {title}
                    </span>
                    {st === "now" ? (
                      <span className="rounded bg-gold px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-night uppercase">{labels.now}</span>
                    ) : st === "next" ? (
                      <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-primary uppercase dark:text-gold">{labels.nextUp}</span>
                    ) : st === "done" && live ? (
                      <span className="text-[10px] tracking-wider text-muted-foreground uppercase">{labels.done}</span>
                    ) : null}
                  </span>
                  {hasContent ? (
                    <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      {s.image ? <ImageIcon className="size-4 text-gold" aria-hidden /> : null}
                      <span className="font-semibold text-primary underline decoration-gold underline-offset-4 dark:text-gold">{isOpen ? labels.hideContent : labels.content}</span>
                      <ChevronDown className={cn("size-4 transition-transform duration-300", isOpen && "rotate-180")} aria-hidden />
                    </span>
                  ) : null}
                </button>
              </h4>
              {details || s.lead ? (
                <div className="space-y-2 px-4 pb-4">
                  {details ? (
                    <p className="leading-relaxed whitespace-pre-line text-muted-foreground" lang={am && s.detailsAm ? "am" : undefined}>
                      {details}
                    </p>
                  ) : null}
                  {s.lead ? (
                    <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <User className="size-3.5 text-gold" /> {labels.lead}: <span className="font-medium text-foreground">{s.lead}</span>
                    </p>
                  ) : null}
                </div>
              ) : null}
              {hasContent ? (
                <div
                  id={panelId}
                  inert={!isOpen}
                  className={cn("grid transition-[grid-template-rows] duration-500 motion-reduce:transition-none", isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="space-y-4 border-t border-gold/25 p-4">
                      {s.image ? (
                        <a href={s.image} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-md bg-night/5 ring-1 ring-gold/25">
                          {/* eslint-disable-next-line @next/next/no-img-element -- unknown dimensions, already cached immutable */}
                          <img src={s.image} alt={title} loading="lazy" className="mx-auto max-h-[70vh] w-auto max-w-full object-contain" />
                        </a>
                      ) : null}
                      {content ? (
                        <p className="py-2 text-center font-heading text-lg leading-loose whitespace-pre-line sm:text-xl" lang={contentAm ? "am" : "en"}>
                          {content}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
      {steps.length === 0 ? (
        <li className="flex items-center gap-2 text-muted-foreground">
          <Clock className="size-4" />
        </li>
      ) : null}
    </ol>
  );
}
