"use client";
import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Small charts drawn with SVG and CSS, so no chart library is downloaded.
 * Colours are the --viz-* tokens (checked for colour-blind separation in both
 * themes). Every value shown on hover or focus is also in the legend, on the
 * mark, or in the hidden table.
 */
export type Datum = { label: string; value: number; detail?: string };

const ticksFor = (max: number) => {
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(Math.max(raw, 1)));
  const step = Math.max(1, [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw && Number.isInteger(s)) ?? 10 * pow);
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
};

function Empty({ text }: { text: string }) {
  return <p className="grid h-56 place-items-center text-sm text-muted-foreground">{text}</p>;
}

function HiddenTable({ title, rows, unit }: { title: string; rows: Datum[]; unit: string }) {
  return (
    <div className="sr-only">
      <table>
        <caption>{title}</caption>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <th scope="row">{r.label}</th>
              <td>{`${r.value}${unit}`}</td>
              {r.detail ? <td>{r.detail}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Tip({ x, y, d, unit }: { x: number; y: number; d: Datum; unit: string }) {
  return (
    <div
      className="pointer-events-none absolute z-10 w-max max-w-44 rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md"
      style={{ left: `${x}%`, bottom: `calc(${y}% + 10px)`, transform: `translateX(-${Math.min(100, Math.max(0, x))}%)` }}
    >
      <p className="text-sm font-semibold">{`${d.value}${unit}`}</p>
      <p className="text-muted-foreground">{d.label}</p>
      {d.detail ? <p className="text-muted-foreground">{d.detail}</p> : null}
    </div>
  );
}

/** Gridlines and the value axis; children are drawn inside the plot. */
function Plot({ ticks, min = 0, unit, className, children }: { ticks: number[]; min?: number; unit: string; className?: string; children: React.ReactNode }) {
  const top = ticks[ticks.length - 1];
  return (
    <div className={cn("relative ml-9 h-48", className)}>
      {ticks.map((v) => (
        <div key={v} className="absolute inset-x-0 h-px bg-border" style={{ bottom: `${((v - min) / (top - min)) * 100}%` }}>
          <span className="absolute -top-2 right-full mr-2 text-[11px] leading-4 text-muted-foreground tabular-nums">{`${v}${unit}`}</span>
        </div>
      ))}
      {children}
    </div>
  );
}

/** Columns; with `histogram` the bars touch, because the bins are continuous. */
export function ColumnChart({ title, data, max, unit = "", histogram = false, empty }: { title: string; data: Datum[]; max?: number; unit?: string; histogram?: boolean; empty: string }) {
  const [on, setOn] = useState<number | null>(null);
  if (!data.some((d) => d.value > 0)) return <Empty text={empty} />;
  const ticks = max === 100 ? [0, 25, 50, 75, 100] : ticksFor(Math.max(1, ...data.map((d) => d.value)));
  const top = ticks[ticks.length - 1];
  return (
    <figure aria-label={title} className="pt-5">
      <Plot ticks={ticks} unit={unit}>
        <div className={cn("absolute inset-0 flex items-end", histogram ? "gap-0.5" : "gap-1")} onPointerLeave={() => setOn(null)}>
          {data.map((d, i) => (
            <div
              key={i}
              tabIndex={0}
              role="img"
              aria-label={`${d.label}: ${d.value}${unit}${d.detail ? `, ${d.detail}` : ""}`}
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end outline-none"
              onPointerEnter={() => setOn(i)}
              onFocus={() => setOn(i)}
              onBlur={() => setOn(null)}
            >
              <span className={cn("mb-1 text-xs font-medium tabular-nums", d.value === 0 && "invisible")}>{`${d.value}${unit}`}</span>
              <span
                className={cn("viz-grow-y w-full shrink-0 rounded-t-[4px] bg-viz-1 transition-opacity duration-150", !histogram && "max-w-10", on !== null && on !== i && "opacity-45")}
                style={{ height: `${(d.value / top) * 100}%` }}
              />
            </div>
          ))}
        </div>
        {on !== null ? <Tip x={((on + 0.5) / data.length) * 100} y={(data[on].value / top) * 100 + 8} d={data[on]} unit={unit} /> : null}
      </Plot>
      <div className={cn("mt-2 ml-9 flex", histogram ? "gap-0.5" : "gap-1")} aria-hidden>
        {data.map((d, i) => (
          <span key={i} className="min-w-0 flex-1 text-center text-[11px] leading-tight break-words text-muted-foreground">
            {d.label}
          </span>
        ))}
      </div>
    </figure>
  );
}

/** A share of 100% over time: a line with a crosshair that snaps to the nearest date. */
export function TrendChart({ title, data, empty }: { title: string; data: Datum[]; empty: string }) {
  const [on, setOn] = useState<number | null>(null);
  if (data.length < 2) return <Empty text={empty} />;
  const min = Math.min(50, Math.floor(Math.min(...data.map((d) => d.value)) / 25) * 25);
  const ticks = [0, 25, 50, 75, 100].filter((v) => v >= min);
  const n = data.length - 1;
  const xy = data.map((d, i) => [(i / n) * 100, 100 - ((d.value - min) / (100 - min)) * 100] as const);
  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setOn(Math.min(n, Math.max(0, Math.round(((e.clientX - r.left) / r.width) * n))));
  };
  const shown = on ?? n;
  const every = Math.ceil(data.length / 6);
  return (
    <figure aria-label={title} className="pt-3 pr-12">
      <Plot ticks={ticks} min={min} unit="%" className="lg:h-60">
        <div
          tabIndex={0}
          role="group"
          aria-label={`${title}. ${data[shown].label}: ${data[shown].value}%`}
          className="absolute inset-0 touch-pan-y rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={() => setOn(null)}
          onBlur={() => setOn(null)}
          onKeyDown={(e) => {
            const d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
            if (!d) return;
            e.preventDefault();
            setOn(Math.min(n, Math.max(0, shown + d)));
          }}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="viz-wipe absolute inset-0 size-full overflow-visible" aria-hidden>
            <polyline points={xy.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--viz-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {on !== null ? <span className="absolute inset-y-0 w-px bg-muted-foreground/50" style={{ left: `${xy[on][0]}%` }} /> : null}
          <span
            className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-viz-1 ring-2 ring-card"
            style={{ left: `${xy[shown][0]}%`, top: `${xy[shown][1]}%` }}
          />
          {on !== null ? (
            <Tip x={xy[on][0]} y={100 - xy[on][1]} d={data[on]} unit="%" />
          ) : (
            <span className="absolute left-full ml-2.5 -translate-y-1/2 text-sm font-semibold" style={{ top: `${xy[n][1]}%` }}>{`${data[n].value}%`}</span>
          )}
        </div>
      </Plot>
      <div className="relative mt-2 ml-9 h-4 text-[11px] text-muted-foreground" aria-hidden>
        {data.map((d, i) =>
          (n - i) % every === 0 ? (
            <span key={i} className={cn("absolute whitespace-nowrap", i === 0 ? "" : i === n ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: `${xy[i][0]}%` }}>
              {d.label}
            </span>
          ) : null,
        )}
      </div>
      <HiddenTable title={title} rows={data} unit="%" />
    </figure>
  );
}

export type Slice = { label: string; value: number; color: 1 | 2 | 3 | 4 };

/** Parts of a whole. The legend carries every number, so nothing depends on hover or colour. */
export function PieChart({ title, data, total, totalLabel, empty }: { title: string; data: Slice[]; total?: string; totalLabel: string; empty: string }) {
  const [on, setOn] = useState<number | null>(null);
  const sum = data.reduce((a, d) => a + d.value, 0);
  if (!sum) return <Empty text={empty} />;
  const R = 40;
  const C = 2 * Math.PI * R;
  const share = (v: number) => Math.round((v / sum) * 100);
  const parts = data.map((d, i) => ({ ...d, start: data.slice(0, i).reduce((a, x) => a + x.value, 0) / sum, len: d.value / sum }));
  const several = data.filter((d) => d.value > 0).length > 1;
  return (
    <figure aria-label={title} className="flex min-h-56 flex-wrap items-center justify-center gap-x-8 gap-y-5" onPointerLeave={() => setOn(null)}>
      <div className="relative size-44 shrink-0">
        <svg viewBox="0 0 100 100" className="viz-turn size-full" aria-hidden>
          {parts.map((s, i) =>
            s.value > 0 ? (
              <circle
                key={i}
                cx="50"
                cy="50"
                r={R}
                fill="none"
                stroke={`var(--viz-${s.color})`}
                strokeWidth={on === i ? 19 : 17}
                strokeDasharray={`${Math.max(0.6, s.len * C - (several ? 1.2 : 0))} ${C}`}
                strokeDashoffset={-s.start * C}
                transform="rotate(-90 50 50)"
                className={cn("transition-opacity duration-150", on !== null && on !== i && "opacity-40")}
                onPointerEnter={() => setOn(i)}
              />
            ) : null,
          )}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <p className="text-2xl font-semibold">{on === null ? (total ?? sum) : `${share(data[on].value)}%`}</p>
          <p className="max-w-20 text-xs leading-tight text-muted-foreground">{on === null ? totalLabel : data[on].label}</p>
        </div>
      </div>
      <ul className="min-w-40 flex-1 space-y-1 text-sm">
        {data.map((d, i) => (
          <li
            key={i}
            className={cn("flex items-center gap-2.5 rounded-md px-2 py-1.5 transition-colors", on === i && "bg-muted")}
            onPointerEnter={() => setOn(i)}
          >
            <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: `var(--viz-${d.color})` }} />
            <span className="min-w-0 flex-1">{d.label}</span>
            <span className="font-medium tabular-nums">{d.value}</span>
            <span className="w-10 text-right text-muted-foreground tabular-nums">{`${share(d.value)}%`}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
