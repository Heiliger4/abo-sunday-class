"use client";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Expand, Pause, Play, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { numeral } from "@/lib/geez";
import { cn } from "@/lib/utils";

export type BoardPhoto = {
  id: string;
  src: string;
  w: number;
  h: number;
  caption: string;
  credit?: { author: string; license: string; licenseUrl: string; source: string };
};

type Labels = {
  scene: string;
  take: string;
  roll: string;
  title: string;
  pause: string;
  play: string;
  prev: string;
  next: string;
  open: string;
  close: string;
  photo: string;
};

/** Cards kept mounted: enough to fill a very wide screen, nothing more. */
const KEEP = 10;
const INITIAL = 7;
/** Time for the board to drift by one card, sets the auto-scroll speed. */
const INTERVAL_MS = 9000;


/**
 * A "movie set" evidence board that scrolls by itself: the strip of pinned
 * photographs drifts slowly left, and as each new one reaches the right edge it
 * drops in, gets pinned and a red thread ties it to the previous one.
 * Performance: ~10 cards mounted; the drift is one rAF loop writing a single
 * transform on the track (no React render per frame); React renders only once
 * per card. The loop runs while the board is on screen; it
 * stops while a photo is hovered, focused, touched or open, and the button
 * stops it for good.
 */
export function GalleryBoard({ photos, labels, locale }: { photos: BoardPhoto[]; labels: Labels; locale: "en" | "am" }) {
  const num = (n: number) => numeral(locale, n);
  const n = photos.length;
  const base = n * 1000; // lets "previous" go back a long way without negative indices
  const [head, setHead] = useState(base + INITIAL); // one past the newest card
  const [move, setMove] = useState<"none" | "auto" | "next" | "prev">("none");
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(false);
  const [held, setHeld] = useState(false); // keyboard focus inside
  const [hovered, setHovered] = useState(false); // mouse or finger on a photo
  const [open, setOpen] = useState<BoardPhoto | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const progress = useRef(0); // 0..1 of the current one-card drift

  const step = useCallback((d: 1 | -1) => {
    setMove(d === 1 ? "next" : "prev");
    setHead((h) => h + d);
  }, []);

  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // A slow drift is kept even with reduced motion (only the drop/clap
  // flourishes are turned off in CSS); the pause button always stops it.
  const running = playing && inView && !held && !hovered && !open;
  useEffect(() => {
    const track = trackRef.current;
    if (!track || !running) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 100); // don't jump after a stalled frame
      last = now;
      progress.current += dt / INTERVAL_MS;
      if (progress.current >= 1) {
        progress.current -= 1;
        // Shift every card one slot and rewind the track in the same frame: seamless.
        flushSync(() => {
          setMove("auto");
          setHead((h) => h + 1);
        });
      }
      track.style.transform = `translate3d(calc(var(--step) * ${-progress.current}), 0, 0)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  // With motion the newest card waits just off the right edge and drifts in.
  const lead = 1;
  const cards = [];
  for (let k = 0; k < KEEP; k++) {
    const i = head - 1 - k;
    cards.push({ i, k, photo: photos[((i % n) + n) % n] });
  }
  const take = head - base;
  const newest = photos[(((head - 1 - lead) % n) + n) % n];
  const dropDelay = move === "auto" ? `${Math.round(INTERVAL_MS * 0.32)}ms` : "0ms";

  return (
    <div
      className="relative"
      onFocusCapture={(e) => setHeld(e.target.matches(":focus-visible"))}
      onBlurCapture={() => setHeld(false)}
    >
      {/* Clapperboard slate, claps each time a new photo is pinned */}
      <div className="mx-auto mb-10 w-fit max-w-full px-4 select-none" aria-hidden>
        <div className="relative w-[min(30rem,90vw)] overflow-hidden rounded-md bg-[oklch(0.13_0.02_264)] shadow-2xl ring-1 ring-white/10">
          <div key={take} className={cn("slate-clapper h-7 origin-[0.6rem_100%]", move !== "none" && "slate-clap")}
            style={{ animationDelay: dropDelay }} />
          <div className="slate-stripes h-7" />
          <div className="grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 font-mono text-[11px] tracking-[0.2em] text-white/70 uppercase">
            <div className="px-3 py-2">
              {labels.scene} <span className="text-gold">{num(3)}</span>
            </div>
            <div className="px-3 py-2">
              {labels.take} <span className="text-gold tabular-nums">{take}</span>
            </div>
            <div className="px-3 py-2">
              {labels.roll} <span className="text-gold">{num(Math.floor((take - 1) / n) + 1)}</span>
            </div>
          </div>
          <p className="truncate border-t border-white/15 px-3 py-2 font-heading text-lg text-white/90 italic">{labels.title}</p>
        </div>
      </div>

      {/* The board */}
      <div
        ref={boardRef}
        className="gallery-board relative h-[24rem] overflow-hidden sm:h-[30rem] lg:h-[36rem] 2xl:h-[39rem]"
        role="region"
        aria-roledescription="carousel"
        aria-label={labels.title}
      >
        <div className="film-perf absolute inset-x-0 top-0 h-4" aria-hidden />
        <div className="film-perf absolute inset-x-0 bottom-0 h-4" aria-hidden />
        <div className="board-spot pointer-events-none absolute inset-0" aria-hidden />
        <div className="board-fade-l pointer-events-none absolute inset-y-0 left-0 z-20 w-16 sm:w-32" aria-hidden />
        <div className="board-fade-r pointer-events-none absolute inset-y-0 right-0 z-20 w-10 sm:w-20" aria-hidden />

        <ul ref={trackRef} className={cn("board-track absolute inset-0", move !== "auto" && move !== "none" && "board-glide")}>
          {cards.map(({ i, k, photo }) => {
            const rot = (((i * 37) % 9) - 4) * 1.1;
            const dy = ((i * 53) % 5) * 6;
            const isNew = k === 0 && move !== "prev" && move !== "none";
            return (
              <li
                key={i}
                className="board-card absolute top-10"
                style={
                  {
                    transform: `translate3d(calc(var(--step) * ${lead - k}), ${dy}px, 0)`,
                    "--drop-delay": isNew ? dropDelay : "0ms",
                  } as React.CSSProperties
                }
                aria-hidden={k < lead || k > lead + 5}
              >
                {/* Red thread to the photo on the left */}
                <svg
                  className={cn("board-thread absolute top-[7px] right-1/2 h-12 overflow-visible", isNew && "thread-draw")}
                  style={{ width: "var(--step)" }}
                  viewBox="0 0 100 40"
                  preserveAspectRatio="none"
                  aria-hidden
                >
                  <path d="M100 2 Q50 34 0 2" fill="none" vectorEffect="non-scaling-stroke" pathLength={1} />
                </svg>
                <span className={cn("board-pin absolute top-0 left-1/2 z-20 -translate-x-1/2", isNew && "pin-pop")} aria-hidden />
                <figure
                  onPointerEnter={() => setHovered(true)}
                  onPointerLeave={() => setHovered(false)}
                  onPointerCancel={() => setHovered(false)}
                  className={cn("polaroid relative z-10 origin-[50%_10px]", isNew && "pin-drop")}
                  style={{ "--rot": `${rot}deg` } as React.CSSProperties}
                >
                  {isNew ? <span className="camera-flash pointer-events-none absolute inset-0 z-10" aria-hidden /> : null}
                  <button
                    type="button"
                    tabIndex={k < lead || k > lead + 5 ? -1 : 0}
                    onClick={() => setOpen(photo)}
                    className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold"
                    aria-label={`${labels.open}: ${photo.caption}`}
                  >
                    <span className="relative block aspect-[4/5] overflow-hidden bg-[oklch(0.2_0.02_264)]">
                      <Image
                        src={photo.src}
                        alt={photo.caption}
                        fill
                        sizes="(min-width: 1536px) 340px, (min-width: 1024px) 300px, (min-width: 640px) 240px, 180px"
                        quality={75}
                        className="object-cover sepia-[0.12] transition-[filter,transform] duration-700 group-hover:scale-[1.04] group-hover:sepia-0"
                      />
                      <Expand className="absolute right-2 bottom-2 size-4 text-white/0 drop-shadow transition group-hover:text-white/90" />
                    </span>
                    <figcaption className="mt-2 flex items-baseline justify-between gap-2 px-1">
                      <span className="line-clamp-1 font-heading text-base text-[oklch(0.3_0.02_50)] italic sm:text-lg">
                        {photo.caption}
                      </span>
                      <span className="shrink-0 font-heading text-sm text-[oklch(0.55_0.08_70)]">{num((((i % n) + n) % n) + 1)}</span>
                    </figcaption>
                  </button>
                </figure>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Controls */}
      <div className="mt-8 flex items-center justify-center gap-2 px-4">
        <button type="button" onClick={() => step(-1)} className="board-btn" aria-label={labels.prev}>
          <ChevronLeft className="size-5" />
        </button>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="board-btn"
          aria-label={playing ? labels.pause : labels.play}
          aria-pressed={!playing}
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4 translate-x-px" />}
        </button>
        <button type="button" onClick={() => step(1)} className="board-btn" aria-label={labels.next}>
          <ChevronRight className="size-5" />
        </button>
      </div>
      <p className="sr-only" aria-live={running ? "off" : "polite"}>
        {labels.photo} {num((((head - 1) % n) + n) % n + 1)}: {newest.caption}
      </p>

      {/* Lightbox */}
      <dialog
        ref={dialogRef}
        onClose={() => {
          setOpen(null);
          // Focus goes back to the photo; let the board drift on.
          setHeld(false);
          setHovered(false);
        }}
        onClick={(e) => e.target === e.currentTarget && setOpen(null)}
        className="m-auto max-h-[92vh] w-[min(64rem,94vw)] overflow-visible bg-transparent p-0 backdrop:bg-black/80 backdrop:backdrop-blur-sm"
      >
        {open ? (
          <figure className="relative rounded-md bg-[oklch(0.97_0.012_85)] p-3 pb-4 shadow-2xl">
            <button
              type="button"
              onClick={() => setOpen(null)}
              className="absolute -top-3 -right-3 z-10 grid size-9 place-items-center rounded-md bg-night text-white shadow-lg ring-1 ring-gold/40 hover:text-gold"
              aria-label={labels.close}
            >
              <X className="size-4" />
            </button>
            <Image
              src={open.src}
              alt={open.caption}
              width={open.w}
              height={open.h}
              sizes="94vw"
              className="mx-auto max-h-[76vh] w-auto object-contain"
            />
            <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-2 px-1 text-[oklch(0.3_0.02_50)]">
              <span className="font-heading text-xl italic">{open.caption}</span>
              {open.credit ? (
                <span className="text-xs text-[oklch(0.45_0.02_50)]">
                  {labels.photo}:{" "}
                  <a href={open.credit.source} target="_blank" rel="noopener noreferrer" className="underline">
                    {open.credit.author}
                  </a>
                  ,{" "}
                  <a href={open.credit.licenseUrl} target="_blank" rel="noopener noreferrer license" className="underline">
                    {open.credit.license}
                  </a>
                </span>
              ) : null}
            </figcaption>
          </figure>
        ) : null}
      </dialog>
    </div>
  );
}
