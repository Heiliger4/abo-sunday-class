import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BellRing, CalendarClock, CalendarDays, ChevronDown, MapPin, Megaphone, NotebookPen, Phone, Pin } from "lucide-react";
import { EthiopianCross } from "@/components/brand/ethiopian-cross";
import { PageHero } from "@/components/site/page-hero";
import { formatDate, getDictionary, lp, pick, type Dictionary, type Locale } from "@/i18n";
import { toGeez } from "@/lib/geez";
import { getLocale } from "@/lib/i18n-server";
import { cachedAddisToday } from "@/lib/programs";
import { pageSeo } from "@/lib/seo";
import { getPublicAnnouncements, getSiteSettings, siteCoords } from "@/lib/site";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return pageSeo({ locale, path: "/announcements", title: t.nav.announcements, description: `${t.home.announcementsTitle} · ${t.meta.description}` });
}

type Notice = Awaited<ReturnType<typeof getPublicAnnouncements>>[number];

const DAY = 86_400_000;
/** Whole days from `today` (YYYY-MM-DD) to the event date. */
const daysUntil = (eventDate: string, today: string) => Math.round((Date.parse(eventDate) - Date.parse(today)) / DAY);

function countdown(t: Dictionary, n: number) {
  if (n < 0) return t.notices.ended;
  if (n === 0) return t.notices.today;
  if (n === 1) return t.notices.tomorrow;
  return t.notices.inDays.replace("{n}", String(n));
}

export default async function AnnouncementsPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const [items, today, site] = await Promise.all([getPublicAnnouncements(50), cachedAddisToday(), getSiteSettings()]);

  const pinned = items.filter((a) => a.pinned);
  const rest = items.filter((a) => !a.pinned);
  const upcoming = rest.filter((a) => a.eventDate && a.eventDate >= today).sort((a, b) => a.eventDate!.localeCompare(b.eventDate!));
  const general = rest.filter((a) => !a.eventDate);
  const past = rest.filter((a) => a.eventDate && a.eventDate < today);
  const coords = siteCoords(site);
  const directions = coords ? `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}` : null;

  return (
    <>
      <PageHero eyebrow={t.home.announcementsEyebrow} title={t.home.announcementsTitle} subtitle={t.notices.sideBody} />
      <section className="relative bg-parchment py-16 sm:py-20">
        <div className="bg-lattice pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        {items.length === 0 ? (
          <div className="relative mx-auto max-w-xl px-4 py-16 text-center">
            <BellRing className="mx-auto size-10 text-gold" />
            <p className="mt-4 font-heading text-2xl">{t.home.noAnnouncements}</p>
          </div>
        ) : (
          <div className="relative mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:px-8">
            <div className="min-w-0 space-y-12">
              {pinned.length ? (
                <div className="space-y-6">
                  {pinned.map((a) => (
                    <FeaturedNotice key={a.id} a={a} t={t} locale={locale} today={today} />
                  ))}
                </div>
              ) : null}
              {upcoming.length ? (
                <Group icon={<CalendarClock className="size-5" />} title={t.notices.upcoming} count={upcoming.length}>
                  {upcoming.map((a, i) => (
                    <NoticeCard key={a.id} a={a} t={t} locale={locale} today={today} index={i} />
                  ))}
                </Group>
              ) : null}
              {general.length ? (
                <Group icon={<Megaphone className="size-5" />} title={t.notices.general} count={general.length}>
                  {general.map((a, i) => (
                    <NoticeCard key={a.id} a={a} t={t} locale={locale} today={today} index={i} />
                  ))}
                </Group>
              ) : null}
              {past.length ? (
                <details className="group/past rounded-xl border border-border bg-card/70">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-heading text-xl font-semibold [&::-webkit-details-marker]:hidden">
                    <span className="inline-flex items-center gap-2">
                      <CalendarDays className="size-5 text-muted-foreground" /> {t.notices.past}
                      <span className="rounded-full bg-muted px-2 py-0.5 font-sans text-xs font-medium text-muted-foreground">{past.length}</span>
                    </span>
                    <ChevronDown className="size-5 transition-transform group-open/past:rotate-180" />
                  </summary>
                  <div className="grid gap-4 border-t border-border p-4 sm:p-5">
                    {past.map((a, i) => (
                      <NoticeCard key={a.id} a={a} t={t} locale={locale} today={today} index={i} muted />
                    ))}
                  </div>
                </details>
              ) : null}
            </div>

            <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
              <div className="relative overflow-hidden rounded-xl bg-night p-6 text-white shadow-xl ring-1 ring-gold/30">
                <EthiopianCross className="absolute -right-10 -bottom-10 size-44 text-gold/10" strokeWidth={0.8} />
                <BellRing className="size-7 text-gold" />
                <h2 className="mt-3 font-heading text-2xl font-semibold">{t.notices.sideTitle}</h2>
                <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
                  {[
                    [pinned.length, t.notices.pinned],
                    [upcoming.length, t.notices.upcoming],
                    [general.length, t.notices.general],
                  ].map(([n, label]) => (
                    <div key={String(label)} className="rounded-lg bg-white/[0.06] px-1 py-3 ring-1 ring-white/10">
                      <dt className="sr-only">{label}</dt>
                      <dd className="font-heading text-3xl leading-none text-gold">{locale === "am" ? toGeez(Number(n)) || "0" : n}</dd>
                      <dd className="mt-1.5 text-[10px] leading-tight tracking-wider text-white/65 uppercase">{label}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-6 grid gap-2">
                  <SideLink href={lp(locale, "/schedule")} icon={<CalendarClock className="size-4" />}>
                    {t.notices.seeSchedule}
                  </SideLink>
                  <SideLink href={lp(locale, "/blog")} icon={<NotebookPen className="size-4" />}>
                    {t.notices.readBlog}
                  </SideLink>
                </div>
              </div>

              <div className="rounded-xl border border-gold/30 bg-card p-6 shadow-sm">
                <h2 className="inline-flex items-center gap-2 font-heading text-xl font-semibold">
                  <MapPin className="size-5 text-gold" /> {t.notices.visit}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{pick(locale, site.address, site.addressAm)}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {directions ? (
                    <a href={directions} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90">
                      {t.signIn.inPersonDirections} <ArrowRight className="size-4" />
                    </a>
                  ) : null}
                  {site.phone ? (
                    <a href={`tel:${site.phone.replace(/\s+/g, "")}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium hover:border-gold">
                      <Phone className="size-4" /> {t.notices.call}
                    </a>
                  ) : null}
                </div>
              </div>
            </aside>
          </div>
        )}
      </section>
    </>
  );
}

function Group({ icon, title, count, children }: { icon: React.ReactNode; title: string; count: number; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-5 flex items-center gap-3 font-heading text-2xl font-semibold sm:text-3xl">
        <span className="grid size-10 place-items-center rounded-full bg-gold/15 text-gold ring-1 ring-gold/40">{icon}</span>
        {title}
        <span className="rounded-full bg-muted px-2.5 py-0.5 font-sans text-xs font-medium text-muted-foreground">{count}</span>
        <span className="gold-hairline ml-2 flex-1" aria-hidden />
      </h2>
      <div className="grid gap-5">{children}</div>
    </section>
  );
}

function SideLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link href={href} className="group flex min-h-11 items-center gap-2.5 rounded-md bg-white/[0.06] px-3 text-sm font-medium ring-1 ring-white/10 transition-colors hover:bg-gold hover:text-night">
      {icon}
      <span className="flex-1">{children}</span>
      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

function DateTile({ a, locale, className }: { a: Notice; locale: Locale; className?: string }) {
  const d = a.eventDate ?? a.createdAt;
  return (
    <div className={cn("flex shrink-0 flex-col items-center justify-center rounded-lg text-center", className)}>
      <span className="text-[10px] font-semibold tracking-[0.2em] uppercase opacity-75">{formatDate(locale, d, { weekday: "short" })}</span>
      <span className="my-1 font-heading text-4xl leading-none font-semibold">{formatDate(locale, d, { day: "numeric" })}</span>
      <span className="text-[11px] tracking-wider uppercase opacity-80">{formatDate(locale, d, { month: "short", year: "numeric" })}</span>
    </div>
  );
}

function Countdown({ n, t, dark }: { n: number; t: Dictionary; dark?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
        n < 0 ? "bg-muted text-muted-foreground" : n <= 1 ? "bg-gold text-night" : dark ? "bg-white/10 text-gold ring-1 ring-gold/40" : "bg-gold/15 text-primary ring-1 ring-gold/40 dark:text-gold",
      )}
    >
      <CalendarClock className="size-3.5" /> {countdown(t, n)}
    </span>
  );
}

function FeaturedNotice({ a, t, locale, today }: { a: Notice; t: Dictionary; locale: Locale; today: string }) {
  const n = a.eventDate ? daysUntil(a.eventDate, today) : null;
  return (
    <article data-reveal className="relative overflow-hidden rounded-xl bg-night text-white shadow-2xl ring-1 ring-gold/40">
      <div className="tilet" aria-hidden />
      <EthiopianCross className="absolute -top-16 -right-16 size-72 text-gold/[0.08]" strokeWidth={0.7} />
      <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:p-8">
        <DateTile a={a} locale={locale} className="w-24 self-start bg-gold py-4 text-night shadow-lg" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-1 text-xs font-semibold tracking-wider text-gold uppercase ring-1 ring-gold/40">
              <Pin className="size-3.5" /> {t.notices.featured}
            </span>
            {n !== null ? <Countdown n={n} t={t} dark /> : null}
          </div>
          <h2 className="mt-4 font-heading text-3xl leading-tight font-semibold text-balance sm:text-4xl">{pick(locale, a.titleEn, a.titleAm)}</h2>
          <p className="mt-4 text-base leading-relaxed whitespace-pre-line text-white/80 sm:text-lg">{pick(locale, a.bodyEn, a.bodyAm)}</p>
          <p className="mt-6 text-xs text-white/50">{t.notices.posted.replace("{d}", formatDate(locale, a.createdAt, { day: "numeric", month: "long", year: "numeric" }))}</p>
        </div>
      </div>
    </article>
  );
}

function NoticeCard({ a, t, locale, today, index, muted }: { a: Notice; t: Dictionary; locale: Locale; today: string; index: number; muted?: boolean }) {
  const n = a.eventDate ? daysUntil(a.eventDate, today) : null;
  const isEvent = n !== null;
  return (
    <article
      data-reveal
      style={{ "--d": (index % 4) * 90 } as React.CSSProperties}
      className={cn(
        "group relative flex flex-col gap-5 overflow-hidden rounded-xl border border-border bg-card p-5 shadow-sm transition-all duration-500 hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-lg sm:flex-row sm:p-6",
        muted && "opacity-75",
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1", isEvent ? "bg-gold" : "bg-primary")} aria-hidden />
      <DateTile
        a={a}
        locale={locale}
        className={cn("w-20 self-start py-3", isEvent ? "bg-night text-gold" : "bg-primary text-primary-foreground dark:bg-night-soft dark:text-gold")}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {isEvent ? <CalendarDays className="size-3.5" /> : <Megaphone className="size-3.5" />}
            {isEvent ? t.notices.event : t.notices.notice}
          </span>
          {n !== null ? <Countdown n={n} t={t} /> : null}
        </div>
        <h3 className="mt-3 font-heading text-2xl leading-snug font-semibold">{pick(locale, a.titleEn, a.titleAm)}</h3>
        <p className="mt-2 leading-relaxed whitespace-pre-line text-muted-foreground">{pick(locale, a.bodyEn, a.bodyAm)}</p>
        <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {a.eventDate ? (
            <span className="inline-flex items-center gap-1.5 font-medium text-primary dark:text-gold">
              <CalendarDays className="size-3.5" />
              {formatDate(locale, a.eventDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </span>
          ) : null}
          <span>{t.notices.posted.replace("{d}", formatDate(locale, a.createdAt))}</span>
        </p>
      </div>
    </article>
  );
}
