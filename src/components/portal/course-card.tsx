import Link from "next/link";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { pick, type Locale } from "@/i18n";
import type { CourseInfo } from "@/lib/access";

export function CourseCard({
  c,
  href,
  locale,
  meta,
  index = 0,
}: {
  c: CourseInfo;
  href: string;
  locale: Locale;
  meta?: React.ReactNode;
  index?: number;
}) {
  return (
    <Link
      href={href}
      className="card-sacred group relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all duration-300 animate-in fade-in slide-in-from-bottom-3 fill-mode-both hover:-translate-y-1 hover:shadow-lg"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="relative h-24 overflow-hidden bg-gradient-to-br from-night-soft to-night-deep">
        <div className="bg-lattice absolute inset-0 opacity-60" />
        <span className="absolute top-4 left-5 rounded-md bg-black/20 px-2 py-1 font-mono text-xs font-semibold text-gold backdrop-blur">
          {c.subjectCode}
        </span>
        <BookOpen className="absolute -right-3 -bottom-4 size-24 text-white/10 transition-transform duration-500 group-hover:-rotate-12" />
        <ArrowUpRight className="absolute top-4 right-4 size-5 text-white/70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </div>
      <div className="p-5">
        <h3 className="font-heading text-xl font-semibold">{pick(locale, c.subjectName, c.subjectNameAm)}</h3>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {pick(locale, c.levelName, c.levelNameAm)} · {c.sectionName}
        </p>
        {meta ? <div className="mt-3 flex flex-wrap gap-2 text-xs">{meta}</div> : null}
      </div>
    </Link>
  );
}
