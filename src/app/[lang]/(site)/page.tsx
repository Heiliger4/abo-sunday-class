import { mapPlace } from "@/lib/maps";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { ArrowRight, CalendarHeart, ChevronDown, Clock, Droplets, Flame, Flower2, MapPin, Plus, Quote, Sparkles, Star, Sunrise } from "lucide-react";
import { AnnouncementCard, CourseCard } from "@/components/site/cards";
import { CROSSES, SacredCross, type CrossName } from "@/components/brand/sacred-cross";
import { EthiopianCross } from "@/components/brand/ethiopian-cross";
import { CountUp } from "@/components/count-up";
import { AngelDivider, ANGELS_CREDIT } from "@/components/site/angel-divider";
import { PostCard } from "@/components/site/post-card";
import { getLatestPosts, type PostCard as Post } from "@/lib/blog";
import { GalleryBoard } from "@/components/site/gallery-board";
import { HeroVideo } from "@/components/site/hero-video";
import { AlbumCard, ServantCard, Timeline } from "@/components/site/showcase";
import { featuredFirst, publishedAlbums, publishedHistory, publishedServants } from "@/domain/showcase";
import { ProgramIcon } from "@/components/site/program-icon";
import { formatDate, getDictionary, localTime, lp, pick, type Dictionary, type Locale } from "@/i18n";
import { getLocale } from "@/lib/i18n-server";
import {
  getHomeStats,
  getPrograms,
  getPublicAnnouncements,
  getPublishedOnlineCourses,
  getSiteSettings,
  parseSchedule,
  siteCoords,
  type ScheduleItem,
  type SiteSettings,
} from "@/lib/site";
import { nextScheduleIndex, upcomingFeasts, type FeastOccurrence } from "@/lib/calendar";
import { GALLERY } from "@/lib/gallery";
import { numeral } from "@/lib/geez";
import { jsonLd, pageSeo, SITE_URL } from "@/lib/seo";
import { parseYouTubeId } from "@/lib/youtube";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const s = await getSiteSettings();
  const name = pick(locale, s.nameEn, s.nameAm);
  const tagline = pick(locale, s.taglineEn, s.taglineAm);
  return pageSeo({ locale, path: "/", title: { absolute: `${name} · ${tagline}` }, description: t.meta.description });
}

export default async function HomePage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const [s, programs, announcements, courses, stats, posts] = await Promise.all([
    getSiteSettings(),
    getPrograms(),
    getPublicAnnouncements(4),
    getPublishedOnlineCourses(),
    getHomeStats(),
    getLatestPosts(3),
  ]);
  const videoId = parseYouTubeId(s.heroVideo) ?? "VRoPpDB9JQg";
  const schedule = parseSchedule(s.schedule);
  const [years, cal] = await Promise.all([
    yearsSince(s.foundedYear),
    calendarNow(t.home.feasts.map((f) => f.key), schedule),
  ]);

  return (
    <>
      <JsonLd s={s} t={t} locale={locale} feasts={cal.feasts} />
      <Hero t={t} locale={locale} videoId={videoId} />
      <InfoStrip
        t={t}
        locale={locale}
        service={cal.nextService >= 0 ? schedule[cal.nextService] : null}
        feast={cal.feasts[0] ?? null}
        address={pick(locale, s.address, s.addressAm)}
      />
      <Marquee text={t.home.marquee} second={t.home.marquee2} />
      <About
        t={t}
        about={pick(locale, s.aboutEn, s.aboutAm)}
        mission={pick(locale, s.missionEn, s.missionAm)}
        stats={[
          { label: t.home.statsStudents, value: stats.students },
          { label: t.home.statsTeachers, value: stats.teachers },
          { label: t.home.statsPrograms, value: stats.programs },
          { label: t.home.statsYears, value: years },
        ].filter((x) => x.value > 0)}
      />
      <Saint t={t} locale={locale} />
      <AngelDivider band={1} />
      <Programs t={t} locale={locale} programs={programs} />
      <Growth t={t} locale={locale} />
      {schedule.length ? <Schedule t={t} locale={locale} items={schedule} next={cal.nextService} /> : null}
      <AngelDivider band={2} />
      <Feasts t={t} locale={locale} occ={cal.feasts} />
      {courses.length > 0 ? <Courses t={t} locale={locale} courses={courses} /> : null}
      {s.showcasePublic ? <Showcase t={t} locale={locale} /> : null}
      <Gallery t={t} locale={locale} />
      <Crosses t={t} locale={locale} />
      <VerseBand t={t} />
      {posts.length ? <LatestPosts t={t} locale={locale} posts={posts} /> : null}
      <Announcements t={t} locale={locale} items={announcements} />
      <AngelDivider band={1} />
      <Faq t={t} locale={locale} />
      <CallToAction t={t} locale={locale} />
    </>
  );
}

/** Feast countdowns and the next service, recomputed at most every few minutes. */
async function calendarNow(feastKeys: string[], schedule: ScheduleItem[]) {
  "use cache";
  cacheLife("minutes");
  const now = Date.now();
  return { feasts: upcomingFeasts(feastKeys, now), nextService: nextScheduleIndex(schedule, now) };
}

async function yearsSince(foundedYear: string) {
  "use cache";
  const founded = Number.parseInt(foundedYear, 10);
  return Number.isFinite(founded) ? Math.max(0, new Date().getFullYear() - founded) : 0;
}

/* ───────────────────────────────── Hero ───────────────────────────────── */

function Hero({ t, locale, videoId }: { t: Dictionary; locale: Locale; videoId: string }) {
  const words = t.hero.title.split(" ");
  return (
    <section className="relative isolate mt-[65px] flex min-h-[calc(100svh-65px)] items-center sm:mt-[69px] sm:min-h-[calc(100svh-69px)] justify-center overflow-hidden bg-night-deep text-white">
      <HeroVideo
        videoId={videoId}
        poster="/images/meskel-celebration.jpg"
        labels={{ play: t.hero.play, pause: t.hero.pause, mute: t.hero.mute, unmute: t.hero.unmute }}
      />
      {/* Light mode: a soft shade only behind the words. Dark mode: the whole scene at dusk. Then slow rays of light. */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/15 to-black/45 dark:from-black/55 dark:via-black/45 dark:to-night-deep" aria-hidden />
      <div
        className="hero-shade absolute inset-0"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 size-[160vmax] -translate-x-1/2 -translate-y-1/2 opacity-[0.08] mix-blend-screen motion-safe:animate-[rays_90s_linear_infinite]"
        style={{
          background:
            "repeating-conic-gradient(from 0deg, oklch(0.9 0.1 85) 0deg 3deg, transparent 3deg 18deg)",
          maskImage: "radial-gradient(circle, black 0%, transparent 55%)",
        }}
        aria-hidden
      />
      <Embers />

      <div className="stagger relative z-10 mx-auto flex max-w-5xl flex-col [text-shadow:0_2px_18px_rgb(0_0_0/0.55)] items-center px-5 pt-9 pb-24 text-center sm:pt-12 sm:pb-36">
        <div style={{ "--i": 0 } as React.CSSProperties} className="relative mb-6 sm:mb-8">
          <span className="hero-cross">
            <SacredCross name="wheel" priority sizes="220px" className="h-32 sm:h-56" />
          </span>
        </div>
        <p
          style={{ "--i": 1 } as React.CSSProperties}
          className="mb-6 inline-flex items-center gap-3 text-xs font-medium tracking-[0.22em] text-[oklch(0.92_0.1_90)] sm:tracking-[0.35em] uppercase sm:text-sm"
        >
          <span className="h-px w-8 bg-gold/60" />
          {t.hero.eyebrow}
          <span className="h-px w-8 bg-gold/60" />
        </p>
        <h1
          style={{ "--i": 2 } as React.CSSProperties}
          className="font-heading text-5xl leading-[1.05] font-semibold text-balance sm:text-7xl lg:text-8xl"
        >
          {words.map((w, i) => (
            <span
              key={i}
              className={cn(
                "inline-block motion-safe:animate-[fade-up_1.1s_cubic-bezier(0.16,1,0.3,1)_both]",
                i >= 2 && "text-gold-gradient [filter:drop-shadow(0_2px_6px_rgb(0_0_0/0.6))] [text-shadow:none] motion-safe:animate-[fade-up_1.1s_cubic-bezier(0.16,1,0.3,1)_both,shimmer_6s_ease-in-out_2s_infinite]",
              )}
              style={{ animationDelay: `${150 + i * 70}ms` }}
            >
              {w}
              {i < words.length - 1 ? " " : ""}
            </span>
          ))}
        </h1>
        <p
          style={{ "--i": 4 } as React.CSSProperties}
          className="mt-7 max-w-2xl text-base leading-relaxed text-pretty text-white/80 sm:text-lg"
        >
          {t.hero.subtitle}
        </p>
        <div style={{ "--i": 5 } as React.CSSProperties} className="mt-10 flex flex-col items-center gap-4 sm:flex-row">
          <Link
            href={lp(locale, "/sign-in")}
            className="group relative inline-flex items-center gap-2 overflow-hidden rounded-md bg-gold px-8 py-4 text-base font-semibold text-gold-foreground shadow-[0_10px_40px_-10px] shadow-gold/60 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-gold/80"
          >
            <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/50 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            {t.hero.primaryCta}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <a
            href="#about"
            className="inline-flex items-center gap-2 rounded-md border border-white/30 bg-white/5 px-8 py-4 text-base font-semibold text-white backdrop-blur-sm transition-all hover:border-gold hover:bg-white/10 hover:text-gold"
          >
            {t.hero.secondaryCta}
          </a>
        </div>
      </div>

      <a
        href="#about"
        className="absolute bottom-24 max-sm:hidden [@media(max-height:980px)]:hidden left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2 text-[10px] tracking-[0.3em] text-white/60 uppercase transition hover:text-gold"
        aria-label={t.hero.scroll}
      >
        <span className="relative h-10 w-6 rounded-full border border-white/40">
          <span className="absolute top-2 left-1/2 h-2 w-0.5 -translate-x-1/2 rounded bg-gold motion-safe:animate-[scroll-cue_1.8s_ease-in-out_infinite]" />
        </span>
        <ChevronDown className="size-3" />
      </a>
    </section>
  );
}

function Embers() {
  // Deterministic positions so server and client markup match.
  const embers = Array.from({ length: 16 }, (_, i) => ({
    left: `${(i * 61) % 100}%`,
    delay: `${(i * 1.7) % 11}s`,
    dur: `${10 + ((i * 7) % 9)}s`,
    drift: `${((i * 37) % 80) - 40}px`,
    size: 2 + (i % 3),
  }));
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {embers.map((e, i) => (
        <span
          key={i}
          className="ember"
          style={
            {
              left: e.left,
              width: e.size,
              height: e.size,
              "--delay": e.delay,
              "--dur": e.dur,
              "--drift": e.drift,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* ───────────────────────── Historic crosses ───────────────────────── */

/** Seven real processional crosses, oldest first. They stand still; only the light behind them changes on hover. */
function Crosses({ t, locale }: { t: Dictionary; locale: Locale }) {
  const C = t.home.crosses;
  return (
    <section id="crosses" className="cv relative scroll-mt-20 overflow-hidden bg-night py-16 text-white sm:py-28">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_45%,color-mix(in_oklch,var(--gold)_20%,transparent),transparent)]" aria-hidden />
      <div className="relative mx-auto max-w-3xl px-4 text-center">
        <p className="text-xs font-semibold tracking-[0.3em] text-gold uppercase">{C.eyebrow}</p>
        <h2 className="mt-3 font-heading text-[2rem] leading-[1.12] font-semibold text-balance sm:text-5xl">{C.title}</h2>
        <p className="mt-5 leading-relaxed text-white/75 sm:text-lg">{C.body}</p>
      </div>
      <ul className="relative mx-auto mt-10 flex max-w-[88rem] snap-x snap-mandatory items-end gap-4 overflow-x-auto px-[12vw] pb-6 sm:mt-16 sm:gap-6 sm:px-8 xl:grid xl:grid-cols-7">
        {(Object.keys(CROSSES) as CrossName[]).map((k) => (
          <li key={k} className="group w-[68vw] shrink-0 snap-center text-center sm:w-56 xl:w-auto">
            <div className="relative grid h-72 place-items-center sm:h-80">
              <span className="absolute inset-x-4 inset-y-8 rounded-full bg-gold/10 blur-2xl transition duration-700 group-hover:bg-gold/30" aria-hidden />
              <SacredCross name={k} locale={locale} described sizes="260px" className="relative h-64 drop-shadow-[0_18px_22px_rgb(0_0_0/0.55)] sm:h-72" />
            </div>
            <h3 className="mt-4 font-heading text-xl font-semibold text-gold">{pick(locale, CROSSES[k].en, CROSSES[k].am)}</h3>
            <p className="text-sm text-white/80">{pick(locale, CROSSES[k].ageEn, CROSSES[k].ageAm)}</p>
            <p className="mx-auto mt-2 max-w-56 text-sm leading-relaxed text-white/65">{pick(locale, CROSSES[k].noteEn, CROSSES[k].noteAm)}</p>
          </li>
        ))}
      </ul>
      <p className="relative mt-6 px-4 text-center text-xs text-white/50">{C.credit}</p>
    </section>
  );
}

/* ─────────────────── Servants, history and albums of the church ─────────────────── */

/** Featured items first. A part without published content is simply left out. */
async function Showcase({ t, locale }: { t: Dictionary; locale: Locale }) {
  const L = t.pillars.showcase;
  const [servants, events, albums] = await Promise.all([publishedServants(), publishedHistory(), publishedAlbums()]);
  const featured = events.filter((e) => e.featured);
  const story = (featured.length ? featured : events).slice(0, 3);
  const more = (href: string, label: string) => (
    <p className="mt-12 text-center">
      <Link href={lp(locale, href)} className="inline-flex items-center gap-2 rounded-md border border-gold/60 px-6 py-3 font-medium hover:bg-gold/10">
        {label} <ArrowRight className="size-4" />
      </Link>
    </p>
  );
  return (
    <>
      {servants.length ? (
        <section id="servants" className="cv relative scroll-mt-20 py-16 sm:py-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow={L.servantsEyebrow} title={L.servants} />
            <p className="mx-auto mt-6 mb-14 max-w-2xl text-center text-lg text-muted-foreground" data-reveal>{L.servantsIntro}</p>
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
              {featuredFirst(servants).slice(0, 4).map((s) => <ServantCard key={s.id} s={s} locale={locale} t={t} />)}
            </div>
            {more("/servants", L.viewServants)}
          </div>
        </section>
      ) : null}
      {story.length ? (
        <section id="history" className="cv bg-parchment relative scroll-mt-20 py-16 sm:py-32">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow={L.historyEyebrow} title={L.history} className="mb-14" />
            <Timeline events={story} locale={locale} t={t} />
            {more("/history", L.viewHistory)}
          </div>
        </section>
      ) : null}
      {albums.length ? (
        <section id="albums" className="cv relative scroll-mt-20 pt-16 sm:pt-32">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading eyebrow={L.galleryEyebrow} title={L.gallery} className="mb-14" />
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {albums.slice(0, 3).map((a) => <AlbumCard key={a.id} a={a} locale={locale} t={t} />)}
            </div>
            {more("/gallery", L.viewGallery)}
          </div>
        </section>
      ) : null}
    </>
  );
}

/* ───────────────────────────────── Marquee ───────────────────────────────── */

function Marquee({ text, second }: { text: string; second: string }) {
  const items = [text, second, text, second];
  return (
    <div className="relative overflow-hidden border-y border-gold/25 bg-primary py-4 text-primary-foreground dark:bg-night-soft dark:text-foreground">
      <div className="flex w-max motion-safe:animate-marquee">
        {[0, 1].map((k) => (
          <div key={k} className="flex shrink-0 items-center" aria-hidden={k === 1}>
            {items.map((it, i) => (
              <span key={i} className="flex items-center font-heading text-xl whitespace-nowrap sm:text-2xl">
                <span className="px-8">{it}</span>
                <EthiopianCross className="size-5 text-gold" strokeWidth={3} />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────────────── About ───────────────────────────────── */

function SectionHeading({
  eyebrow,
  title,
  className,
  align = "center",
}: {
  eyebrow: string;
  title: string;
  className?: string;
  align?: "center" | "left";
}) {
  return (
    <div className={cn(align === "center" ? "mx-auto text-center" : "", "max-w-3xl", className)} data-reveal>
      <p
        className={cn(
          "inline-flex items-center gap-3 text-xs font-semibold tracking-[0.3em] text-primary uppercase dark:text-gold",
        )}
      >
        <EthiopianCross className="size-4 text-gold" strokeWidth={3.5} />
        {eyebrow}
      </p>
      <h2 className="mt-4 font-heading text-[2rem] leading-[1.12] font-semibold text-balance sm:text-5xl">{title}</h2>
      <div className={cn("mt-6 h-px w-24 bg-gradient-to-r from-gold to-transparent", align === "center" && "mx-auto from-transparent via-gold")} />
    </div>
  );
}

function About({
  t,
  about,
  mission,
  stats,
}: {
  t: Dictionary;
  about: string;
  mission: string;
  stats: { label: string; value: number }[];
}) {
  return (
    <section id="about" className="bg-parchment relative scroll-mt-20 overflow-hidden py-16 sm:py-32">
      <div className="bg-lattice pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:gap-16 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="relative order-2 lg:order-1" data-reveal="left">
          <div className="relative mx-auto aspect-[4/5] w-[min(100%-2rem,28rem)]">
            <div className="absolute -inset-3 sm:-inset-4 rounded-t-full border border-gold/40" aria-hidden />
            <div className="relative h-full overflow-hidden rounded-t-full shadow-2xl ring-1 ring-gold/30">
              <Image
                src="/images/church-facade.jpg"
                alt="Debre Genet Abune Gebre Menfes Kidus church"
                fill
                sizes="(max-width: 1024px) 90vw, 450px"
                className="parallax-img object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
            </div>
            <div className="absolute -bottom-8 right-0 w-36 overflow-hidden rounded-2xl border-4 border-background shadow-xl motion-safe:animate-float sm:-right-6 sm:w-52">
              <Image
                src="/images/church-gate.jpg"
                alt="Church gate during a feast day"
                width={720}
                height={540}
                sizes="210px"
                className="h-auto w-full"
              />
            </div>
            <SacredCross name="crescents" sizes="90px" className="absolute -top-6 left-0 h-24 drop-shadow-lg sm:-top-10 sm:-left-8 sm:h-36" />
          </div>
        </div>
        <div className="order-1 lg:order-2">
          <SectionHeading eyebrow={t.home.aboutEyebrow} title={t.home.aboutTitle} align="left" />
          <p className="mt-8 text-lg leading-relaxed text-muted-foreground" data-reveal style={{ "--d": 120 } as React.CSSProperties}>
            {about}
          </p>
          <div
            className="relative mt-8 rounded-2xl border border-gold/30 bg-card/70 p-6 shadow-sm backdrop-blur"
            data-reveal
            style={{ "--d": 220 } as React.CSSProperties}
          >
            <p className="text-xs font-semibold tracking-[0.25em] text-primary uppercase dark:text-gold">
              {t.home.missionLabel}
            </p>
            <p className="mt-3 font-heading text-xl leading-snug sm:text-2xl">{mission}</p>
          </div>
          <dl className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-4">
            {stats.map((st, i) => (
              <div key={st.label} data-reveal style={{ "--d": 300 + i * 90 } as React.CSSProperties}>
                <dt className="text-xs tracking-wide text-muted-foreground uppercase">{st.label}</dt>
                <dd className="mt-1 font-heading text-4xl font-semibold text-primary dark:text-gold">
                  <CountUp to={st.value} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────────────── Programs ───────────────────────────────── */

function Programs({
  t,
  locale,
  programs,
}: {
  t: Dictionary;
  locale: Locale;
  programs: Awaited<ReturnType<typeof getPrograms>>;
}) {
  return (
    <section id="programs" className="cv relative scroll-mt-20 py-16 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading eyebrow={t.home.programsEyebrow} title={t.home.programsTitle} />
        <div className="swipe mt-10 grid sm:mt-16 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {programs.map((p, i) => (
            <article
              key={p.id}
              data-reveal="zoom"
              style={{ "--d": (i % 3) * 120 } as React.CSSProperties}
              className="card-sacred group rounded-3xl border border-border bg-card p-8 shadow-sm transition-all duration-500 hover:-translate-y-2 hover:shadow-[0_30px_60px_-25px] hover:shadow-primary/30"
            >
              <div className="relative mb-6 grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-primary to-wine-deep text-gold shadow-lg shadow-primary/25 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6">
                <ProgramIcon name={p.icon} className="size-7" />
              </div>
              <h3 className="font-heading text-2xl font-semibold">{pick(locale, p.titleEn, p.titleAm)}</h3>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                {pick(locale, p.descriptionEn, p.descriptionAm)}
              </p>
              <div className="mt-6 h-px w-12 bg-gold transition-all duration-500 group-hover:w-full" />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────────────── Growth ───────────────────────────────── */

function Growth({ t, locale }: { t: Dictionary; locale: Locale }) {
  return (
    <section className="cv relative overflow-hidden bg-night py-24 text-white sm:py-32">
      <div className="absolute inset-0 opacity-25" aria-hidden>
        <Image src="/images/aksum-stelae.jpg" alt="" fill sizes="100vw" quality={60} className="parallax-img object-cover blur-[2px]" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-night via-night/85 to-night" aria-hidden />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:gap-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:px-8">
        <div>
          <p className="inline-flex items-center gap-3 text-xs font-semibold tracking-[0.3em] text-gold uppercase" data-reveal>
            <EthiopianCross className="size-4" strokeWidth={3.5} />
            {t.home.growthEyebrow}
          </p>
          <h2 className="mt-4 font-heading text-[2rem] leading-[1.12] font-semibold text-balance sm:text-5xl" data-reveal>
            {t.home.growthTitle}
          </h2>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/70" data-reveal style={{ "--d": 120 } as React.CSSProperties}>
            {t.home.growthBody}
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {t.home.pillars.map((p, i) => (
              <div
                key={p.title}
                data-reveal
                style={{ "--d": 200 + i * 100 } as React.CSSProperties}
                className="group rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-sm transition-colors duration-500 hover:border-gold/50 hover:bg-white/[0.07]"
              >
                <div className="flex items-center gap-3">
                  <span className="font-heading text-2xl text-gold">{numeral(locale, i + 1)}</span>
                  <h3 className="font-heading text-xl font-semibold">{p.title}</h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-white/60">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
        <figure className="relative mx-auto w-full max-w-md" data-reveal="right">
          <div className="absolute -inset-6 rounded-2xl bg-gradient-to-br from-gold/30 via-transparent to-primary/40 blur-2xl" aria-hidden />
          <div className="relative overflow-hidden rounded-xl border border-gold/40 shadow-2xl">
            <Image
              src="/images/kidist-mariam-icon.jpg"
              alt="Icon of Saint Mary with the Christ child, Ethiopian style"
              width={564}
              height={503}
              sizes="(max-width: 1024px) 90vw, 450px"
              className="h-auto w-full transition-transform duration-[2s] hover:scale-105"
            />
          </div>
          <blockquote className="relative -mt-12 mr-4 ml-auto max-w-sm rounded-2xl border border-gold/30 bg-night-soft/95 p-6 shadow-xl backdrop-blur">
            <Quote className="size-6 text-gold" />
            <p className="mt-2 font-heading text-xl leading-snug italic">{t.home.verse}</p>
            <figcaption className="mt-3 text-sm tracking-wide text-gold">{t.home.verseRef}</figcaption>
          </blockquote>
        </figure>
      </div>
    </section>
  );
}

/* ───────────────────────────────── Courses ───────────────────────────────── */

function Courses({
  t,
  locale,
  courses,
}: {
  t: Dictionary;
  locale: Locale;
  courses: Awaited<ReturnType<typeof getPublishedOnlineCourses>>;
}) {
  return (
    <section className="cv bg-parchment py-16 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading eyebrow={t.home.coursesEyebrow} title={t.home.coursesTitle} align="left" />
          <Link
            href={lp(locale, "/courses")}
            className="group inline-flex items-center gap-2 font-semibold text-primary dark:text-gold"
            data-reveal
          >
            {t.home.viewAllCourses}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
        <p className="mt-4 max-w-2xl text-muted-foreground" data-reveal>
          {t.home.coursesBody}
        </p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.slice(0, 3).map((c, i) => (
            <CourseCard key={c.id} c={c} locale={locale} t={t} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────────────── Structured data (SEO) ───────────────────────────────── */

function JsonLd({ s, t, locale, feasts }: { s: SiteSettings; t: Dictionary; locale: Locale; feasts: FeastOccurrence[] }) {
  const base = SITE_URL;
  const url = locale === "am" ? `${base}/am` : `${base}/`;
  const geo = siteCoords(s);
  const sameAs = [s.facebook, s.youtube, s.telegram, s.tiktok].filter(Boolean);
  const address = {
    "@type": "PostalAddress",
    streetAddress: "Ring Road, Saris Abo",
    addressLocality: "Addis Ababa",
    addressRegion: "Akaki Kaliti",
    addressCountry: "ET",
  };
  const church = {
    "@type": "Church",
    "@id": `${base}/#church`,
    name: pick(locale, s.taglineEn, s.taglineAm),
    alternateName: [s.taglineEn, s.taglineAm, "Saris Abo Church", "ሳሪስ አቦ ቤተ ክርስቲያን"],
    url,
    image: [`${base}/images/church-facade.jpg`, `${base}/images/church-gate.jpg`],
    address,
    ...(geo ? { geo: { "@type": "GeoCoordinates", latitude: geo.lat, longitude: geo.lng }, hasMap: mapPlace(geo) } : {}),
    ...(s.phone ? { telephone: s.phone } : {}),
    sameAs,
  };
  const school = {
    "@type": "EducationalOrganization",
    "@id": `${base}/#sundayschool`,
    name: pick(locale, s.nameEn, s.nameAm),
    alternateName: [s.nameEn, s.nameAm],
    description: pick(locale, s.aboutEn, s.aboutAm),
    url,
    logo: `${base}/icon-512.png`,
    image: `${base}/og-${locale}.jpg`,
    address,
    parentOrganization: { "@id": `${base}/#church` },
    ...(s.email ? { email: s.email } : {}),
    ...(s.phone ? { telephone: s.phone } : {}),
    sameAs,
  };
  const website = {
    "@type": "WebSite",
    "@id": `${base}/#website`,
    url: `${base}/`,
    name: s.nameEn,
    alternateName: s.nameAm,
    inLanguage: ["en", "am"],
    publisher: { "@id": `${base}/#sundayschool` },
  };
  const faq = {
    "@type": "FAQPage",
    "@id": `${url}#faq`,
    inLanguage: locale,
    mainEntity: t.home.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  const events = feasts.map((o) => {
    const f = t.home.feasts.find((x) => x.key === o.key)!;
    return {
      "@type": "Event",
      name: `${f.name} · ${f.subtitle}`,
      description: f.body,
      startDate: o.date,
      eventStatus: "https://schema.org/EventScheduled",
      eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
      location: { "@id": `${base}/#church` },
      organizer: { "@id": `${base}/#church` },
      image: `${base}/images/meskel-celebration.jpg`,
    };
  });
  const data = { "@context": "https://schema.org", "@graph": [church, school, website, faq, ...events] };
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(data)} />
  );
}

/* ───────────────────────────────── Info strip ───────────────────────────────── */

function countdown(t: Dictionary, days: number) {
  if (days === 0) return t.home.feastsToday;
  if (days === 1) return t.home.feastsTomorrow;
  return t.home.feastsInDays.replace("{n}", String(days));
}

function InfoStrip({
  t,
  locale,
  service,
  feast,
  address,
}: {
  t: Dictionary;
  locale: Locale;
  service: ScheduleItem | null;
  feast: FeastOccurrence | null;
  address: string;
}) {
  const f = feast ? t.home.feasts.find((x) => x.key === feast.key) : null;
  const items = [
    service
      ? { icon: Clock, label: t.home.infoNextService, value: `${t.home.days[service.day] ?? service.day} · ${localTime(locale, service.time)}`, sub: pick(locale, service.titleEn, service.titleAm), href: "#schedule" }
      : null,
    { icon: MapPin, label: t.home.infoLocation, value: address, sub: t.footer.mapDirections, href: "#visit" },
    f && feast ? { icon: CalendarHeart, label: t.home.infoNextFeast, value: f.name, sub: `${f.subtitle} · ${countdown(t, feast.days)}`, href: "#feasts" } : null,
  ].filter((x) => x !== null);
  return (
    <div className="relative z-20 -mt-8 px-4 pb-12 sm:-mt-16 sm:px-6 sm:pb-16 lg:px-8">
      <div
        className={cn(
          "stagger mx-auto grid max-w-6xl grid-cols-1 overflow-hidden rounded-xl border border-gold/25 bg-card/95 shadow-[0_30px_70px_-35px] shadow-night/70 backdrop-blur-xl",
          items.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2",
        )}
      >
        {items.map((it, i) => (
          <a
            key={it.label}
            href={it.href}
            style={{ "--i": i + 6 } as React.CSSProperties}
            className="group flex items-center min-w-0 gap-4 border-border p-4 transition-colors sm:p-5 not-first:border-t hover:bg-gold/[0.06] md:not-first:border-t-0 md:not-first:border-l"
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-gold/12 text-gold ring-1 ring-gold/25 transition-transform duration-500 group-hover:scale-110">
              <it.icon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold tracking-[0.22em] text-muted-foreground uppercase">{it.label}</span>
              <span className="mt-0.5 block font-heading text-xl leading-snug font-semibold text-balance md:truncate">{it.value}</span>
              <span className="block text-sm text-muted-foreground md:truncate">{it.sub}</span>
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────────────── Patron saint ───────────────────────────────── */

function Saint({ t, locale }: { t: Dictionary; locale: Locale }) {
  return (
    <section id="saint" className="relative overflow-hidden py-16 sm:py-32">
      <div
        className="pointer-events-none absolute top-1/2 left-0 size-[50rem] -translate-x-1/3 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--gold)_14%,transparent),transparent)]"
        aria-hidden
      />
      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:gap-16 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:px-8">
        <figure className="relative mx-auto w-[min(100%-2.5rem,24rem)]" data-reveal="left">
          <div className="absolute -inset-5 rounded-t-full border border-dashed border-gold/35 sm:-inset-10" aria-hidden />
          <div className="absolute -inset-2.5 rounded-t-full border border-gold/25 sm:-inset-4" aria-hidden />
          <div className="glow relative aspect-[516/720] overflow-hidden rounded-t-full border-4 border-card shadow-2xl ring-1 ring-gold/40">
            <Image
              src="/images/abune-gebre-menfes-kidus.jpg"
              alt={t.home.saintIconAlt}
              fill
              sizes="(max-width: 1024px) 80vw, 384px"
              className="object-cover transition-transform duration-[2s] hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-gold/10" />
          </div>
          <figcaption className="mt-8 text-center font-heading text-lg text-muted-foreground italic">{t.home.saintPrayer}</figcaption>
        </figure>
        <div>
          <SectionHeading eyebrow={t.home.saintEyebrow} title={t.home.saintTitle} align="left" />
          {t.home.saintBody.map((para, i) => (
            <p
              key={i}
              className={cn("leading-relaxed text-muted-foreground", i === 0 ? "mt-8 text-lg first-letter:float-left first-letter:mr-3 first-letter:font-heading first-letter:text-6xl first-letter:leading-[0.8] first-letter:text-gold" : "mt-5")}
              data-reveal
              style={{ "--d": 100 + i * 100 } as React.CSSProperties}
            >
              {para}
            </p>
          ))}
          <dl className="mt-10 grid gap-4 sm:grid-cols-2">
            {t.home.saintFacts.map((f, i) => (
              <div
                key={f.label}
                data-reveal
                style={{ "--d": 250 + i * 90 } as React.CSSProperties}
                className="rounded-lg border border-border bg-card/70 p-4 shadow-sm"
              >
                <dt className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
                  <span className="font-heading text-base tracking-normal text-gold">{numeral(locale, i + 1)}</span>
                  {f.label}
                </dt>
                <dd className="mt-1 font-heading text-xl">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────────────── Weekly schedule ───────────────────────────────── */

function Schedule({ t, locale, items, next }: { t: Dictionary; locale: Locale; items: ScheduleItem[]; next: number }) {
  return (
    <section id="schedule" className="cv bg-parchment relative scroll-mt-20 overflow-hidden py-16 sm:py-32">
      <div className="bg-lattice pointer-events-none absolute inset-0 opacity-40" aria-hidden />
      <div className="relative mx-auto grid max-w-7xl items-start gap-14 px-4 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:px-8">
        <div className="lg:sticky lg:top-28">
          <SectionHeading eyebrow={t.home.scheduleEyebrow} title={t.home.scheduleTitle} align="left" />
          <p className="mt-6 max-w-md leading-relaxed text-muted-foreground" data-reveal>
            {t.home.scheduleBody}
          </p>
          <div className="mt-12 hidden justify-center lg:flex" aria-hidden>
            <div className="candle">
              <span className="candle-glow" />
              <span className="candle-flame" />
              <span className="candle-wick" />
              <span className="candle-body" />
            </div>
          </div>
        </div>
        <ol className="space-y-3">
          {items.map((it, i) => {
            const isNext = i === next;
            return (
              <li
                key={i}
                data-reveal="right"
                style={{ "--d": i * 90 } as React.CSSProperties}
                className={cn(
                  "group relative flex items-center gap-5 overflow-hidden rounded-xl border bg-card p-5 shadow-sm transition-all duration-500 hover:-translate-y-0.5 hover:shadow-md",
                  isNext ? "border-gold/60 shadow-[0_20px_50px_-30px] shadow-gold/60" : "border-border",
                )}
              >
                {isNext ? <span className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-gold to-gold/40" aria-hidden /> : null}
                <div className="w-24 shrink-0 text-center">
                  <p className="font-heading text-2xl font-semibold text-primary dark:text-gold">{t.home.days[it.day] ?? it.day}</p>
                  <p className="mt-0.5 flex items-center justify-center gap-1 text-sm text-muted-foreground tabular-nums">
                    <Clock className="size-3.5" />
                    {localTime(locale, it.time)}
                  </p>
                </div>
                <div className="h-12 w-px bg-gradient-to-b from-transparent via-gold/50 to-transparent" aria-hidden />
                <p className="min-w-0 flex-1 font-heading text-xl leading-snug">{pick(locale, it.titleEn, it.titleAm)}</p>
                {isNext ? (
                  <span className="shrink-0 rounded-md bg-gold/15 px-2.5 py-1 text-xs font-semibold text-[oklch(0.45_0.09_70)] dark:text-gold">
                    {t.home.infoNextService}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/* ───────────────────────────────── Feasts ───────────────────────────────── */

const FEAST_ICONS = { enkutatash: Flower2, meskel: Flame, genna: Star, timkat: Droplets, fasika: Sunrise, filseta: Sparkles } as const;

function Feasts({ t, locale, occ }: { t: Dictionary; locale: Locale; occ: FeastOccurrence[] }) {
  const by = new Map(occ.map((o) => [o.key, o]));
  const nextKey = occ[0]?.key;
  return (
    <section id="feasts" className="cv relative scroll-mt-20 overflow-hidden py-16 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading eyebrow={t.home.feastsEyebrow} title={t.home.feastsTitle} />
        <p className="mx-auto mt-6 max-w-2xl text-center leading-relaxed text-muted-foreground" data-reveal>
          {t.home.feastsBody}
        </p>
        <div className="swipe mt-10 grid sm:mt-16 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {t.home.feasts.map((f, i) => {
            const o = by.get(f.key);
            const Icon = FEAST_ICONS[f.key as keyof typeof FEAST_ICONS] ?? Star;
            const isNext = f.key === nextKey;
            return (
              <article
                key={f.key}
                data-reveal="zoom"
                style={{ "--d": (i % 3) * 110 } as React.CSSProperties}
                className={cn(
                  "card-sacred group relative flex flex-col overflow-hidden rounded-xl border bg-card p-7 shadow-sm transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[0_30px_60px_-30px] hover:shadow-night/40",
                  isNext ? "border-gold/60 ring-1 ring-gold/40" : "border-border",
                )}
              >
                <span className="pointer-events-none absolute -top-6 -right-4 font-heading text-[7rem] leading-none text-gold/[0.07] select-none" aria-hidden>
                  {numeral(locale, i + 1)}
                </span>
                <div className="flex items-center justify-between gap-3">
                  <span className="grid size-12 place-items-center rounded-lg bg-gradient-to-br from-night-soft to-night-deep text-gold shadow-md transition-transform duration-500 group-hover:rotate-6">
                    <Icon className="size-5" />
                  </span>
                  {isNext ? (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-gold px-2.5 py-1 text-xs font-semibold text-gold-foreground shadow-sm">
                      <span className="size-1.5 rounded-full bg-gold-foreground/70 motion-safe:animate-pulse" />
                      {t.home.feastsNext}
                    </span>
                  ) : null}
                </div>
                <p className="mt-6 text-xs font-semibold tracking-[0.22em] text-primary uppercase dark:text-gold">{f.eth}</p>
                <h3 className="mt-1 font-heading text-3xl font-semibold">{f.name}</h3>
                <p className="font-heading text-lg text-muted-foreground italic">{f.subtitle}</p>
                <p className="mt-4 flex-1 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
                <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-4 text-sm">
                  <span className="text-muted-foreground">
                    {o ? formatDate(locale, o.date, { weekday: "short", day: "numeric", month: "long", year: "numeric" }) : "-"}
                  </span>
                  {o ? <span className="font-medium text-primary tabular-nums dark:text-gold">{countdown(t, o.days)}</span> : null}
                </div>
              </article>
            );
          })}
        </div>
        <div className="mt-10 text-center">
          <Link href={lp(locale, "/calendar")} className="inline-flex min-h-12 items-center gap-2 rounded-md bg-primary px-6 font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90">
            <CalendarHeart className="size-5" /> {t.cal.homeLink}
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────────────── Gallery (movie-set board) ───────────────────────────────── */

function Gallery({ t, locale }: { t: Dictionary; locale: Locale }) {
  const photos = GALLERY.map((g) => ({ id: g.id, src: g.src, w: g.w, h: g.h, caption: pick(locale, g.en, g.am), credit: g.credit }));
  const credited = photos.filter((p) => p.credit);
  return (
    <section id="gallery" className="cv relative scroll-mt-20 overflow-hidden py-16 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading eyebrow={t.home.galleryEyebrow} title={t.home.galleryTitle} />
        <p className="mx-auto mt-6 mb-12 max-w-2xl text-center leading-relaxed text-muted-foreground" data-reveal>
          {t.home.galleryBody}
        </p>
      </div>
      <div data-reveal="zoom">
          <GalleryBoard
            locale={locale}
            photos={photos}
            labels={{
              scene: t.home.gallerySlateScene,
              take: t.home.gallerySlateTake,
              roll: t.home.gallerySlateRoll,
              title: t.home.galleryTitle,
              pause: t.home.galleryPause,
              play: t.home.galleryPlay,
              prev: t.home.galleryPrev,
              next: t.home.galleryNext,
              open: t.home.galleryOpen,
              close: t.home.galleryClose,
              photo: t.home.galleryPhoto,
            }}
          />
      </div>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <details className="mx-auto mt-8 max-w-3xl text-center text-xs text-muted-foreground">
          <summary className="cursor-pointer hover:text-foreground">{t.home.galleryCredits}</summary>
          <ul className="mt-3 space-y-1">
            {credited.map((p) => (
              <li key={p.id}>
                {p.caption} ·{" "}
                <a href={p.credit!.source} target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">
                  {p.credit!.author}
                </a>
                ,{" "}
                <a href={p.credit!.licenseUrl} target="_blank" rel="noopener noreferrer license" className="underline hover:text-foreground">
                  {p.credit!.license}
                </a>
                , Wikimedia Commons
              </li>
            ))}
            <li>
              {t.home.angelsCaption} ·{" "}
              <a href={ANGELS_CREDIT.source} target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">
                {ANGELS_CREDIT.author}
              </a>
              ,{" "}
              <a href={ANGELS_CREDIT.licenseUrl} target="_blank" rel="noopener noreferrer license" className="underline hover:text-foreground">
                {ANGELS_CREDIT.license}
              </a>
              , Wikimedia Commons
            </li>
          </ul>
        </details>
      </div>
    </section>
  );
}

/* ───────────────────────────────── Verse band ───────────────────────────────── */

function VerseBand({ t }: { t: Dictionary }) {
  const n = t.home.verses.length;
  return (
    <section className="cv relative overflow-hidden bg-night py-20 text-white sm:py-28" aria-label={t.home.growthEyebrow}>
      <div className="starfield pointer-events-none absolute inset-0 opacity-60" aria-hidden />
      <EthiopianCross className="pointer-events-none absolute top-1/2 left-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2 text-gold/[0.05]" strokeWidth={0.8} />
      <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6">
        <EthiopianCross className="glow mx-auto size-10 text-gold" strokeWidth={2.4} />
        <div className="mt-8 grid">
          {t.home.verses.map((v, i) => (
            <blockquote
              key={v.ref}
              className="verse-item [grid-area:1/1]"
              style={{ "--vi": i, "--vn": n } as React.CSSProperties}
            >
              <p className="font-heading text-2xl leading-snug text-balance italic sm:text-4xl">“{v.text}”</p>
              <cite className="mt-6 block text-xs tracking-[0.3em] text-gold uppercase not-italic sm:text-sm">{v.ref}</cite>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────────────── FAQ ───────────────────────────────── */

function Faq({ t, locale }: { t: Dictionary; locale: Locale }) {
  return (
    <section id="faq" className="cv relative scroll-mt-20 py-16 sm:py-32">
      <div className="mx-auto grid max-w-7xl items-start gap-14 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <div className="lg:sticky lg:top-28">
          <SectionHeading eyebrow={t.home.faqEyebrow} title={t.home.faqTitle} align="left" />
          <div className="relative mt-10 hidden aspect-[4/3] overflow-hidden rounded-xl shadow-xl ring-1 ring-gold/25 lg:block" data-reveal="left">
            <Image src="/images/church-gate.jpg" alt="" fill sizes="420px" className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-night/70 to-transparent" />
            <p className="absolute inset-x-0 bottom-0 p-5 font-heading text-lg text-white italic">{t.footer.blessing}</p>
          </div>
        </div>
        <div className="space-y-3">
          {t.home.faq.map((f, i) => (
            <details
              key={f.q}
              name="faq"
              data-reveal
              style={{ "--d": i * 70 } as React.CSSProperties}
              className="group rounded-xl border border-border bg-card shadow-sm transition-colors open:border-gold/50 open:shadow-md"
              {...(i === 0 ? { open: true } : {})}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-heading text-xl font-semibold [&::-webkit-details-marker]:hidden">
                <span className="flex items-baseline gap-3">
                  <span className="text-base text-gold">{numeral(locale, i + 1)}</span>
                  {f.q}
                </span>
                <span className="grid size-8 shrink-0 place-items-center rounded-md border border-border text-muted-foreground transition-all duration-300 group-open:rotate-45 group-open:border-gold group-open:text-gold">
                  <Plus className="size-4" />
                </span>
              </summary>
              <p className="px-5 pb-5 pl-12 leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}


/* ───────────────────────────────── From the blog ───────────────────────────────── */

function LatestPosts({ t, locale, posts }: { t: Dictionary; locale: Locale; posts: Post[] }) {
  return (
    <section id="blog" className="cv relative scroll-mt-20 py-16 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading eyebrow={t.blog.latestEyebrow} title={t.blog.latestTitle} />
        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p, i) => (
            <PostCard key={p.id} post={p} t={t} locale={locale} index={i} />
          ))}
        </div>
        <div className="mt-10 text-center" data-reveal>
          <Link href={lp(locale, "/blog")} className="inline-flex items-center gap-2 font-semibold text-primary hover:underline dark:text-gold">
            {t.blog.viewAll} <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────────────── Announcements ───────────────────────────────── */

function Announcements({
  t,
  locale,
  items,
}: {
  t: Dictionary;
  locale: Locale;
  items: Awaited<ReturnType<typeof getPublicAnnouncements>>;
}) {
  return (
    <section className="cv bg-parchment relative overflow-hidden py-16 sm:py-32">
      <div className="bg-lattice pointer-events-none absolute inset-0 opacity-50" aria-hidden />
      <div className="relative mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <SectionHeading eyebrow={t.home.announcementsEyebrow} title={t.home.announcementsTitle} />
        {items.length === 0 ? (
          <p className="mt-12 text-center text-muted-foreground" data-reveal>
            {t.home.noAnnouncements}
          </p>
        ) : (
          <div className={cn("mt-14 grid gap-5", items.length > 1 ? "md:grid-cols-2" : "mx-auto max-w-xl")}>
            {items.map((a, i) => (
              <AnnouncementCard key={a.id} a={a} locale={locale} index={i} />
            ))}
          </div>
        )}
        <div className="mt-10 text-center" data-reveal>
          <Link
            href={lp(locale, "/announcements")}
            className="group inline-flex items-center gap-2 font-semibold text-primary dark:text-gold"
          >
            {t.nav.announcements}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────────────── CTA ───────────────────────────────── */

function CallToAction({ t, locale }: { t: Dictionary; locale: Locale }) {
  return (
    <section className="cv relative overflow-hidden py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div
          data-reveal="zoom"
          className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-night-soft via-night to-night-deep px-8 py-16 text-center text-white shadow-2xl sm:px-16"
        >
          <SacredCross name="lattice" sizes="260px" className="pointer-events-none absolute -top-10 -left-24 h-96 opacity-20" />
          <SacredCross name="circles" sizes="260px" className="pointer-events-none absolute -right-20 -bottom-24 h-96 opacity-20" />
          <div className="relative">
            <SacredCross name="mary" sizes="90px" className="mx-auto h-28" />
            <h2 className="mt-6 font-heading text-4xl font-semibold text-balance sm:text-5xl">{t.home.ctaTitle}</h2>
            <p className="mx-auto mt-4 max-w-xl text-white/75">{t.home.ctaBody}</p>
            <Link
              href={lp(locale, "/sign-in")}
              className="group mt-10 inline-flex items-center gap-2 rounded-md bg-gold px-8 py-4 font-semibold text-gold-foreground shadow-xl transition-all hover:-translate-y-0.5 hover:shadow-gold/40"
            >
              {t.hero.primaryCta}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
