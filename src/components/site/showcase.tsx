import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { CROSSES, SacredCross, type CrossName } from "@/components/brand/sacred-cross";
import { EthiopianCross } from "@/components/brand/ethiopian-cross";
import { Skeleton } from "@/components/ui/skeleton";
import type { PublicAlbum, PublicEvent, PublicPhoto, PublicServant } from "@/domain/showcase";
import { lp, pick, type Dictionary, type Locale } from "@/i18n";
import { getCurrentUser } from "@/lib/session";
import { getSiteSettings } from "@/lib/site";
import { cn } from "@/lib/utils";
import { MemorialGallery } from "./memorial-gallery";
import { ShowcaseImage } from "./showcase-image";

export { ShowcaseImage };

/** These pages are public, unless the main admin has made them members-only. */
export function ShowcaseGate({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl space-y-6 px-4 pt-40 pb-24"><Skeleton className="h-12 w-72" /><Skeleton className="h-80 w-full" /></div>}>
      <Gate locale={locale}>{children}</Gate>
    </Suspense>
  );
}
async function Gate({ locale, children }: { locale: Locale; children: ReactNode }) {
  const { showcasePublic } = await getSiteSettings();
  if (!showcasePublic && !(await getCurrentUser())) redirect(lp(locale, "/sign-in"));
  return children;
}


/** A small label in the church's own colours. */
export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("inline-block rounded-sm border border-gold/60 bg-night/85 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-gold", className)}>{children}</span>;
}

/** Each servant without a photo gets one of the historic crosses, always the same one. */
const crossFor = (seed: string) => {
  const names = Object.keys(CROSSES) as CrossName[];
  return names[[...seed].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 997, 7) % names.length];
};

/** A portrait under an arch, like the niches of a church wall; a historic cross stands in until there is a photo. */
export function Portrait({ src, name, large, className }: { src: string | null; name: string; large?: boolean; className?: string }) {
  return (
    <div className={cn("relative aspect-[4/5] overflow-hidden rounded-t-full border border-gold/40 bg-night", className)}>
      {src ? <ShowcaseImage src={src} alt={name} large={large} className="size-full" /> : <><span className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,color-mix(in_oklch,var(--gold)_32%,transparent),transparent_62%)]" /><SacredCross name={crossFor(name)} sizes="180px" className="absolute top-[12%] left-1/2 h-[66%] -translate-x-1/2 drop-shadow-xl" /></>}
    </div>
  );
}

export const serviceYears = (s: Pick<PublicServant, "startYear" | "endYear" | "standing">, t: Dictionary) =>
  s.startYear || s.endYear ? `${s.startYear ?? ""}${s.startYear && (s.endYear || s.standing === "current") ? " - " : ""}${s.endYear ?? (s.standing === "current" ? t.pillars.showcase.present : "")}` : null;

export function ServantCard({ s, locale, t }: { s: PublicServant; locale: Locale; t: Dictionary }) {
  const name = pick(locale, s.name, s.nameAm);
  return (
    <Link href={lp(locale, `/servants/${s.id}`)} className="group block text-center">
      <div className="relative mx-auto max-w-56">
        <Portrait src={s.photo} name={name} className="transition duration-500 group-hover:border-gold" />
        <Badge className="absolute bottom-3 left-1/2 -translate-x-1/2">{t.pillars.showcase.standing[s.standing]}</Badge>
      </div>
      <h3 className="mt-4 font-heading text-2xl leading-tight font-semibold group-hover:text-primary dark:group-hover:text-gold">{name}</h3>
      <p className="mt-1 text-muted-foreground">{pick(locale, s.role, s.roleAm)}</p>
      {s.department ? <p className="text-sm text-muted-foreground">{pick(locale, s.department, s.departmentAm)}</p> : null}
    </Link>
  );
}

export function ServantStory({ s, photos, locale, t }: { s: PublicServant; photos: PublicPhoto[]; locale: Locale; t: Dictionary }) {
  const L = t.pillars.showcase;
  const name = pick(locale, s.name, s.nameAm);
  const bio = locale === "am" ? (s.bioAm ?? s.bioEn) : (s.bioEn ?? s.bioAm);
  const quote = locale === "am" ? (s.quoteAm ?? s.quoteEn) : (s.quoteEn ?? s.quoteAm);
  const years = serviceYears(s, t);
  return (
    <article className="@container">
      <div className="grid items-start gap-10 @2xl:grid-cols-[18rem_1fr]">
        <Portrait src={s.photo} name={name} large className="mx-auto w-full max-w-72 shadow-xl" />
        <div>
          <p className="text-sm font-medium text-primary dark:text-gold">{[s.group ? pick(locale, s.group, s.groupAm) : null, L.standing[s.standing]].filter(Boolean).join(" · ")}</p>
          <h1 className="mt-2 font-heading text-4xl font-semibold sm:text-5xl">{name}</h1>
          <p className="mt-2 text-lg text-muted-foreground">
            {[pick(locale, s.role, s.roleAm), s.department ? pick(locale, s.department, s.departmentAm) : null].filter(Boolean).join(", ")}
          </p>
          {years ? <p className="mt-1 text-muted-foreground">{L.years}: <span className="tabular-nums">{years}</span></p> : null}
          {bio ? <p className="mt-6 max-w-[65ch] text-lg leading-relaxed whitespace-pre-line">{bio}</p> : null}
          {quote ? <blockquote className="mt-8 max-w-[60ch] border-y border-gold/40 py-5 font-heading text-2xl leading-snug">{quote}</blockquote> : null}
        </div>
      </div>
      {photos.length ? (
        <section className="mt-14">
          <h2 className="mb-6 font-heading text-3xl font-semibold">{L.photosOf}</h2>
          <PhotoGrid photos={photos} locale={locale} t={t} />
        </section>
      ) : null}
    </article>
  );
}

export function PhotoGrid({ photos, locale, t }: { photos: PublicPhoto[]; locale: Locale; t: Dictionary }) {
  const L = t.pillars.showcase;
  const text = (en: string | null, am: string | null) => (locale === "am" ? (am ?? en) : (en ?? am)) ?? "";
  return (
    <MemorialGallery
      labels={{ open: t.common.open, close: L.close, prev: L.prev, next: L.next }}
      photos={photos.map((p) => {
        const caption = `${text(p.captionEn, p.captionAm)}`;
        return { src: p.image, w: p.width, h: p.height, caption, alt: text(p.altEn, p.altAm) || caption };
      })}
    />
  );
}

/** The story as a line through time. Long texts open in place. */
export function Timeline({ events, photos, locale, t }: { events: PublicEvent[]; photos?: (PublicPhoto & { eventId: string | null })[]; locale: Locale; t: Dictionary }) {
  const L = t.pillars.showcase;
  const text = (en: string | null, am: string | null) => (locale === "am" ? (am ?? en) : (en ?? am)) ?? "";
  return (
    <ol className="relative ml-[18px] border-l-2 border-gold/50">
      {events.map((e) => {
        const more = photos?.filter((p) => p.eventId === e.id) ?? [];
        const body = text(e.descriptionEn, e.descriptionAm);
        return (
          <li key={e.id} id={e.id} className="relative scroll-mt-28 pb-11 pl-7 sm:pb-14 last:pb-0 sm:pl-12">
            <span className="absolute top-0 -left-[19px] grid size-9 place-items-center rounded-full border border-gold/50 bg-card text-gold shadow-sm"><EthiopianCross className="size-6" strokeWidth={3.4} /></span>
            <p className="font-heading text-xl font-semibold text-primary dark:text-gold">{locale === "en" ? (e.dateLabelEn ?? e.dateLabel) : e.dateLabel}</p>
            <div className={cn("mt-1 grid gap-6", e.photo && "md:grid-cols-[1fr_20rem]")}>
              <div>
                <h3 className="font-heading text-2xl font-semibold sm:text-3xl">{text(e.titleEn, e.titleAm)}</h3>
                <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground"><Badge>{L.eventCategory[e.category]}</Badge></p>
                {body.length > 420 ? (
                  <details className="group mt-3 max-w-[65ch] leading-relaxed">
                    <summary className="cursor-pointer list-none">
                      <span className="group-open:hidden">{body.slice(0, body.lastIndexOf(" ", 360))}… <span className="font-medium underline decoration-gold underline-offset-4">{t.blog.readMore}</span></span>
                      <span className="hidden font-medium underline decoration-gold underline-offset-4 group-open:inline">{L.close}</span>
                    </summary>
                    <p className="mt-2 whitespace-pre-line">{body}</p>
                  </details>
                ) : body ? (
                  <p className="mt-3 max-w-[65ch] leading-relaxed whitespace-pre-line">{body}</p>
                ) : null}
              </div>
              {e.photo ? <ShowcaseImage src={e.photo} alt={text(e.titleEn, e.titleAm)} className="aspect-[4/3] w-full rounded-lg border border-gold/30" /> : null}
            </div>
            {more.length ? <div className="mt-6"><PhotoGrid photos={more} locale={locale} t={t} /></div> : null}
          </li>
        );
      })}
    </ol>
  );
}

export function AlbumCard({ a, locale, t }: { a: PublicAlbum; locale: Locale; t: Dictionary }) {
  const L = t.pillars.showcase;
  const title = (locale === "am" ? (a.titleAm ?? a.titleEn) : (a.titleEn ?? a.titleAm)) ?? "";
  return (
    <Link href={lp(locale, `/gallery/${a.id}`)} className="group block">
      <div className="relative overflow-hidden rounded-lg border border-gold/30">
        <ShowcaseImage src={a.cover.image} alt="" className="aspect-[4/3] w-full transition duration-700 group-hover:scale-[1.03]" />
        <Badge className="absolute top-3 left-3">{L.albumCategory[a.category]}</Badge>
      </div>
      <h3 className="mt-3 font-heading text-2xl font-semibold group-hover:text-primary dark:group-hover:text-gold">{title}</h3>
      <p className="text-sm text-muted-foreground">{L.photos.replace("{n}", String(a.count))}</p>
    </Link>
  );
}
