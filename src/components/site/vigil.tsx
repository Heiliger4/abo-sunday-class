"use client";
import { useState } from "react";

/** Twelve stars in the order they light: up the staff, out along the arms, to the crown. */
const STARS: [x: number, y: number, r: number][] = [
  [150, 352, 3], [150, 296, 2.6], [150, 238, 3], [150, 168, 5.4], [108, 168, 2.8], [192, 168, 2.8], [58, 168, 4], [242, 168, 4], [114, 126, 2.4], [186, 126, 2.4], [150, 102, 3], [150, 44, 5],
];
/** Lines between stars; each appears once both of its stars are lit. */
const LINES: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [4, 6], [5, 7], [4, 8], [5, 9], [8, 10], [9, 10], [3, 10], [10, 11]];

/**
 * The night vigil. Every candle a visitor lights puts one more star into the cross
 * above. It happens on their own screen only: nothing is counted, stored or sent.
 */
export function Vigil({ labels }: { labels: { light: string; lit: string; complete: string; hint: string } }) {
  const [n, setN] = useState(3);
  const done = n >= STARS.length;
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 300 390" className={done ? "vigil-sky vigil-done" : "vigil-sky"} aria-hidden>
        <defs>
          <radialGradient id="star-glow">
            <stop offset="0" stopColor="oklch(0.99 0.04 92)" />
            <stop offset=".25" stopColor="oklch(0.92 0.11 86)" stopOpacity=".75" />
            <stop offset="1" stopColor="oklch(0.85 0.13 82)" stopOpacity="0" />
          </radialGradient>
        </defs>
        {LINES.map(([a, b]) => (
          <line key={`${a}-${b}`} x1={STARS[a][0]} y1={STARS[a][1]} x2={STARS[b][0]} y2={STARS[b][1]} pathLength={1} className="vigil-line" data-on={n > a && n > b ? "" : undefined} />
        ))}
        {STARS.map(([x, y, r], i) => (
          <g key={i} className="vigil-star" data-on={n > i ? "" : undefined} style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${(i * 0.83) % 4}s` }}>
            <circle cx={x} cy={y} r={r * 6} fill="url(#star-glow)" />
            <path d={`M${x} ${y - r * 3.4} Q${x + r * 0.28} ${y - r * 0.28} ${x + r * 3.4} ${y} Q${x + r * 0.28} ${y + r * 0.28} ${x} ${y + r * 3.4} Q${x - r * 0.28} ${y + r * 0.28} ${x - r * 3.4} ${y} Q${x - r * 0.28} ${y - r * 0.28} ${x} ${y - r * 3.4}Z`} fill="oklch(0.99 0.03 92)" />
          </g>
        ))}
      </svg>
      <div className="flex h-36 max-w-full items-end justify-center sm:h-44" aria-hidden>
        {STARS.slice(0, n).map((_, i) => {
          // The newest candles stand outside, the row grows from the middle.
          const size = 0.4 + ((i * 37) % 23) / 100;
          return (
            <span key={i} className={i > 2 ? "candle-in block" : "block"} style={{ width: `min(${70 * size}px, 8vw)`, order: i % 2 ? i : -i }}>
              <span className="candle block" style={{ transform: `scale(${size})`, transformOrigin: "0 100%" }}>
                <span className="candle-glow" />
                <span className="candle-flame" style={{ animationDelay: `${-i * 0.7}s` }} />
                <span className="candle-wick" />
                <span className="candle-body" />
              </span>
            </span>
          );
        })}
      </div>
      <button
        type="button"
        disabled={done}
        onClick={() => setN((x) => Math.min(STARS.length, x + 1))}
        className="relative mt-8 min-h-12 rounded-md bg-gold px-8 py-3 font-semibold text-gold-foreground shadow-[0_0_44px_-6px] shadow-gold transition hover:brightness-110 active:translate-y-px disabled:opacity-0"
      >
        {labels.light}
      </button>
      <p role="status" className={done ? "mx-auto -mt-12 max-w-xl text-center font-heading text-2xl leading-snug text-balance text-[oklch(0.93_0.08_88)] sm:text-3xl" : "mt-4 min-h-12 max-w-sm text-center text-white/80"}>
        {done ? labels.complete : n > 3 ? labels.lit : labels.hint}
      </p>
    </div>
  );
}
