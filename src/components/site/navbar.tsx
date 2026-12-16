"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

type NavLink = { href: string; label: string };

export function Navbar({
  locale,
  homeHref,
  name,
  tagline,
  links,
  menuLabel,
  themeLabel,
}: {
  locale: "en" | "am";
  homeHref: string;
  name: string;
  tagline: string;
  links: NavLink[];
  menuLabel: string;
  themeLabel: string;
}) {
  const pathname = usePathname();
  const overHero = pathname === "/" || pathname === "/am";
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  const transparent = overHero && !scrolled && !open;
  const isActive = (href: string) => pathname === href || (href !== homeHref && pathname.startsWith(`${href}/`));

  // While the mobile menu is open: Esc closes it, the page behind does not scroll,
  // and growing the window past the breakpoint closes it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const mq = window.matchMedia("(min-width: 1024px)");
    const onMq = () => mq.matches && setOpen(false);
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onMq);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onMq);
    };
  }, [open]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-500",
        transparent
          ? "bg-transparent py-4"
          : "border-b border-border/60 bg-background/95 py-2 shadow-[0_8px_30px_-12px_rgb(0_0_0/0.25)] backdrop-blur-xl",
      )}
    >
      {/* scroll progress (CSS scroll-timeline, no JS) */}
      <div className="scroll-progress absolute inset-x-0 bottom-0 h-px origin-left bg-gradient-to-r from-transparent via-gold to-transparent" />
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Logo href={homeHref} name={name} tagline={tagline} light={transparent} className="min-w-0 shrink" />

        <ul className="mr-auto ml-4 hidden shrink-0 items-center gap-0.5 lg:flex xl:ml-8">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={cn(
                  "group relative rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                  transparent ? "text-white/85 hover:text-white" : "text-foreground/75 hover:text-foreground",
                  isActive(l.href) && (transparent ? "text-white" : "text-foreground"),
                )}
              >
                {l.label}
                <span
                  className={cn(
                    "absolute inset-x-3 -bottom-0.5 h-px origin-center bg-gold transition-transform duration-300 group-hover:scale-x-100",
                    isActive(l.href) ? "scale-x-100" : "scale-x-0",
                  )}
                />
              </Link>
            </li>
          ))}
        </ul>

        <div className={cn("flex shrink-0 items-center gap-0.5 sm:gap-1", transparent ? "text-white" : "text-foreground")}>
          <LocaleSwitcher locale={locale} />
          <ThemeToggle label={themeLabel} />
          <button
            type="button"
            className="ml-0.5 grid size-11 place-items-center rounded-md hover:bg-foreground/10 lg:hidden"
            aria-label={menuLabel}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>

      <div
        className={cn(
          "grid overflow-hidden transition-[grid-template-rows] duration-500 lg:hidden",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
        inert={!open}
      >
        <div className="min-h-0">
          <ul className="mx-auto grid max-h-[calc(100dvh-4.5rem)] max-w-7xl gap-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-6 sm:grid-cols-2 sm:px-6 lg:px-8">
            {links.map((l, i) => (
              <li key={l.href} style={{ transitionDelay: `${i * 40}ms` }} className={cn("transition-all duration-500", open ? "translate-x-0 opacity-100" : "-translate-x-4 opacity-0")}>
                <Link
                  href={l.href}
                  aria-current={isActive(l.href) ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex min-h-12 items-center rounded-lg border-l-2 px-4 py-3 text-base font-medium transition hover:bg-muted",
                    isActive(l.href) ? "border-gold bg-gold/10 text-foreground" : "border-transparent text-foreground/80",
                  )}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </header>
  );
}
