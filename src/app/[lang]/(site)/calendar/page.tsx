import type { Metadata } from "next";
import { AngelDivider } from "@/components/site/angel-divider";
import { ChurchCalendar } from "@/components/site/church-calendar";
import { PageHero } from "@/components/site/page-hero";
import { formatDate, getDictionary, type Locale } from "@/i18n";
import { fastsOfYear, feastsOfYear, fromTime, MONTHS } from "@/lib/ethiopian";
import { toGeez } from "@/lib/geez";
import { getLocale } from "@/lib/i18n-server";
import { cachedAddisToday } from "@/lib/programs";
import { jsonLd, pageSeo } from "@/lib/seo";
import { cn } from "@/lib/utils";

const DAY = 86_400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return pageSeo({ locale, path: "/calendar", title: t.cal.metaTitle, description: t.cal.metaDescription });
}

function ethText(locale: Locale, t: number) {
  const e = fromTime(t);
  return locale === "am" ? `${MONTHS[e.m - 1].am} ${toGeez(e.d)}` : `${MONTHS[e.m - 1].en} ${e.d}`;
}

export default async function CalendarPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const today = await cachedAddisToday();
  const now = Date.parse(`${today}T00:00:00Z`);
  const year = fromTime(now).y;
  const tx = (v: { en: string; am: string }) => (locale === "am" ? v.am : v.en);

  // The current and next year, so the lists stay useful right up to Pagume.
  const fasts = [...fastsOfYear(year), ...fastsOfYear(year + 1)].filter((f) => f.to >= now).slice(0, 6);
  const feasts = [...feastsOfYear(year), ...feastsOfYear(year + 1)].filter((f) => f.major && f.t >= now).slice(0, 10);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: t.cal.upcomingFeasts,
          itemListElement: feasts.map((f, i) => ({ "@type": "ListItem", position: i + 1, name: `${tx(f.name)}, ${iso(f.t)}` })),
        })}
      />
      <PageHero eyebrow={t.cal.eyebrow} title={t.cal.title} subtitle={t.cal.subtitle} />
      <section className="bg-parchment py-10 sm:py-16">
        <div className="mx-auto max-w-6xl px-3 sm:px-6 lg:px-8">
          <ChurchCalendar key={today} today={today} locale={locale} labels={t.cal.ui} />
        </div>
      </section>

      <AngelDivider band={2} />

      <section className="py-14 sm:py-20">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <h2 className="font-heading text-3xl font-semibold sm:text-4xl">{t.cal.fasts}</h2>
            <p className="mt-2 text-muted-foreground">{t.cal.fastsBody}</p>
            <ul className="mt-6 space-y-3">
              {fasts.map((f) => {
                const active = f.from <= now;
                const n = Math.round((f.to - f.from) / DAY) + 1;
                return (
                  <li key={`${f.key}-${f.from}`} className={cn("rounded-lg border bg-card p-4 sm:p-5", active ? "border-fast/60 ring-1 ring-fast/30" : "border-border")}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <h3 className="font-heading text-xl font-semibold">{tx(f.name)}</h3>
                      <span className={cn("text-sm font-medium", active ? "text-fast" : "text-muted-foreground")}>
                        {active ? t.cal.dayOf.replace("{a}", String(Math.round((now - f.from) / DAY) + 1)).replace("{b}", String(n)) : n === 1 ? t.cal.oneDay : t.cal.days.replace("{n}", String(n))}
                      </span>
                    </div>
                    <p className="mt-1 text-sm">
                      {ethText(locale, f.from)}
                      {n > 1 ? ` - ${ethText(locale, f.to)}` : ""} <span className="text-muted-foreground">({formatDate(locale, iso(f.from))}{n > 1 ? ` - ${formatDate(locale, iso(f.to))}` : ""})</span>
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{tx(f.note)}</p>
                  </li>
                );
              })}
            </ul>
          </div>
          <div>
            <h2 className="font-heading text-3xl font-semibold sm:text-4xl">{t.cal.upcomingFeasts}</h2>
            <p className="mt-2 text-muted-foreground">{t.cal.feastsBody}</p>
            <ul className="mt-6 divide-y divide-border rounded-lg border border-border bg-card">
              {feasts.map((f) => {
                const n = Math.round((f.t - now) / DAY);
                return (
                  <li key={`${f.key}-${f.t}`} className="flex items-center justify-between gap-4 p-4">
                    <div className="min-w-0">
                      <h3 className="font-heading text-lg leading-snug font-semibold">{tx(f.name)}</h3>
                      <p className="text-sm text-muted-foreground">
                        {ethText(locale, f.t)} · {formatDate(locale, iso(f.t), { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-gold/15 px-2.5 py-1 text-xs font-semibold whitespace-nowrap">
                      {n === 0 ? t.notices.today : n === 1 ? t.notices.tomorrow : t.notices.inDays.replace("{n}", String(n))}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="text-sm text-muted-foreground lg:col-span-2">{t.cal.disclaimer}</p>
        </div>
      </section>
    </>
  );
}
