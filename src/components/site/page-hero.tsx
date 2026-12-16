import { SacredCross } from "@/components/brand/sacred-cross";

export function PageHero({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <section className="relative overflow-hidden bg-night pt-28 pb-14 sm:pt-36 sm:pb-20 text-center text-white">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklch,var(--gold)_16%,transparent),transparent_65%)]" aria-hidden />
      <SacredCross name="wheel" sizes="420px" className="pointer-events-none absolute top-[58%] left-1/2 h-[34rem] -translate-x-1/2 -translate-y-1/2 opacity-[0.13]" />
      <div className="stagger relative mx-auto max-w-3xl px-4">
        {eyebrow ? (
          <p style={{ "--i": 0 } as React.CSSProperties} className="text-xs font-semibold tracking-[0.3em] text-gold uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 style={{ "--i": 1 } as React.CSSProperties} className="mt-3 font-heading text-4xl leading-tight font-semibold text-balance sm:text-6xl">
          {title}
        </h1>
        {subtitle ? (
          <p style={{ "--i": 2 } as React.CSSProperties} className="mt-5 text-lg text-white/70">
            {subtitle}
          </p>
        ) : null}
      </div>
      <div className="tilet absolute inset-x-0 bottom-0" />
    </section>
  );
}

