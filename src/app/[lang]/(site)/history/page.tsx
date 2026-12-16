import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-hero";
import { ShowcaseGate, Timeline } from "@/components/site/showcase";
import { publishedHistory, publishedPhotos } from "@/domain/showcase";
import { getDictionary } from "@/i18n";
import { getLocale } from "@/lib/i18n-server";
import { pageSeo } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const L = getDictionary(locale).pillars.showcase;
  return pageSeo({ locale, path: "/history", title: L.history, description: L.historyIntro });
}

export default async function HistoryPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const L = t.pillars.showcase;
  const [events, photos] = await Promise.all([publishedHistory(), publishedPhotos()]);
  return (
    <ShowcaseGate locale={locale}>
      <PageHero eyebrow={L.historyEyebrow} title={L.history} subtitle={L.historyIntro} />
      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        {events.length ? <Timeline events={events} photos={photos} locale={locale} t={t} /> : <p className="py-16 text-center text-lg text-muted-foreground">{L.emptyHistory}</p>}
      </section>
    </ShowcaseGate>
  );
}
