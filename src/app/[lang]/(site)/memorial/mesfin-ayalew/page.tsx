import type { Metadata } from "next";
import Image from "next/image";
import { EthiopianCross } from "@/components/brand/ethiopian-cross";
import { MemorialGallery } from "@/components/site/memorial-gallery";
import { getDictionary, pick } from "@/i18n";
import { getLocale } from "@/lib/i18n-server";
import { BIOGRAPHY_AM, MEMORIAL_PHOTOS, MEMORIAL_PORTRAIT } from "@/lib/memorial";
import { jsonLd, pageSeo, SITE_URL } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return pageSeo({
    locale,
    path: "/memorial/mesfin-ayalew",
    title: `${t.memorial.eyebrow} · ${t.memorial.name}`,
    description: locale === "am" ? BIOGRAPHY_AM.paragraphs[0].slice(0, 220) : t.memorial.summary.slice(0, 220),
    images: [{ url: "/images/memorial/share.jpg", width: 1200, height: 630, alt: t.memorial.name }],
  });
}

/** A white dove with an olive branch, drawn, so it stays crisp and weighs nothing. */
function Dove({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 110" className={className} aria-hidden>
      <g fill="currentColor">
        <path d="M78 58 C58 22 30 8 6 10 C26 20 40 34 52 58 Z" opacity=".9" />
        <path d="M82 56 C96 18 124 2 156 4 C134 16 118 34 106 58 Z" />
        <path d="M34 66 C52 52 98 48 122 58 C134 56 142 60 146 66 C140 70 132 72 124 70 C108 82 78 86 56 80 L26 92 L36 78 Z" />
      </g>
      <circle cx="132" cy="62" r="2.2" fill="oklch(0.3 0.04 260)" />
      <path d="M145 65 L156 67 L145 69 Z" fill="oklch(0.75 0.12 75)" />
      <g stroke="oklch(0.55 0.1 140)" strokeWidth="1.6" fill="none" strokeLinecap="round">
        <path d="M150 68 C154 76 152 86 146 94" />
      </g>
      <g fill="oklch(0.6 0.12 140)">
        <ellipse cx="153" cy="78" rx="4" ry="1.8" transform="rotate(60 153 78)" />
        <ellipse cx="147" cy="86" rx="4" ry="1.8" transform="rotate(-30 147 86)" />
        <ellipse cx="151" cy="90" rx="4" ry="1.8" transform="rotate(50 151 90)" />
      </g>
    </svg>
  );
}

export default async function MemorialPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const m = t.memorial;
  const photos = MEMORIAL_PHOTOS.map((p) => ({ src: p.src, w: p.w, h: p.h, caption: pick(locale, p.en, p.am) }));
  return (
    <div className="heaven">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
            "@context": "https://schema.org",
            "@type": "Person",
            name: "Mesfin Ayalew",
            alternateName: ["ዲ/ን ዶ/ር መስፍን አያሌው", "Haile Mariam"],
            honorificPrefix: "Deacon Dr.",
            birthDate: "1998-06-19",
            deathDate: "2026-12-03",
            image: `${SITE_URL}${MEMORIAL_PORTRAIT.src}`,
            alumniOf: "Addis Ababa University",
          })}
      />
      <span className="heaven-rays" aria-hidden />

      {/* Header: the cross in light, a dove, his name */}
      <header className="relative px-4 pt-36 pb-16 text-center sm:pt-44">
        <Dove className="heaven-dove absolute top-28 right-[6%] w-28 text-white drop-shadow-[0_10px_20px_oklch(0.5_0.08_250/0.35)] sm:w-44 dark:text-white/80" />
        <div className="stagger relative mx-auto max-w-3xl">
          <div className="relative mx-auto w-52 sm:w-64">
            <div className="overflow-hidden rounded-t-[9rem] rounded-b-2xl bg-white p-2 shadow-[0_30px_60px_-25px_oklch(0.35_0.08_250/0.8)] ring-1 ring-gold/50 dark:bg-card">
              <Image
                src={MEMORIAL_PORTRAIT.src}
                alt={m.name}
                width={MEMORIAL_PORTRAIT.w}
                height={MEMORIAL_PORTRAIT.h}
                priority
                sizes="256px"
                className="aspect-[4/5] w-full rounded-t-[8.5rem] rounded-b-xl object-cover object-top"
              />
            </div>
            <EthiopianCross
              animated
              className="absolute -bottom-7 left-1/2 size-14 -translate-x-1/2 text-[oklch(0.72_0.13_78)] drop-shadow-[0_0_14px_white] dark:text-gold dark:drop-shadow-none"
              strokeWidth={2.6}
            />
          </div>
          <p style={{ "--i": 1 } as React.CSSProperties} className="mt-12 text-xs font-semibold tracking-[0.35em] text-[oklch(0.42_0.08_250)] uppercase dark:text-gold/80">
            {m.eyebrow}
          </p>
          <h1 style={{ "--i": 2 } as React.CSSProperties} className="mt-4 font-heading text-5xl leading-tight font-semibold text-[oklch(0.25_0.05_260)] sm:text-7xl dark:text-white">
            {m.name}
          </h1>
          {locale !== "am" ? (
            <p style={{ "--i": 3 } as React.CSSProperties} lang="am" className="mt-3 font-heading text-2xl text-[oklch(0.35_0.06_255)] dark:text-white/80">
              ዲ/ን ዶ/ር መስፍን አያሌው
            </p>
          ) : null}
          <p style={{ "--i": 4 } as React.CSSProperties} className="mt-5 text-[oklch(0.4_0.05_255)] dark:text-white/70">
            {m.baptismal}
          </p>
          <p style={{ "--i": 5 } as React.CSSProperties} className="mt-2 font-heading text-xl tracking-wide text-[oklch(0.5_0.1_70)] dark:text-gold">
            {m.dates}
          </p>
          <div style={{ "--i": 6 } as React.CSSProperties} className="mt-10 flex justify-center" title={m.candle}>
            <div className="candle scale-75" aria-hidden>
              <span className="candle-glow" />
              <span className="candle-flame" />
              <span className="candle-wick" />
              <span className="candle-body" />
            </div>
          </div>
        </div>
        <span className="heaven-clouds" aria-hidden />
      </header>

      {/* His life story */}
      <section className="relative px-4 pb-20">
        <div className="mx-auto max-w-4xl">
          {locale !== "am" ? (
            <div className="heaven-card mb-8 rounded-2xl p-7 sm:p-10" data-reveal>
              <h2 className="font-heading text-3xl font-semibold">{m.summaryTitle}</h2>
              <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{m.summary}</p>
              <p className="mt-6 text-sm text-muted-foreground italic">{m.bioNote}</p>
            </div>
          ) : null}
          <article lang="am" className="heaven-card rounded-2xl p-7 sm:p-12" data-reveal>
            <h2 className="text-center font-heading text-3xl font-bold text-[oklch(0.3_0.06_260)] underline decoration-gold/60 decoration-2 underline-offset-8 sm:text-4xl dark:text-white">
              {BIOGRAPHY_AM.title}
            </h2>
            <div className="mt-10 space-y-6 text-[1.08rem] leading-[2.05] text-foreground/90">
              {BIOGRAPHY_AM.paragraphs.map((para) => (
                <p key={para.slice(0, 24)} className="text-justify">
                  {para}
                </p>
              ))}
            </div>
            <div className="mt-12 rounded-xl bg-gradient-to-r from-transparent via-gold/15 to-transparent px-4 py-6 text-center">
              <p className="font-heading text-2xl font-bold text-[oklch(0.35_0.07_260)] dark:text-gold">{BIOGRAPHY_AM.prayer}</p>
              {m.prayerEn ? <p lang="en" className="mt-2 text-muted-foreground italic">{m.prayerEn}</p> : null}
            </div>
          </article>
        </div>
      </section>

      {/* The large gallery */}
      <section className="relative px-4 pb-28">
        <div className="mx-auto max-w-7xl">
          <div className="mb-12 text-center" data-reveal>
            <p className="text-xs font-semibold tracking-[0.3em] text-primary uppercase dark:text-gold">{m.galleryEyebrow}</p>
            <h2 className="mt-3 font-heading text-4xl font-semibold sm:text-5xl">{m.galleryTitle}</h2>
            <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">{m.galleryBody}</p>
          </div>
          <MemorialGallery photos={photos} labels={m} />
        </div>
      </section>
    </div>
  );
}
