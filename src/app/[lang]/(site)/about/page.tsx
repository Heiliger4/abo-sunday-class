import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Flame, HandHeart, Heart } from "lucide-react";
import { EthiopianCross } from "@/components/brand/ethiopian-cross";
import { AngelDivider } from "@/components/site/angel-divider";
import { PageHero } from "@/components/site/page-hero";
import { getDictionary, lp } from "@/i18n";
import { COMMANDMENTS } from "@/lib/commandments";
import { toGeez } from "@/lib/geez";
import { getLocale } from "@/lib/i18n-server";
import { jsonLd, pageSeo } from "@/lib/seo";
import { getSiteSettings } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return pageSeo({
    locale,
    path: "/about",
    title: t.about.title,
    description: `${t.about.storyTitle}. ${t.about.commandmentsTitle} · ${t.about.artTitle}.`,
  });
}

const VALUE_ICONS = [Flame, BookOpen, Heart, HandHeart];

export default async function AboutPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const s = await getSiteSettings();
  const name = locale === "am" ? s.nameAm || s.nameEn : s.nameEn;
  const about = locale === "am" ? s.aboutAm || s.aboutEn : s.aboutEn;
  const mission = locale === "am" ? s.missionAm || s.missionEn : s.missionEn;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@type": "AboutPage",
            name: t.about.title,
            about: { "@type": "EducationalOrganization", name },
            inLanguage: locale,
          }),
        }}
      />
      <PageHero eyebrow={t.about.eyebrow} title={t.about.title} subtitle={locale === "am" ? s.taglineAm || s.taglineEn : s.taglineEn} />

      {/* Story */}
      <section className="bg-parchment relative overflow-hidden py-24 sm:py-32">
        <div className="mx-auto grid max-w-7xl items-center gap-16 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div data-reveal="left">
            <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.25em] text-primary uppercase dark:text-gold">
              <EthiopianCross className="size-4 text-gold" strokeWidth={2.6} />
              {t.about.storyEyebrow}
            </p>
            <h2 className="mt-4 font-heading text-4xl leading-tight font-semibold text-balance sm:text-5xl">{t.about.storyTitle}</h2>
            <div className="mt-6 h-px w-24 bg-gradient-to-r from-gold to-transparent" />
            <p className="mt-6 text-lg leading-relaxed whitespace-pre-line text-muted-foreground">{about}</p>
            {mission ? (
              <blockquote className="mt-8 rounded-xl border border-gold/30 bg-card p-6 shadow-sm">
                <p className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">{t.about.mission}</p>
                <p className="mt-3 font-heading text-2xl leading-snug">{mission}</p>
              </blockquote>
            ) : null}
            {s.foundedYear ? (
              <p className="mt-8 text-sm text-muted-foreground">
                {t.about.founded}{" "}
                <span className="font-heading text-3xl font-semibold text-primary dark:text-gold">{s.foundedYear}</span>
              </p>
            ) : null}
          </div>
          <div className="relative" data-reveal="right">
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-xl shadow-2xl ring-1 ring-gold/30">
              <Image src="/images/church-facade.jpg" alt={name} fill sizes="(min-width: 1024px) 40vw, 90vw" className="object-cover" />
            </div>
            <figure className="absolute -bottom-10 -left-6 w-44 rotate-[-4deg] bg-[oklch(0.975_0.012_85)] p-2 pb-3 shadow-2xl sm:w-56">
              <div className="relative aspect-[1292/1400]">
                <Image src="/images/art/fresco-mary-lalibela.jpg" alt="" fill sizes="224px" className="object-cover" />
              </div>
            </figure>
          </div>
        </div>
      </section>

      <AngelDivider band={2} />

      {/* The Ten Commandments */}
      <section id="commandments" className="relative isolate scroll-mt-20 overflow-hidden bg-[oklch(0.12_0.012_60)] py-24 text-white sm:py-32">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,oklch(0.3_0.06_75/0.35),transparent_65%)]" aria-hidden />
        <EthiopianCross
          className="commandments-cross pointer-events-none absolute top-1/2 left-1/2 -z-10 size-[min(52rem,120vw)] -translate-x-1/2 -translate-y-1/2 text-gold/[0.13]"
          strokeWidth={1}
        />
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="rounded-sm border border-gold/45 p-6 shadow-[inset_0_0_0_6px_oklch(0.12_0.012_60),inset_0_0_0_7px_color-mix(in_oklch,var(--gold)_25%,transparent)] sm:p-12">
            <header className="text-center" data-reveal>
              <p className="text-xs font-semibold tracking-[0.3em] text-gold/80 uppercase">{t.about.commandmentsEyebrow}</p>
              <h2 lang="am" className="gold-glow mt-4 font-heading text-5xl font-bold text-gold sm:text-7xl">
                አሥርቱ ትእዛዛት
              </h2>
              {locale !== "am" ? <p className="mt-3 font-heading text-2xl text-white/80 italic">{t.about.commandmentsTitle}</p> : null}
              <p className="mx-auto mt-6 max-w-2xl leading-relaxed text-white/65">{t.about.commandmentsIntro}</p>
            </header>
            <ol className="mt-14 grid gap-x-12 gap-y-8 md:grid-cols-2">
              {COMMANDMENTS.map((c, i) => (
                <li key={c.am} className="flex gap-5" data-reveal style={{ "--d": (i % 2) * 90 } as React.CSSProperties}>
                  <span className="gold-glow w-10 shrink-0 text-center font-heading text-4xl leading-none font-bold text-gold" aria-hidden>
                    {toGeez(i + 1)}
                  </span>
                  <div className="border-b border-gold/15 pb-6">
                    <p lang="am" className="font-heading text-2xl leading-snug text-[oklch(0.86_0.11_85)]">
                      {c.am}
                    </p>
                    {locale !== "am" ? <p className="mt-1.5 text-white/80">{c.en}</p> : null}
                    <p className="mt-2 text-xs tracking-wide text-white/45">{locale === "am" ? c.refAm : c.refEn}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Sacred art */}
      <section className="relative overflow-hidden py-24 sm:py-32">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:px-8">
          <figure className="relative" data-reveal="left">
            <div className="relative aspect-[1400/1156] overflow-hidden rounded-xl bg-night shadow-2xl ring-1 ring-gold/30">
              <Image src="/images/art/icon-mary-triptych.jpg" alt={t.about.artTitle} fill sizes="(min-width: 1024px) 55vw, 95vw" className="object-cover" />
            </div>
            <div className="absolute -right-4 -bottom-8 hidden w-40 rotate-3 overflow-hidden rounded-md shadow-2xl ring-4 ring-background sm:block">
              <div className="relative aspect-[1400/987]">
                <Image src="/images/art/icon-george-mary.jpg" alt="" fill sizes="160px" className="object-cover" />
              </div>
            </div>
          </figure>
          <div data-reveal="right">
            <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.25em] text-primary uppercase dark:text-gold">
              <EthiopianCross className="size-4 text-gold" strokeWidth={2.6} />
              {t.about.artEyebrow}
            </p>
            <h2 className="mt-4 font-heading text-4xl font-semibold sm:text-5xl">{t.about.artTitle}</h2>
            <div className="mt-6 h-px w-24 bg-gradient-to-r from-gold to-transparent" />
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{t.about.artBody}</p>
            <p className="mt-6 text-xs text-muted-foreground/80">{t.about.artCredit}</p>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-parchment py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center" data-reveal>
            <p className="text-xs font-semibold tracking-[0.25em] text-primary uppercase dark:text-gold">{t.about.valuesEyebrow}</p>
            <h2 className="mt-4 font-heading text-4xl font-semibold sm:text-5xl">{t.about.valuesTitle}</h2>
          </div>
          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {t.about.values.map((v, i) => {
              const Icon = VALUE_ICONS[i % VALUE_ICONS.length];
              return (
                <div key={v.title} data-reveal style={{ "--d": i * 80 } as React.CSSProperties} className="rounded-xl border border-border bg-card p-7 shadow-sm">
                  <span className="grid size-12 place-items-center rounded-md bg-night text-gold">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-5 font-heading text-2xl font-semibold">{v.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{v.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <AngelDivider band={1} />

      {/* Visit */}
      <section className="relative overflow-hidden bg-night py-20 text-center text-white">
        <div className="mx-auto max-w-2xl px-4" data-reveal>
          <EthiopianCross className="mx-auto size-14 text-gold" strokeWidth={2} />
          <h2 className="mt-6 font-heading text-4xl font-semibold sm:text-5xl">{t.about.visitTitle}</h2>
          <p className="mt-4 text-lg text-white/70">{t.about.visitBody}</p>
          <Link
            href={lp(locale, "/sign-in")}
            className="mt-8 inline-flex items-center gap-2 rounded-md bg-gold px-6 py-3 font-semibold text-night shadow-lg shadow-gold/20 transition hover:brightness-110"
          >
            {t.about.visitCta} <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
