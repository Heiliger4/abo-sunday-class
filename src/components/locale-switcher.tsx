"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

function Inner({ locale, className }: { locale: "en" | "am"; className?: string }) {
  const pathname = usePathname() || "/";
  const search = useSearchParams()?.toString();
  const base = locale === "am" ? pathname.replace(/^\/am(?=\/|$)/, "") || "/" : pathname;
  const target = locale === "am" ? base : base === "/" ? "/am" : `/am${base}`;
  const href = search ? `${target}?${search}` : target;
  return (
    <Link
      href={href}
      prefetch={false}
      hrefLang={locale === "am" ? "en" : "am"}
      className={cn(
        "inline-flex h-9 items-center gap-1 rounded-md px-3 text-sm font-medium transition-colors hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        className,
      )}
      aria-label={locale === "am" ? "Switch to English" : "ወደ አማርኛ ቀይር"}
    >
      <span className={cn(locale === "en" ? "font-ethiopic" : "")}>{locale === "am" ? "EN" : "አማ"}</span>
    </Link>
  );
}

export function LocaleSwitcher(props: { locale: "en" | "am"; className?: string }) {
  return (
    <Suspense fallback={<span className={cn("inline-flex h-9 w-12", props.className)} />}>
      <Inner {...props} />
    </Suspense>
  );
}
