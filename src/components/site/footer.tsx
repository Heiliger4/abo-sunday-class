import { mapDirections, mapPlace } from "@/lib/maps";
import Link from "next/link";
import { ExternalLink, Flame, GraduationCap, Mail, MapPin, Navigation, Phone } from "lucide-react";
import { SacredCross } from "@/components/brand/sacred-cross";
import { EthiopianCross } from "@/components/brand/ethiopian-cross";
import { lp, type Dictionary, type Locale } from "@/i18n";
import { siteCoords, type SiteSettings } from "@/lib/site";
import { LocationMap } from "./location-map";

const socials = [
  { key: "facebook", label: "Facebook", path: "M14 9h3V5h-3c-2.8 0-4 1.8-4 4.3V11H7v4h3v9h4v-9h3l1-4h-4V9.6c0-.4.3-.6.7-.6z" },
  { key: "youtube", label: "YouTube", path: "M23 7.5s-.2-1.7-1-2.4c-.9-1-2-1-2.4-1C16.2 4 12 4 12 4s-4.2 0-7.6.1c-.5.1-1.5.1-2.4 1-.8.7-1 2.4-1 2.4S.8 9.4.8 11.3v1.4c0 1.9.2 3.8.2 3.8s.2 1.7 1 2.4c.9 1 2.1.9 2.6 1 1.9.2 7.4.2 7.4.2s4.2 0 7.6-.2c.5-.1 1.5-.1 2.4-1 .8-.7 1-2.4 1-2.4s.2-1.9.2-3.8v-1.4c0-1.9-.2-3.8-.2-3.8zM9.7 15V8.6l6.2 3.2z" },
  { key: "telegram", label: "Telegram", path: "M21.9 4.3 18.7 19.5c-.2 1.1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.2 1.4 11.7c-1-.3-1.1-1 .2-1.5L20.5 3c.9-.3 1.7.2 1.4 1.3z" },
  { key: "tiktok", label: "TikTok", path: "M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-2.6-2.6c.3 0 .5 0 .8.1V9.7a5.8 5.8 0 1 0 5 5.7V9.1a7.4 7.4 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.3-1.6z" },
] as const;

export function Footer({ locale, t, s, has }: { locale: Locale; t: Dictionary; s: SiteSettings; has: { servants: boolean; history: boolean; gallery: boolean } }) {
  const name = locale === "am" ? s.nameAm || s.nameEn : s.nameEn;
  const tagline = locale === "am" ? s.taglineAm || s.taglineEn : s.taglineEn;
  const address = locale === "am" ? s.addressAm || s.address : s.address;
  const links = [
    { href: lp(locale, "/"), label: t.nav.home },
    { href: lp(locale, "/about"), label: t.nav.about },
    ...(has.servants ? [{ href: lp(locale, "/servants"), label: t.nav.servants }] : []),
    ...(has.history ? [{ href: lp(locale, "/history"), label: t.nav.history }] : []),
    ...(has.gallery ? [{ href: lp(locale, "/gallery"), label: t.nav.gallery }] : []),
    { href: lp(locale, "/#programs"), label: t.nav.programs },
    { href: lp(locale, "/blog"), label: t.nav.blog },
    { href: lp(locale, "/schedule"), label: t.nav.schedule },
    { href: lp(locale, "/calendar"), label: t.nav.calendar },
    { href: lp(locale, "/courses"), label: t.nav.courses },
    { href: lp(locale, "/announcements"), label: t.nav.announcements },
  ];
  const geo = siteCoords(s);
  return (
    <footer id="visit" className="relative scroll-mt-0 overflow-hidden bg-night text-[oklch(0.92_0.015_85)]">
      <div className="tilet w-full opacity-90" />
      <EthiopianCross className="pointer-events-none absolute -right-24 -bottom-24 size-[28rem] text-gold/[0.06]" strokeWidth={1.2} />
      <div className="relative mx-auto grid max-w-7xl gap-9 px-4 py-12 sm:gap-12 sm:px-6 sm:py-16 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_0.95fr_1.25fr] lg:px-8">
        <div>
          <div className="flex items-center gap-3">
            <SacredCross name="wheel" sizes="60px" className="h-16 shrink-0" />
            <div>
              <p className="font-heading text-2xl font-semibold text-white">{name}</p>
              <p className="text-sm text-white/60">{tagline}</p>
            </div>
          </div>
          <p className="mt-6 max-w-md text-sm leading-relaxed text-white/65">{t.meta.description}</p>
          <p className="mt-6 font-heading text-lg text-gold italic">{t.footer.blessing}</p>
        </div>
        <div>
          <h3 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">{t.footer.quickLinks}</h3>
          <ul className="mt-4 grid grid-cols-2 gap-x-6 text-sm md:mt-5 md:gap-y-2.5">
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-10 items-center text-white/70 transition hover:text-gold md:min-h-0">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">{t.footer.contact}</h3>
          <ul className="mt-5 space-y-3 text-sm text-white/70">
            {address ? (
              <li className="flex gap-3">
                <MapPin className="mt-0.5 size-4 shrink-0 text-gold" />
                {address}
              </li>
            ) : null}
            {s.phone ? (
              <li className="flex gap-3">
                <Phone className="mt-0.5 size-4 shrink-0 text-gold" />
                <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="hover:text-gold">{s.phone}</a>
              </li>
            ) : null}
            {s.email ? (
              <li className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-gold" />
                <a href={`mailto:${s.email}`} className="hover:text-gold">{s.email}</a>
              </li>
            ) : null}
          </ul>
          <div className="mt-6 flex flex-wrap items-center gap-2" aria-label={t.footer.follow}>
            {socials.map((so) =>
              s[so.key] ? (
                <a
                  key={so.key}
                  href={s[so.key]}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={so.label}
                  className="grid size-10 place-items-center rounded-md border border-white/15 text-white/75 transition hover:-translate-y-0.5 hover:border-gold hover:text-gold"
                >
                  <svg viewBox="0 0 24 24" className="size-4 fill-current"><path d={so.path} /></svg>
                </a>
              ) : null,
            )}
            <Link
              href={lp(locale, "/portal")}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-gold px-4 text-sm font-semibold whitespace-nowrap text-gold-foreground shadow-lg shadow-gold/15 transition hover:-translate-y-0.5 hover:shadow-gold/35"
            >
              <GraduationCap className="size-4" /> {t.nav.portal}
            </Link>
          </div>
        </div>
        {geo ? (
          <div>
            <h3 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">{t.footer.mapTitle}</h3>
            <div className="mt-5">
              <LocationMap lat={geo.lat} lng={geo.lng} title={`${name} · ${t.footer.mapTitle}`} locale={locale} />
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
              <a
                href={mapDirections(geo)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-gold hover:underline"
              >
                <Navigation className="size-3.5" />
                {t.footer.mapDirections}
              </a>
              <a
                href={mapPlace(geo)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-white/65 hover:text-gold"
              >
                <ExternalLink className="size-3.5" />
                {t.footer.mapOpen}
              </a>
            </div>
          </div>
        ) : null}
      </div>
      <div className="relative border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            © {new Date().getFullYear()} {name}. {t.footer.rights}
          </p>
          <p className="flex flex-wrap items-center gap-x-1">
            <Flame className="mr-0.5 size-3.5 text-gold/80" aria-hidden />
            {locale === "am" ? (
              <>
                {t.memorial.crafted}
                <a href="https://example.com" target="_blank" rel="noopener noreferrer" className="font-medium text-white/75 hover:text-gold">
                  ቅዱስ
                </a>
                <span aria-hidden>·</span>
                <Link href={lp(locale, "/memorial/mesfin-ayalew")} className="font-medium text-gold/90 underline decoration-gold/40 underline-offset-4 hover:text-gold">
                  {t.memorial.name}
                </Link>
                መታሰቢያ
              </>
            ) : (
              <>
                {t.memorial.crafted}{" "}
                <a href="https://example.com" target="_blank" rel="noopener noreferrer" className="font-medium text-white/75 hover:text-gold">
                  Kidus
                </a>{" "}
                {t.memorial.inMemory}{" "}
                <Link href={lp(locale, "/memorial/mesfin-ayalew")} className="font-medium text-gold/90 underline decoration-gold/40 underline-offset-4 hover:text-gold">
                  {t.memorial.name}
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}
