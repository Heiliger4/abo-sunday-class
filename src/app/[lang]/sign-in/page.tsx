import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, CalendarClock, MapPin, Navigation, Phone } from "lucide-react";
import { EthiopianCross } from "@/components/brand/ethiopian-cross";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { getDictionary, lp } from "@/i18n";
import { getLocale } from "@/lib/i18n-server";
import { getSiteSettings, siteCoords } from "@/lib/site";
import { toGeez } from "@/lib/geez";
import { SignInForm } from "./sign-in-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = getDictionary(await getLocale());
  return { title: t.nav.signIn, robots: { index: false, follow: false } };
}

export default async function SignInPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const s = await getSiteSettings();
  const name = locale === "am" ? s.nameAm || s.nameEn : s.nameEn;
  const address = locale === "am" ? s.addressAm || s.address : s.address;
  const geo = siteCoords(s);
  const directions = geo
    ? `https://www.google.com/maps/dir/?api=1&destination=${geo.lat},${geo.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      {/* Registration is in person: say so first */}
      <aside className="relative isolate overflow-hidden bg-night text-white">
        <Image
          src="/images/church-facade.jpg"
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 55vw, 100vw"
          className="animate-ken-burns -z-10 object-cover opacity-40"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-tr from-night via-night/85 to-night/40" />
        <div className="tilet absolute inset-x-0 top-0" />
        <div className="stagger flex h-full flex-col justify-center px-6 pt-20 pb-12 sm:px-12 lg:px-14 lg:py-16">
          <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.25em] text-gold uppercase">
            <EthiopianCross className="size-5" strokeWidth={2.4} />
            {t.signIn.inPersonEyebrow}
          </p>
          <h1 style={{ "--i": 1 } as React.CSSProperties} className="mt-5 max-w-xl font-heading text-4xl leading-tight font-semibold text-balance sm:text-5xl">
            {t.signIn.inPersonTitle}
          </h1>
          <p style={{ "--i": 2 } as React.CSSProperties} className="mt-5 max-w-xl leading-relaxed text-white/75">
            {t.signIn.inPersonBody}
          </p>
          <ol style={{ "--i": 3 } as React.CSSProperties} className="mt-8 max-w-xl space-y-3">
            {t.signIn.inPersonSteps.map((step, i) => (
              <li key={step} className="flex items-center gap-4 rounded-lg border border-white/10 bg-white/[0.04] p-3 backdrop-blur-sm">
                <span className="grid size-10 shrink-0 place-items-center rounded-md bg-gold/15 font-heading text-xl text-gold ring-1 ring-gold/40">
                  {toGeez(i + 1)}
                </span>
                <span className="text-white/90">{step}</span>
              </li>
            ))}
          </ol>
          <dl style={{ "--i": 4 } as React.CSSProperties} className="mt-8 grid max-w-xl gap-5 text-sm sm:grid-cols-2">
            <div className="flex gap-3">
              <MapPin className="mt-0.5 size-4 shrink-0 text-gold" />
              <div>
                <dt className="text-xs tracking-[0.2em] text-white/50 uppercase">{t.signIn.inPersonWhere}</dt>
                <dd className="mt-1 text-white/90">{name}</dd>
                <dd className="text-white/60">{address}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <CalendarClock className="mt-0.5 size-4 shrink-0 text-gold" />
              <div>
                <dt className="text-xs tracking-[0.2em] text-white/50 uppercase">{t.signIn.inPersonWhen}</dt>
                <dd className="mt-1 text-white/90">{t.signIn.inPersonWhenValue}</dd>
              </div>
            </div>
          </dl>
          <div style={{ "--i": 5 } as React.CSSProperties} className="mt-8 flex flex-wrap gap-3">
            <a
              href={directions}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-gold px-5 py-2.5 text-sm font-semibold text-night shadow-lg shadow-gold/20 transition hover:brightness-110"
            >
              <Navigation className="size-4" /> {t.signIn.inPersonDirections}
            </a>
            {s.phone ? (
              <a
                href={`tel:${s.phone.replace(/[^\d+]/g, "")}`}
                className="inline-flex items-center gap-2 rounded-md border border-white/25 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-gold hover:text-gold"
              >
                <Phone className="size-4" /> {t.signIn.inPersonCall}
              </a>
            ) : null}
          </div>
        </div>
      </aside>

      <main className="bg-parchment relative flex flex-col">
        <div className="bg-lattice pointer-events-none absolute inset-0 opacity-50" aria-hidden />
        <div className="relative flex items-center justify-between p-5">
          <Link
            href={lp(locale, "/")}
            className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> {t.signIn.returnHome}
          </Link>
          <div className="flex items-center gap-1">
            <LocaleSwitcher locale={locale} />
            <ThemeToggle label={t.common.theme} />
          </div>
        </div>
        <div className="relative flex flex-1 items-center justify-center px-5 pb-16">
          <div className="stagger w-full max-w-md">
            <div style={{ "--i": 0 } as React.CSSProperties} className="text-center">
              <span className="mx-auto grid size-20 place-items-center rounded-full bg-primary/10 text-gold ring-1 ring-gold/40">
                <EthiopianCross className="size-14" strokeWidth={2.4} />
              </span>
              <p className="mt-4 font-heading text-lg font-semibold text-primary dark:text-gold">{name}</p>
            </div>
            <div
              style={{ "--i": 1 } as React.CSSProperties}
              className="mt-8 rounded-xl border border-gold/30 bg-card/80 p-8 shadow-[0_30px_80px_-30px] shadow-primary/30 backdrop-blur-xl sm:p-10"
            >
              <p className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">{t.signIn.haveAccount}</p>
              <h2 className="mt-2 font-heading text-4xl font-semibold">{t.signIn.title}</h2>
              <p className="mt-2 text-muted-foreground">{t.signIn.subtitle}</p>
              <div className="my-7 gold-hairline" />
              <Suspense>
                <SignInForm
                  portalHref={lp(locale, "/portal")}
                  labels={{ ...t.signIn, required: t.common.required }}
                />
              </Suspense>
            </div>
            <p style={{ "--i": 2 } as React.CSSProperties} className="mt-6 text-center text-sm text-muted-foreground">
              {t.signIn.noAccountNote}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
