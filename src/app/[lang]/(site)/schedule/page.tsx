import type { Metadata } from "next";
import { CalendarDays, ChevronDown } from "lucide-react";
import { EthiopianCross } from "@/components/brand/ethiopian-cross";
import { PageHero } from "@/components/site/page-hero";
import { ProgramTimeline } from "@/components/site/program-timeline";
import { formatDate, getDictionary, pick, type Dictionary, type Locale } from "@/i18n";
import { getLocale } from "@/lib/i18n-server";
import { cachedAddisToday, getPublicPrograms } from "@/lib/programs";
import { jsonLd, pageSeo, SITE_URL } from "@/lib/seo";
import { getSiteSettings } from "@/lib/site";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return pageSeo({ locale, path: "/schedule", title: t.programs.title, description: t.programs.subtitle });
}

type Program = Awaited<ReturnType<typeof getPublicPrograms>>["upcoming"][number];

export default async function SchedulePage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const today = await cachedAddisToday();
  const [{ upcoming, past }, site] = await Promise.all([getPublicPrograms(today), getSiteSettings()]);
  const todays = upcoming.filter((p) => p.date === today);
  const later = upcoming.filter((p) => p.date !== today);
  const am = locale === "am";
  const labels = { now: t.programs.now, nextUp: t.programs.nextUp, done: t.programs.done, lead: t.programs.lead, seeDetails: t.programs.seeDetails, hideDetails: t.programs.hideDetails };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd({
            "@context": "https://schema.org",
            "@graph": upcoming.slice(0, 10).map((p) => ({
              "@type": "Event",
              name: pick(locale, p.titleEn, p.titleAm),
              startDate: p.steps[0] ? `${p.date}T${p.steps[0].start}:00+03:00` : p.date,
              endDate: p.steps.at(-1)?.end ? `${p.date}T${p.steps.at(-1)!.end}:00+03:00` : undefined,
              eventStatus: "https://schema.org/EventScheduled",
              eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
              location: { "@type": "Place", name: site.nameEn, address: site.address },
              organizer: { "@type": "Organization", name: site.nameEn, url: SITE_URL },
            })),
          }),
        }}
      />
      <PageHero eyebrow={t.programs.eyebrow} title={t.programs.title} subtitle={t.programs.subtitle} />
      <section className="bg-parchment min-h-[50vh] py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          {upcoming.length + past.length === 0 ? (
            <div className="py-20 text-center text-muted-foreground">
              <EthiopianCross className="mx-auto size-14 text-gold/60" strokeWidth={1.6} />
              <p className="mt-6 text-lg">{t.programs.noPrograms}</p>
            </div>
          ) : null}

          {/* Quick jump between days */}
          {upcoming.length > 1 ? (
            <nav className="mb-10 flex gap-2 overflow-x-auto pb-2" aria-label={t.programs.upcoming}>
              {upcoming.map((p) => (
                <a
                  key={p.id}
                  href={`#p-${p.id}`}
                  className={cn(
                    "shrink-0 rounded-lg border px-4 py-2 text-center transition hover:border-gold",
                    p.date === today ? "border-gold bg-gold/15" : "border-border bg-card",
                  )}
                >
                  <span className="block text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
                    {p.date === today ? t.programs.today : formatDate(locale, p.date, { weekday: "short" })}
                  </span>
                  <span className="font-heading text-lg font-semibold">{formatDate(locale, p.date, { day: "numeric", month: "short" })}</span>
                </a>
              ))}
            </nav>
          ) : null}

          {todays.map((p) => (
            <ProgramBlock key={p.id} p={p} t={t} locale={locale} am={am} labels={labels} highlight />
          ))}

          {later.length ? (
            <>
              <h2 className="mt-14 mb-6 flex items-center gap-3 text-xs font-semibold tracking-[0.25em] text-primary uppercase dark:text-gold">
                <CalendarDays className="size-4" /> {t.programs.upcoming}
              </h2>
              <div className="space-y-10">
                {later.map((p) => (
                  <ProgramBlock key={p.id} p={p} t={t} locale={locale} am={am} labels={labels} />
                ))}
              </div>
            </>
          ) : null}

          {past.length ? (
            <>
              <h2 className="mt-16 mb-4 text-xs font-semibold tracking-[0.25em] text-muted-foreground uppercase">{t.programs.past}</h2>
              <div className="space-y-2">
                {past.map((p) => (
                  <details key={p.id} id={`p-${p.id}`} className="group rounded-lg border border-border bg-card">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                      <span>
                        <span className="font-heading text-lg font-semibold">{pick(locale, p.titleEn, p.titleAm)}</span>
                        <span className="ml-3 text-sm text-muted-foreground">{formatDate(locale, p.date, { weekday: "short", day: "numeric", month: "long", year: "numeric" })}</span>
                      </span>
                      <ChevronDown className="size-4 text-muted-foreground transition group-open:rotate-180" />
                    </summary>
                    <div className="border-t border-border p-4">
                      <ProgramTimeline date={p.date} steps={p.steps} am={am} labels={labels} />
                    </div>
                  </details>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </section>
    </>
  );
}

function ProgramBlock({
  p,
  t,
  locale,
  am,
  labels,
  highlight = false,
}: {
  p: Program;
  t: Dictionary;
  locale: Locale;
  am: boolean;
  labels: React.ComponentProps<typeof ProgramTimeline>["labels"];
  highlight?: boolean;
}) {
  const note = pick(locale, p.noteEn, p.noteAm);
  return (
    <section id={`p-${p.id}`} className={cn("scroll-mt-24 rounded-xl border p-5 shadow-sm sm:p-8", highlight ? "border-gold/60 bg-card shadow-xl shadow-gold/10" : "border-border bg-card")} data-reveal>
      <header className="mb-8 flex flex-wrap items-center gap-5">
        <div className="grid w-20 shrink-0 place-items-center rounded-lg bg-night py-3 text-center text-white">
          <span className="text-[10px] tracking-[0.2em] text-white/70 uppercase">{formatDate(locale, p.date, { weekday: "short" })}</span>
          <span className="font-heading text-3xl leading-none text-gold">{formatDate(locale, p.date, { day: "numeric" })}</span>
          <span className="mt-1 text-[10px] tracking-wider uppercase">{formatDate(locale, p.date, { month: "short" })}</span>
        </div>
        <div className="min-w-0 flex-1">
          {highlight ? <p className="text-xs font-semibold tracking-[0.25em] text-gold uppercase">{t.programs.today}</p> : null}
          <h2 className="font-heading text-3xl font-semibold text-balance">{pick(locale, p.titleEn, p.titleAm)}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {formatDate(locale, p.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · {t.programs.steps.replace("{n}", String(p.steps.length))}
          </p>
        </div>
      </header>
      {note ? <p className="mb-8 rounded-lg border-l-2 border-gold bg-gold/[0.07] px-4 py-3 leading-relaxed whitespace-pre-line">{note}</p> : null}
      <ProgramTimeline date={p.date} steps={p.steps} am={am} labels={labels} />
    </section>
  );
}
