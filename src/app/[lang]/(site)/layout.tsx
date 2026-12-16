import { Suspense } from "react";
import { Footer } from "@/components/site/footer";
import { Navbar } from "@/components/site/navbar";
import { RevealObserver } from "@/components/reveal-observer";
import { getDictionary, lp, type Locale } from "@/i18n";
import { getLocale } from "@/lib/i18n-server";
import { showcaseFilled } from "@/domain/showcase";
import { getSiteSettings } from "@/lib/site";

async function SiteFooter({ locale }: { locale: Locale }) {
  "use cache";
  const [s, has] = await Promise.all([getSiteSettings(), showcaseFilled()]);
  return <Footer locale={locale} t={getDictionary(locale)} s={s} has={has} />;
}

export default async function SiteLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const [s, has] = await Promise.all([getSiteSettings(), showcaseFilled()]);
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
        // Only the main ones; the footer has every page.
        links={[
          { href: lp(locale, "/about"), label: t.nav.about },
          ...(has.servants ? [{ href: lp(locale, "/servants"), label: t.nav.servants }] : []),
          ...(has.gallery ? [{ href: lp(locale, "/gallery"), label: t.nav.gallery }] : []),
          { href: lp(locale, "/schedule"), label: t.nav.schedule },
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
