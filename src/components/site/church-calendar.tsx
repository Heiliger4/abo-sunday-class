"use client";
import { ChevronLeft, ChevronRight, Star, UtensilsCrossed } from "lucide-react";
import { useMemo, useState } from "react";
import { SelectMenu } from "@/components/ui/select-menu";
import { evangelistOf, fromTime, MONTHS, monthDays, WEEKDAYS, type DayInfo } from "@/lib/ethiopian";
import { toGeez } from "@/lib/geez";
import { cn } from "@/lib/utils";

export type CalendarLabels = {
  prev: string;
  next: string;
  today: string;
  month: string;
  year: string;
  feast: string;
  greatFeast: string;
  fast: string;
  weeklyFast: string;
  monthly: string;
  noFast: string;
  yearOf: string;
  inMonth: string;
  fastDays: string;
};

const MIN_YEAR = 1950;
const MAX_YEAR = 2090;

/**
 * One Ethiopian month at a time: feasts in gold, fasts in purple. Everything is
 * worked out in the browser, so changing month is instant and needs no request.
 */
export function ChurchCalendar({ today, locale, labels }: { today: string; locale: "en" | "am"; labels: CalendarLabels }) {
  const am = locale === "am";
  const todayT = Date.parse(`${today}T00:00:00Z`);
  const now = fromTime(todayT);
  const [view, setView] = useState({ y: now.y, m: now.m });
  const [picked, setPicked] = useState(todayT);

  const days = useMemo(() => monthDays(view.y, view.m), [view.y, view.m]);
  const selected = days.find((d) => d.t === picked) ?? days[0];
  const feasts = days.flatMap((d) => d.feasts.map((f) => ({ ...f, day: d.eth.d })));
  const fastDays = days.filter((d) => d.fast).length;

  const tx = (v: { en: string; am: string }) => (am ? v.am : v.en);
  const greg = (t: number, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(am ? "am-ET-u-ca-gregory" : "en-GB", { timeZone: "UTC", ...o }).format(t);
  const go = (y: number, m: number) => {
    if (m < 1) [y, m] = [y - 1, 13];
    if (m > 13) [y, m] = [y + 1, 1];
    if (y < MIN_YEAR || y > MAX_YEAR) return;
    setView({ y, m });
  };
  const years = Array.from({ length: 31 }, (_, i) => view.y - 15 + i).filter((y) => y >= MIN_YEAR && y <= MAX_YEAR);
  const isToday = view.y === now.y && view.m === now.m;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <div className="overflow-hidden rounded-xl border border-gold/35 bg-card shadow-lg shadow-black/5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 bg-night p-4 text-white sm:px-6 sm:py-5">
          <div aria-live="polite">
            <p className="font-heading text-3xl leading-none font-semibold sm:text-4xl">
              {tx(MONTHS[view.m - 1])} <span className="text-gold">{am ? toGeez(view.y) : view.y}</span>
            </p>
            <p className="mt-1.5 text-xs text-white/65 sm:text-sm">
              {greg(days[0].t, { day: "numeric", month: "short" })} - {greg(days[days.length - 1].t, { day: "numeric", month: "short", year: "numeric" })} · {labels.yearOf.replace("{n}", tx(evangelistOf(view.y)))}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {isToday ? null : (
              <button
                type="button"
                onClick={() => {
                  setView({ y: now.y, m: now.m });
                  setPicked(todayT);
                }}
                className="h-11 rounded-md bg-gold px-4 text-sm font-semibold text-gold-foreground"
              >
                {labels.today}
              </button>
            )}
            <button type="button" onClick={() => go(view.y, view.m - 1)} aria-label={labels.prev} className="grid size-11 place-items-center rounded-md border border-white/20 transition hover:border-gold hover:text-gold">
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" onClick={() => go(view.y, view.m + 1)} aria-label={labels.next} className="grid size-11 place-items-center rounded-md border border-white/20 transition hover:border-gold hover:text-gold">
              <ChevronRight className="size-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 border-b border-border p-3 sm:flex sm:px-6">
          <SelectMenu aria-label={labels.month} value={String(view.m)} onValueChange={(v) => go(view.y, Number(v))} options={MONTHS.map((m, i) => ({ value: String(i + 1), label: tx(m) }))} className="sm:w-44" />
          <SelectMenu aria-label={labels.year} value={String(view.y)} onValueChange={(v) => go(Number(v), view.m)} options={years.map((y) => ({ value: String(y), label: `${y}` }))} className="sm:w-32" />
        </div>

        <div className="p-2 sm:p-5">
          <div className="grid grid-cols-7 gap-1 pb-2 text-center text-[11px] font-semibold text-muted-foreground sm:gap-1.5 sm:text-xs" aria-hidden>
            {WEEKDAYS.map((w, i) => (
              <span key={w.en} className={cn((i === 3 || i === 5) && "text-fast")}>
                {am ? w.shortAm : w.shortEn}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {days.map((d, i) => (
              <DayCell
                key={d.t}
                d={d}
                am={am}
                greg={greg(d.t, { day: "numeric" })}
                style={i === 0 ? { gridColumnStart: d.weekday + 1 } : undefined}
                label={[`${tx(MONTHS[d.eth.m - 1])} ${d.eth.d}, ${tx(WEEKDAYS[d.weekday])}`, ...d.feasts.map((f) => tx(f.name)), d.fast ? tx(d.fast.name) : ""].filter(Boolean).join(". ")}
                isToday={d.t === todayT}
                isPicked={d.t === selected.t}
                onPick={() => setPicked(d.t)}
              />
            ))}
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-border px-1 pt-4 text-xs text-muted-foreground">
            <li className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-gold" />{labels.greatFeast}</li>
            <li className="flex items-center gap-1.5"><Star className="size-3.5 fill-gold text-gold" />{labels.feast}</li>
            <li className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-fast/25 ring-1 ring-fast/50" />{labels.fast}</li>
            <li className="flex items-center gap-1.5"><span className="h-1 w-3 rounded-full bg-fast/60" />{labels.weeklyFast}</li>
          </ul>
        </div>
      </div>

      <div className="space-y-5">
        <section aria-live="polite" className="rounded-xl border border-gold/35 bg-card p-5 shadow-sm">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase dark:text-gold">
            {selected.t === todayT ? `${labels.today} · ` : ""}
            {tx(WEEKDAYS[selected.weekday])}
          </p>
          <p className="mt-1 font-heading text-3xl font-semibold">
            {tx(MONTHS[selected.eth.m - 1])} {am ? toGeez(selected.eth.d) : selected.eth.d}
          </p>
          <p className="text-sm text-muted-foreground">{greg(selected.t, { day: "numeric", month: "long", year: "numeric" })}</p>
          <ul className="mt-4 space-y-3 border-t border-border pt-4 text-sm">
            {selected.feasts.map((f) => (
              <li key={f.key} className="flex gap-2.5">
                <Star className="mt-0.5 size-4 shrink-0 fill-gold text-gold" />
                <span className="font-heading text-lg leading-tight font-semibold">{tx(f.name)}</span>
              </li>
            ))}
            <li className="flex gap-2.5">
              <UtensilsCrossed className={cn("mt-0.5 size-4 shrink-0", selected.fast ? "text-fast" : "text-muted-foreground/60")} />
              <span className={selected.fast ? "font-medium text-fast" : "text-muted-foreground"}>{selected.fast ? tx(selected.fast.name) : labels.noFast}</span>
            </li>
            {selected.monthly ? (
              <li className="text-muted-foreground">
                {labels.monthly}: <span className="font-medium text-foreground">{tx(selected.monthly)}</span>
              </li>
            ) : null}
          </ul>
        </section>

        <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <h2 className="font-heading text-xl font-semibold">{labels.inMonth.replace("{n}", tx(MONTHS[view.m - 1]))}</h2>
          <p className="mt-0.5 text-sm text-fast">{labels.fastDays.replace("{n}", String(fastDays))}</p>
          <ul className="mt-3 divide-y divide-border">
            {feasts.map((f) => (
              <li key={f.key}>
                <button type="button" onClick={() => setPicked(f.t)} className="flex min-h-11 w-full items-center gap-3 py-2 text-left text-sm hover:text-primary dark:hover:text-gold">
                  <span className={cn("grid size-9 shrink-0 place-items-center rounded-md font-heading text-base font-semibold", f.major ? "bg-gold text-gold-foreground" : "bg-gold/15")}>
                    {am ? toGeez(f.day) : f.day}
                  </span>
                  <span className={cn("min-w-0", f.major && "font-semibold")}>{tx(f.name)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function DayCell({ d, am, greg, label, isToday, isPicked, onPick, style }: { d: DayInfo; am: boolean; greg: string; label: string; isToday: boolean; isPicked: boolean; onPick: () => void; style?: React.CSSProperties }) {
  const major = d.feasts.some((f) => f.major);
  return (
    <button
      type="button"
      onClick={onPick}
      aria-label={label}
      aria-pressed={isPicked}
      aria-current={isToday ? "date" : undefined}
      style={style}
      className={cn(
        "relative flex h-14 flex-col items-center justify-center rounded-md border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-gold sm:h-20",
        major ? "border-gold bg-gold text-gold-foreground" : d.fast && !d.fast.weekly ? "border-fast/30 bg-fast/15 hover:bg-fast/25" : "border-border/70 hover:bg-muted",
        isPicked && "ring-2 ring-primary ring-offset-1 ring-offset-card dark:ring-gold",
      )}
    >
      <span className={cn("font-heading text-xl leading-none font-semibold sm:text-2xl", isToday && "underline decoration-2 underline-offset-4")}>{am ? toGeez(d.eth.d) : d.eth.d}</span>
      <span className={cn("mt-1 text-[10px] leading-none sm:text-xs", major ? "opacity-80" : "text-muted-foreground")}>{greg}</span>
      {d.feasts.length && !major ? <Star className="absolute top-1 right-1 size-2.5 fill-gold text-gold sm:size-3" aria-hidden /> : null}
      {d.fast?.weekly || (major && d.fast) ? <span className="absolute bottom-1 h-1 w-4 rounded-full bg-fast/60" aria-hidden /> : null}
    </button>
  );
}
