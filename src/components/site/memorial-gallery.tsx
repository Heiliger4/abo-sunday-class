"use client";
import Image from "next/image";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { ShowcaseImage } from "./showcase-image";
import { useCallback, useEffect, useRef, useState } from "react";

type Photo = { src: string; w: number; h: number; caption: string; /** when it should say more than the caption */ alt?: string };

/** Files of the site go through the image optimiser; uploaded showcase photos must not be cached there. */
function Pic({ photo: p, sizes, className, large }: { photo: Photo; sizes: string; className: string; large?: boolean }) {
  const alt = p.alt ?? p.caption;
  return p.src.startsWith("/") ? (
    <Image src={p.src} alt={alt} width={p.w} height={p.h} sizes={sizes} className={className} />
  ) : (
    <ShowcaseImage src={p.src} alt={alt} width={p.w} height={p.h} large={large} className={className} />
  );
}

/** A large masonry gallery with a keyboard-friendly lightbox. */
export function MemorialGallery({ photos, labels }: { photos: Photo[]; labels: { open: string; close: string; prev: string; next: string } }) {
  const [index, setIndex] = useState<number | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const n = photos.length;
  const go = useCallback((d: number) => setIndex((i) => (i === null ? i : (i + d + n) % n)), [n]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (index !== null && !d.open) d.showModal();
    if (index === null && d.open) d.close();
  }, [index]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, go]);

  const current = index === null ? null : photos[index];
  return (
    <>
      <ul className="columns-1 gap-5 sm:columns-2 lg:columns-3 [&>li]:mb-5">
        {photos.map((p, i) => (
          <li key={p.src + i} className="break-inside-avoid" data-reveal style={{ "--d": (i % 3) * 90 } as React.CSSProperties}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`${labels.open}: ${p.caption}`}
              className="group relative block w-full overflow-hidden rounded-xl bg-white p-2 pb-3 text-left shadow-[0_20px_50px_-25px_oklch(0.4_0.08_250/0.7)] ring-1 ring-gold/25 transition duration-500 hover:-translate-y-1 dark:bg-card"
            >
              <span className="relative block overflow-hidden rounded-lg">
                <Pic
                  photo={p}
                  sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                  className="h-auto w-full transition duration-700 group-hover:scale-[1.03]"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-night/40 to-transparent opacity-0 transition group-hover:opacity-100" />
              </span>
              <span className="mt-2.5 block px-1 font-heading text-lg text-foreground/80 italic">{p.caption}</span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={ref}
        onClose={() => setIndex(null)}
        onClick={(e) => e.target === e.currentTarget && setIndex(null)}
        className="m-auto max-h-[94vh] w-[min(72rem,96vw)] overflow-visible bg-transparent p-0 backdrop:bg-[oklch(0.15_0.03_260/0.88)] backdrop:backdrop-blur-sm"
      >
        {current ? (
          <figure className="relative">
            <Pic
              key={current.src}
              photo={current}
              large
              sizes="96vw"
              className="mx-auto max-h-[82vh] w-auto rounded-lg object-contain shadow-2xl animate-in fade-in zoom-in-95"
            />
            <figcaption className="mt-3 text-center font-heading text-xl text-white/90 italic">
              {current.caption} <span className="ml-2 font-sans text-sm text-white/50 not-italic">{(index ?? 0) + 1} / {n}</span>
            </figcaption>
            <button type="button" onClick={() => setIndex(null)} aria-label={labels.close} className="absolute -top-3 -right-3 grid size-10 place-items-center rounded-md bg-night text-white shadow-lg ring-1 ring-gold/40 hover:text-gold">
              <X className="size-5" />
            </button>
            <button type="button" onClick={() => go(-1)} aria-label={labels.prev} className="absolute top-1/2 left-2 grid size-11 -translate-y-1/2 place-items-center rounded-md bg-night/70 text-white backdrop-blur hover:text-gold sm:-left-14">
              <ChevronLeft className="size-6" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label={labels.next} className="absolute top-1/2 right-2 grid size-11 -translate-y-1/2 place-items-center rounded-md bg-night/70 text-white backdrop-blur hover:text-gold sm:-right-14">
              <ChevronRight className="size-6" />
            </button>
          </figure>
        ) : null}
      </dialog>
    </>
  );
}
