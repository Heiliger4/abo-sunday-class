import { cn } from "@/lib/utils";

/**
 * Single-series horizontal bars: one hue (primary), value labelled directly in
 * text ink, a hover title with the full detail, and a recessive track.
 */
export function BarList({
  rows,
  max,
  empty,
  unit = "",
}: {
  rows: { label: string; value: number; detail?: string }[];
  max?: number;
  empty: string;
  unit?: string;
}) {
  if (!rows.length) return <p className="text-sm text-muted-foreground">{empty}</p>;
  const top = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3.5">
      {rows.map((r, i) => (
        <li key={`${r.label}-${i}`} className="group" title={r.detail ?? `${r.label}: ${r.value}${unit}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">{r.label}</span>
            <span className="font-medium text-foreground tabular-nums">
              {r.value}
              {unit}
            </span>
          </div>
          <div className="h-2 rounded-[4px] bg-muted">
            <div
              className={cn(
                "h-full rounded-[4px] viz-grow-x bg-viz-1",
              )}
              style={{ width: r.value > 0 ? `${Math.max(1.5, (r.value / top) * 100)}%` : 0 }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
