"use client";
import { CheckCheck } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

type Status = "present" | "absent" | "late" | "excused";
const ORDER: Status[] = ["present", "absent", "late", "excused"];
const TONE: Record<Status, string> = {
  present: "peer-checked:bg-liturgical-green peer-checked:text-white peer-checked:border-liturgical-green",
  absent: "peer-checked:bg-destructive peer-checked:text-white peer-checked:border-destructive",
  late: "peer-checked:bg-gold peer-checked:text-gold-foreground peer-checked:border-gold",
  excused: "peer-checked:bg-chart-4 peer-checked:text-white peer-checked:border-chart-4",
};

export function AttendanceGrid({
  students,
  initial,
  notes,
  labels,
}: {
  students: { id: string; name: string }[];
  initial: Record<string, Status>;
  notes: Record<string, string>;
  labels: Record<Status, string> & { markAll: string; note: string; unmarked: string };
}) {
  const [state, setState] = useState<Record<string, Status | undefined>>(initial);
  const counts = ORDER.map((s) => Object.values(state).filter((v) => v === s).length);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 text-xs">
          {ORDER.map((s, i) => (
            <span key={s} className="rounded-md bg-muted px-2.5 py-1">
              {labels[s]}: <strong className="tabular-nums">{counts[i]}</strong>
            </span>
          ))}
          {students.length > counts.reduce((a, b) => a + b, 0) ? (
            <span className="rounded-md bg-gold/20 px-2.5 py-1 font-medium">{labels.unmarked.replace("{n}", String(students.length - counts.reduce((a, b) => a + b, 0)))}</span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => setState(Object.fromEntries(students.map((s) => [s.id, "present" as Status])))}
          className="inline-flex items-center gap-1.5 rounded-md border px-3 py-2.5 text-sm font-medium hover:bg-muted sm:py-1.5"
        >
          <CheckCheck className="size-4" /> {labels.markAll}
        </button>
      </div>
      <ul className="divide-y divide-border rounded-2xl border border-border bg-card shadow-sm">
        {students.map((st, i) => (
          <li key={st.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
            <span className="w-6 text-right text-xs text-muted-foreground">{i + 1}</span>
            <span className="min-w-40 flex-1 font-medium">{st.name}</span>
            <div className="grid w-full grid-cols-4 gap-1 sm:flex sm:w-auto" role="radiogroup" aria-label={st.name}>
              {ORDER.map((s) => (
                <label key={s} className="cursor-pointer">
                  <input
                    type="radio"
                    name={`s:${st.id}`}
                    value={s}
                    checked={state[st.id] === s}
                    onChange={() => setState((prev) => ({ ...prev, [st.id]: s }))}
                    className="peer sr-only"
                  />
                  <span
                    className={cn(
                      "inline-flex h-11 items-center justify-center rounded-md border border-border px-2 text-xs w-full sm:h-9 sm:px-2.5 font-medium transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring hover:bg-muted",
                      TONE[s],
                    )}
                  >
                    {labels[s]}
                  </span>
                </label>
              ))}
            </div>
            <input
              name={`n:${st.id}`}
              defaultValue={notes[st.id] ?? ""}
              placeholder={labels.note}
              aria-label={`${st.name}: ${labels.note}`}
              className="h-8 w-full rounded-md border border-input bg-transparent px-2 text-sm sm:w-48"
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
