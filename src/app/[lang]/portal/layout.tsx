import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { KeyRound } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { MobileNav } from "@/components/portal/mobile-nav";
import { SidebarNav } from "@/components/portal/sidebar";
import { UserMenu } from "@/components/portal/user-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { Skeleton } from "@/components/ui/skeleton";
import { lp } from "@/i18n";
import { getDict } from "@/lib/i18n-server";
import { navFor } from "@/lib/nav";
import { displayName, requireUser } from "@/lib/session";
import { getSiteSettings } from "@/lib/site";

/** The portal is private: keep it out of search engines entirely. */
export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };

export default function PortalLayout({ children }: LayoutProps<"/[lang]/portal">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const { locale, t } = await getDict();
  const [user, s] = await Promise.all([requireUser(locale), getSiteSettings()]);
  const groups = navFor(user.role, locale, t);
  const name = locale === "am" ? s.nameAm || s.nameEn : s.nameEn;
  const brand = <Logo href={lp(locale, "/portal")} name={name} />;
  return (
    <div className="portal bg-parchment min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="tilet w-full opacity-80" />
        <div className="p-5">{brand}</div>
        <div className="flex-1 overflow-y-auto px-4 pb-6">
          <SidebarNav groups={groups} />
        </div>
        <p className="border-t border-sidebar-border px-5 py-4 font-heading text-sm text-sidebar-foreground/60 italic">
          {t.portal.greeting}
        </p>
      </aside>
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-2 border-b border-border/70 bg-background/80 px-4 backdrop-blur-xl sm:px-6">
          <MobileNav groups={groups} header={brand} label={t.nav.menu} />
          <div className="flex-1" />
          <LocaleSwitcher locale={locale} />
          <ThemeToggle label={t.common.theme} />
          <UserMenu
            name={displayName(locale, user)}
            username={user.username ?? ""}
            roleLabel={t.roles[user.role]}
            profileHref={lp(locale, "/portal/profile")}
            siteHref={lp(locale, "/")}
            homeHref={lp(locale, "/")}
            labels={{ profile: t.portal.sidebar.profile, signOut: t.nav.signOut, viewSite: t.portal.sidebar.viewSite }}
          />
        </header>
        {user.mustChangePassword ? (
          <Link
            href={lp(locale, "/portal/profile")}
            className="flex items-center gap-2 border-b border-gold/40 bg-gold/15 px-6 py-2.5 text-sm font-medium hover:bg-gold/25"
          >
            <KeyRound className="size-4 text-gold" /> {t.profile.mustChange}
          </Link>
        ) : null}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-10">{children}</main>
      </div>
    </div>
  );
}

function ShellSkeleton() {
  return (
    <div className="portal bg-parchment min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      <aside className="hidden h-dvh space-y-3 border-r border-sidebar-border bg-sidebar p-5 lg:block">
        <Skeleton className="h-11 w-48" />
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </aside>
      <div>
        <div className="h-16 border-b border-border/70" />
        <div className="mx-auto max-w-7xl space-y-6 px-6 py-8">
          <Skeleton className="h-10 w-72" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
