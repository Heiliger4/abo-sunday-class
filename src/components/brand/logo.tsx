import Link from "next/link";
import { SacredCross } from "./sacred-cross";
import { cn } from "@/lib/utils";

export function Logo({
  href,
  name,
  tagline,
  className,
  light = false,
}: {
  href: string;
  name: string;
  tagline?: string;
  className?: string;
  light?: boolean;
}) {
  return (
    <Link href={href} className={cn("group flex items-center gap-2.5 sm:gap-3", className)}>
      <SacredCross name="wheel" priority sizes="60px" className="h-12 shrink-0 drop-shadow-[0_2px_4px_rgb(0_0_0/0.3)] sm:h-[3.25rem]" />
      <span className="flex min-w-0 flex-col leading-tight">
        <span className={cn("line-clamp-2 font-heading text-[0.95rem] leading-[1.15] font-semibold text-balance sm:text-lg sm:leading-tight", tagline && "xl:whitespace-nowrap", light ? "text-white" : "text-foreground")}>
          {name}
        </span>
        {tagline ? (
          <span className={cn("hidden truncate text-[11px] tracking-wide sm:block", light ? "text-white/70" : "text-muted-foreground")}>
            {tagline}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
