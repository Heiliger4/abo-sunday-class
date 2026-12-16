import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { EthiopianCross } from "@/components/brand/ethiopian-cross";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  subtitle,
  actions,
  back,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
        {back ? (
          <Link href={back.href} className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ChevronLeft className="size-4" />
            {back.label}
          </Link>
        ) : null}
        <h1 className="font-heading text-3xl font-semibold sm:text-4xl">{title}</h1>
        {subtitle ? <p className="mt-1.5 text-muted-foreground">{subtitle}</p> : null}
        <div className="mt-4 h-px w-20 bg-gradient-to-r from-gold to-transparent" />
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon,
  hint,
  tone = "primary",
  index = 0,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  hint?: string;
  tone?: "primary" | "gold" | "green" | "blue";
  index?: number;
}) {
  const tones = {
    primary: "from-primary/15 to-primary/5 text-primary dark:text-gold",
    gold: "from-gold/25 to-gold/5 text-[oklch(0.5_0.1_70)] dark:text-gold",
    green: "from-liturgical-green/20 to-liturgical-green/5 text-liturgical-green",
    blue: "from-chart-4/20 to-chart-4/5 text-chart-4",
  };
  return (
    <div
      className="card-sacred group relative overflow-hidden rounded-2xl border border-border bg-card p-5 shadow-sm transition-all duration-300 animate-in fade-in slide-in-from-bottom-3 fill-mode-both hover:shadow-md"
      style={{ animationDelay: `${index * 70}ms`, animationDuration: "600ms" }}
    >
      <EthiopianCross className="absolute -right-6 -bottom-6 size-24 text-gold/[0.07]" strokeWidth={2} />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-2 font-heading text-4xl font-semibold tabular-nums">{value}</p>
          {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        <span className={cn("grid size-11 place-items-center rounded-xl bg-gradient-to-br", tones[tone])}>{icon}</span>
      </div>
    </div>
  );
}

export function EmptyState({ title, children, icon }: { title: string; children?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gold/40 bg-card/50 px-6 py-14 text-center animate-in fade-in duration-500">
      <span className="grid size-16 place-items-center rounded-full bg-gold/10 text-gold">
        {icon ?? <EthiopianCross className="size-10" strokeWidth={2.4} />}
      </span>
      <p className="mt-4 max-w-sm text-muted-foreground">{title}</p>
      {children ? <div className="mt-5">{children}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  hint,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode;
  hint?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("min-w-0 rounded-2xl border border-border bg-card shadow-sm", className)}>
      {title || actions ? (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          {title ? (
            <div className="min-w-0">
              <h2 className="font-heading text-xl font-semibold">{title}</h2>
              {hint ? <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p> : null}
            </div>
          ) : (
            <span />
          )}
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function Pagination({
  page,
  pageCount,
  hrefFor,
  labels,
}: {
  page: number;
  pageCount: number;
  hrefFor: (p: number) => string;
  labels: { previous: string; next: string; page: string; of: string };
}) {
  if (pageCount <= 1) return null;
  return (
    <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
      <span className="text-muted-foreground">
        {labels.page} {page} {labels.of} {pageCount}
      </span>
      <div className="flex gap-2">
        <Link
          aria-disabled={page <= 1}
          href={hrefFor(Math.max(1, page - 1))}
          className={cn("inline-flex items-center gap-1 rounded-md border px-3 py-1.5 hover:bg-muted", page <= 1 && "pointer-events-none opacity-40")}
        >
          <ChevronLeft className="size-4" /> {labels.previous}
        </Link>
        <Link
          aria-disabled={page >= pageCount}
          href={hrefFor(Math.min(pageCount, page + 1))}
          className={cn("inline-flex items-center gap-1 rounded-md border px-3 py-1.5 hover:bg-muted", page >= pageCount && "pointer-events-none opacity-40")}
        >
          {labels.next} <ChevronRight className="size-4" />
        </Link>
      </div>
    </nav>
  );
}

export function Pill({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "green" | "red" | "gold" | "primary" }) {
  const tones = {
    muted: "bg-muted text-muted-foreground",
    green: "bg-liturgical-green/12 text-liturgical-green",
    red: "bg-destructive/10 text-destructive",
    gold: "bg-gold/20 text-[oklch(0.45_0.09_70)] dark:text-gold",
    primary: "bg-primary/10 text-primary dark:text-gold",
  };
  return <span className={cn("inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", tones[tone])}>{children}</span>;
}

/** A labelled value. */
export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium break-words">{children || "-"}</dd>
    </div>
  );
}
