import Link from "next/link";
import { EthiopianCross } from "./ethiopian-cross";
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
    <Link href={href} className={cn("group flex items-center gap-3", className)}>
      <span
        className={cn(
          "relative grid size-11 shrink-0 place-items-center rounded-full ring-1 transition-transform duration-500 group-hover:rotate-45",
          light ? "bg-white/10 text-gold ring-gold/40 backdrop-blur" : "bg-primary/8 text-gold ring-gold/40",
        )}
      >
        <EthiopianCross className="size-8" strokeWidth={3} />
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className={cn("truncate font-heading text-base font-semibold sm:text-lg", light ? "text-white" : "text-foreground")}>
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
