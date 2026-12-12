import { EthiopianCross } from "@/components/brand/ethiopian-cross";

export function PageHero({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <section className="relative overflow-hidden bg-night pt-36 pb-20 text-center text-white">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklch,var(--gold)_16%,transparent),transparent_65%)]" aria-hidden />
      <EthiopianCross className="absolute top-1/2 left-1/2 size-[34rem] -translate-x-1/2 -translate-y-1/2 text-gold/[0.07] motion-safe:animate-spin-slow" strokeWidth={0.8} />
      <div className="stagger relative mx-auto max-w-3xl px-4">
        {eyebrow ? (
          <p style={{ "--i": 0 } as React.CSSProperties} className="text-xs font-semibold tracking-[0.3em] text-gold uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 style={{ "--i": 1 } as React.CSSProperties} className="mt-3 font-heading text-5xl font-semibold sm:text-6xl">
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

