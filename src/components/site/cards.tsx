import Link from "next/link";
import { CalendarDays, Pin, PlayCircle } from "lucide-react";
import { formatDate, lp, pick, type Dictionary, type Locale } from "@/i18n";
import type { getPublicAnnouncements, getPublishedOnlineCourses } from "@/lib/site";
import { parseYouTubeId, ytThumb } from "@/lib/youtube";

export function CourseCard({
  c,
  locale,
  t,
  index = 0,
}: {
  c: Awaited<ReturnType<typeof getPublishedOnlineCourses>>[number];
  locale: Locale;
  t: Dictionary;
  index?: number;
}) {
  const vid = parseYouTubeId(c.firstVideo);
  const cover = c.coverUrl || (vid ? ytThumb(vid, "hq") : "/images/abune-gebre-menfes-kidus.jpg");
  return (
    <Link
      href={lp(locale, `/courses/${c.slug}`)}
      data-reveal
      style={{ "--d": (index % 3) * 120 } as React.CSSProperties}
      className="card-sacred group flex flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-sm transition-all duration-500 hover:-translate-y-2 hover:shadow-xl"
    >
      <div className="relative aspect-video overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cover}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <PlayCircle className="absolute right-4 bottom-4 size-10 text-white drop-shadow-lg transition-all duration-500 group-hover:scale-110 group-hover:text-gold" />
        {c.visibility === "members" ? (
          <span className="absolute top-3 left-3 rounded-md bg-black/60 px-3 py-1 text-xs text-white backdrop-blur">
            {t.courses.membersOnly}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-heading text-2xl font-semibold">{pick(locale, c.titleEn, c.titleAm)}</h3>
        <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{pick(locale, c.descriptionEn, c.descriptionAm)}</p>
        <p className="mt-auto pt-4 text-xs font-medium tracking-wide text-primary uppercase dark:text-gold">
          {c.lessonCount} {t.home.lessons}
          {c.instructor ? ` · ${c.instructor}` : ""}
        </p>
      </div>
    </Link>
  );
}


export function AnnouncementCard({
  a,
  locale,
  index = 0,
}: {
  a: Awaited<ReturnType<typeof getPublicAnnouncements>>[number];
  locale: Locale;
  index?: number;
}) {
  const d = a.eventDate ? new Date(`${a.eventDate}T00:00:00Z`) : a.createdAt;
  return (
    <article
      data-reveal
      style={{ "--d": index * 100 } as React.CSSProperties}
      className="group flex gap-5 rounded-3xl border border-border bg-card p-6 shadow-sm transition-all duration-500 hover:-translate-y-1 hover:border-gold/50 hover:shadow-lg"
    >
      <div className="flex w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-primary py-3 text-primary-foreground dark:bg-night-soft dark:text-gold">
        <span className="font-heading text-3xl leading-none font-semibold">
          {new Intl.DateTimeFormat("en", { day: "numeric", timeZone: "Africa/Addis_Ababa" }).format(d)}
        </span>
        <span className="mt-1 text-[11px] tracking-wider uppercase opacity-80">
          {new Intl.DateTimeFormat(locale === "am" ? "am-ET" : "en", { month: "short", timeZone: "Africa/Addis_Ababa" }).format(d)}
        </span>
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          {a.pinned ? <Pin className="size-4 shrink-0 text-gold" /> : null}
          <h3 className="font-heading text-xl font-semibold">{pick(locale, a.titleEn, a.titleAm)}</h3>
        </div>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
          {pick(locale, a.bodyEn, a.bodyAm)}
        </p>
        {a.eventDate ? (
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-primary dark:text-gold">
            <CalendarDays className="size-3.5" />
            {formatDate(locale, a.eventDate)}
          </p>
        ) : null}
      </div>
    </article>
  );
}

