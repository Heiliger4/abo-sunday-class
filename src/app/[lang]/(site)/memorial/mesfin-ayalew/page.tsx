import type { Metadata } from "next";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { SacredCross } from "@/components/brand/sacred-cross";
import { Vigil } from "@/components/site/vigil";
import { MemorialGallery } from "@/components/site/memorial-gallery";
import { getDictionary, pick } from "@/i18n";
import { getLocale } from "@/lib/i18n-server";
import { BIOGRAPHY_AM, BIOGRAPHY_EN, MEMORIAL_PHOTOS, MEMORIAL_PORTRAIT } from "@/lib/memorial";
import { cn } from "@/lib/utils";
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

/** A white dove in flight, drawn, so it stays crisp and weighs nothing. Its wings beat. */
function Dove({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 160 120" className={cn("dove text-white", className)} style={style} aria-hidden>
      <g fill="currentColor">
        <path className="dove-wing dove-wing-a" d="M78 66 C58 30 30 14 6 14 C14 22 18 26 24 30 C18 30 16 30 14 31 C24 38 30 42 34 46 C30 46 28 47 26 48 C40 58 54 64 70 70 Z" opacity=".88" />
        <path d="M30 76 C50 62 96 58 122 67 C134 63 144 68 148 75 C141 79 132 81 124 79 C108 92 78 96 54 89 L20 102 L31 89 L12 88 Z" />
        <path className="dove-wing dove-wing-b" d="M74 68 C84 30 116 6 154 4 C146 12 142 16 136 21 C142 21 145 22 148 23 C138 32 132 36 127 40 C132 41 134 42 136 43 C124 56 108 64 94 70 Z" />
      </g>
      <circle cx="134" cy="71" r="1.9" fill="oklch(0.3 0.04 260)" />
      <path d="M147 74 L157 76 L147 78 Z" fill="oklch(0.75 0.12 75)" />
    </svg>
  );
}

const FEATHERS = Array.from({ length: 9 }, (_, i) => ({ left: `${(i * 37 + 6) % 96}%`, "--dur": `${17 + ((i * 5) % 11)}s`, "--delay": `${3 + ((i * 2.9) % 15)}s`, scale: 0.55 + ((i * 3) % 5) / 10 }));

export default async function MemorialPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const m = t.memorial;
  const bio = locale === "am" ? BIOGRAPHY_AM : BIOGRAPHY_EN;
  const photos = MEMORIAL_PHOTOS.map((p) => ({ src: p.src, w: p.w, h: p.h, caption: pick(locale, p.en, p.am) }));
  const step = (i: number) => ({ "--i": i }) as React.CSSProperties;
  // One photograph beside each chapter after the first; the portrait already opens the page.
  const beside = [null, photos[5], photos[4], photos[3], photos[1]];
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
      <span className="heaven-stars starfield" aria-hidden />
      <span className="heaven-sun" aria-hidden />
      <span className="heaven-rays" aria-hidden />

      {/* He stands in the light; the clouds part when the page opens. */}
      <header className="relative flex min-h-svh flex-col items-center justify-center overflow-clip px-4 pt-28 pb-40 text-center sm:pb-48">
        <span className="cloud cloud-drift -left-[18%] bottom-[-6%] h-[38svh] w-[85%] sm:w-[60%]" aria-hidden />
        <span className="cloud cloud-drift -right-[20%] bottom-[-9%] h-[42svh] w-[90%] sm:w-[64%]" style={{ "--dur": "64s" } as React.CSSProperties} aria-hidden />
        <Dove className="top-[34%] left-0 w-16 sm:w-28" style={{ "--dur": "27s", "--delay": "2.5s" } as React.CSSProperties} />
        <Dove className="top-[50%] left-0 w-10 sm:w-20" style={{ "--dur": "34s", "--delay": "9s" } as React.CSSProperties} />
        <Dove className="top-[24%] left-0 w-8 sm:w-14" style={{ "--dur": "41s", "--delay": "16s" } as React.CSSProperties} />
        <div className="heaven-sink relative z-10 mx-auto max-w-4xl">
          <div className="ascend relative mx-auto w-48 sm:w-64" style={step(0)}>
            <span className="nimbus" aria-hidden />
            <div className="overflow-hidden rounded-t-full rounded-b-xl border-[3px] border-gold bg-white p-1.5 shadow-[0_40px_70px_-30px_oklch(0.35_0.09_250/0.8)]">
              <Image src={MEMORIAL_PORTRAIT.src} alt={m.name} width={MEMORIAL_PORTRAIT.w} height={MEMORIAL_PORTRAIT.h} priority sizes="256px" className="aspect-[4/5] w-full rounded-t-full rounded-b-lg object-cover object-top" />
            </div>
            <SacredCross name="wheel" priority sizes="90px" className="absolute -bottom-14 left-1/2 h-28 -translate-x-1/2 drop-shadow-[0_6px_10px_oklch(0.3_0.06_80/0.5)]" />
          </div>
          <p className="ascend mt-20 text-sm font-semibold tracking-[0.18em] text-[var(--gilt)]" style={step(1)}>{m.eyebrow}</p>
          <h1 className="ascend mt-3 font-heading text-[2.6rem] leading-[1.08] font-semibold text-balance sm:text-7xl" style={step(2)}>{m.name}</h1>
          <p className="ascend mt-4 text-[var(--ink-soft)] sm:text-lg" style={step(3)}>{m.baptismal}</p>
          <p className="ascend mt-1 font-heading text-xl text-[var(--gilt)] sm:text-2xl" style={step(4)}>{m.dates}</p>
        </div>
        <a href="#story" className="ascend absolute bottom-8 left-1/2 z-10 flex min-h-11 -translate-x-1/2 flex-col items-center gap-1 text-sm font-medium" style={step(6)}>
          {m.scroll} <ChevronDown className="size-5 motion-safe:animate-bounce" />
        </a>
        <div className="pointer-events-none absolute inset-0 z-20" aria-hidden>
          <span className="cloud cloud-gate" />
          <span className="cloud cloud-gate" />
        </div>
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {FEATHERS.map((f, i) => <span key={i} className={cn("feather", i > 4 && "max-sm:hidden")} style={f as React.CSSProperties} />)}
        </div>
      </header>

      <blockquote className="relative mx-auto max-w-3xl px-5 py-14 text-center sm:py-24" data-reveal>
        <p className="font-heading text-[1.7rem] leading-snug text-balance sm:text-4xl">{m.verse}</p>
        <footer className="mt-4 text-[var(--gilt)]">{m.verseRef}</footer>
      </blockquote>

      {/* His life story, in the family's own words, along a thread of gold */}
      <section id="story" className="life relative scroll-mt-16 px-4 pb-16 sm:pb-24">
        <h2 className="mx-auto mb-14 max-w-3xl text-center font-heading text-4xl font-semibold sm:mb-20 sm:text-6xl" data-reveal>{m.storyTitle}</h2>
        <div lang={locale} className="relative mx-auto max-w-6xl">
          <span className="life-path left-[7px] lg:left-1/2 lg:-translate-x-1/2" aria-hidden />
          <ol className="space-y-14 lg:space-y-24">
            {bio.paragraphs.map((para, i) => {
              const photo = beside[i];
              const flip = i % 2 === 1;
              return (
                <li key={m.chapters[i]} className="relative grid items-center gap-6 pl-9 lg:grid-cols-2 lg:gap-24 lg:pl-0">
                  <span className="absolute top-3 left-0 size-[17px] rounded-full border-[3px] border-gold bg-[var(--light)] shadow-[0_0_22px_4px_var(--light)] lg:top-1/2 lg:left-1/2 lg:-translate-x-1/2" aria-hidden />
                  <div className={cn(flip && "lg:order-2")} data-reveal={flip ? "right" : "left"}>
                    <h3 className="mb-4 font-heading text-3xl font-semibold text-[var(--gilt)] sm:text-4xl">{m.chapters[i]}</h3>
                    <div className="heaven-card rounded-lg p-5 sm:p-8">
                      <p className="text-[1.05rem] leading-[1.85]">{para}</p>
                    </div>
                  </div>
                  {photo ? (
                    <figure className={cn("mx-auto w-full max-w-sm", flip && "lg:order-1")} data-reveal="zoom">
                      <Image src={photo.src} alt={photo.caption} width={photo.w} height={photo.h} sizes="(min-width: 1024px) 384px, 90vw" className="aspect-[4/5] w-full rounded-t-full rounded-b-lg border-[3px] border-white object-cover object-top shadow-[0_30px_60px_-30px_oklch(0.35_0.09_250/0.75)] outline outline-gold/60 dark:border-gold/50" />
                    </figure>
                  ) : (
                    <div className="hidden justify-center lg:flex" data-reveal="zoom">
                      <SacredCross name="circles" sizes="260px" className="h-96 drop-shadow-[0_20px_24px_oklch(0.35_0.06_80/0.4)]" />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Above the clouds: every candle lit for him becomes a star in a cross of light */}
      <section className="vigil relative overflow-clip px-4 pt-24 pb-40 text-center sm:pt-36 sm:pb-56">
        <span className="vigil-light" aria-hidden />
        <span className="vigil-rays" aria-hidden />
        <Dove className="top-[12%] left-0 w-14 sm:w-24" style={{ "--dur": "32s", "--delay": "1s" } as React.CSSProperties} />
        <Dove className="top-[30%] left-0 w-9 sm:w-16" style={{ "--dur": "38s", "--delay": "8s" } as React.CSSProperties} />
        <div className="cloud-veil" aria-hidden>
          <span className="cloud cloud-drift top-[8%] -left-[30%] h-[26%] w-[72%] opacity-80" style={{ "--dur": "74s" } as React.CSSProperties} />
          <span className="cloud cloud-drift top-[20%] -right-[32%] h-[28%] w-[74%] opacity-80" style={{ "--dur": "62s" } as React.CSSProperties} />
          <span className="cloud cloud-drift bottom-[6%] -left-[22%] h-[34%] w-[88%]" />
          <span className="cloud cloud-drift -right-[22%] bottom-[4%] h-[36%] w-[90%]" style={{ "--dur": "66s" } as React.CSSProperties} />
        </div>
        <div className="relative">
          <h2 className="font-heading text-4xl font-semibold sm:text-6xl" data-reveal>{m.lightTitle}</h2>
          <p className="mx-auto mt-3 max-w-md text-[var(--ink-soft)] sm:text-lg" data-reveal>{m.lightBody}</p>
          <Vigil labels={{ light: m.light, lit: m.lit, complete: m.complete, hint: m.vigilHint }} />
        </div>
      </section>

      {/* A morning without evening */}
      <section className="glory relative overflow-clip px-4 pt-20 pb-24 text-center sm:pt-28 sm:pb-36">
        <span className="glory-rays" aria-hidden />
        <div className="cloud-veil" aria-hidden>
          <span className="cloud cloud-drift -left-[25%] bottom-[4%] h-[52%] w-[95%]" />
          <span className="cloud cloud-drift -right-[25%] bottom-0 h-[56%] w-[95%]" style={{ "--dur": "70s" } as React.CSSProperties} />
        </div>
        <div className="relative" data-reveal="zoom">
          <SacredCross name="wheel" sizes="220px" className="mx-auto h-56 drop-shadow-[0_0_50px_var(--light)] sm:h-72" />
          <p className="mx-auto mt-8 max-w-3xl font-heading text-3xl leading-snug font-semibold text-balance sm:text-5xl">{bio.prayer}</p>
        </div>
      </section>

      <section className="relative px-4 pt-6 pb-20 sm:pb-28">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center" data-reveal>
            <h2 className="font-heading text-4xl font-semibold sm:text-5xl">{m.galleryTitle}</h2>
            <p className="mx-auto mt-4 max-w-2xl text-[var(--ink-soft)]">{m.galleryBody}</p>
          </div>
          <MemorialGallery photos={photos} labels={m} />
        </div>
      </section>
    </div>
  );
}
