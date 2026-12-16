import { Suspense } from "react";
import { Footer } from "@/components/site/footer";
import { Navbar } from "@/components/site/navbar";
import { RevealObserver } from "@/components/reveal-observer";
import { getDictionary, lp, type Locale } from "@/i18n";
import { getLocale } from "@/lib/i18n-server";
import { getSiteSettings } from "@/lib/site";

async function SiteFooter({ locale }: { locale: Locale }) {
  "use cache";
  const s = await getSiteSettings();
  return <Footer locale={locale} t={getDictionary(locale)} s={s} />;
}

export default async function SiteLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const s = await getSiteSettings();
  return (
    <>
      <a
        href="#main"
        className="sr-only z-[60] rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t.common.skip}
      </a>
      <Suspense fallback={<div className="fixed inset-x-0 top-0 z-50 h-16" />}>
      <Navbar
        locale={locale}
        homeHref={lp(locale, "/")}
        name={locale === "am" ? s.nameAm || s.nameEn : s.nameEn}
        tagline={locale === "am" ? s.taglineAm || s.taglineEn : s.taglineEn}
        links={[
          { href: lp(locale, "/about"), label: t.nav.about },
          { href: lp(locale, "/servants"), label: t.nav.servants },
          { href: lp(locale, "/history"), label: t.nav.history },
          { href: lp(locale, "/gallery"), label: t.nav.gallery },
          { href: lp(locale, "/blog"), label: t.nav.blog },
          { href: lp(locale, "/schedule"), label: t.nav.schedule },
    { href: lp(locale, "/calendar"), label: t.nav.calendar },
          { href: lp(locale, "/courses"), label: t.nav.courses },
          { href: lp(locale, "/announcements"), label: t.nav.announcements },
        ]}
        menuLabel={t.nav.menu}
        themeLabel={t.common.theme}
      />
      </Suspense>
      <main id="main">{children}</main>
      <SiteFooter locale={locale} />
      <Suspense>
        <RevealObserver />
      </Suspense>
    </>
  );
}
