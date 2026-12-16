import Image from "next/image";
import Link from "next/link";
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
      <span
        className={cn(
          "relative grid size-11 shrink-0 place-items-center rounded-full ring-1",
          light ? "bg-white/10 text-gold ring-gold/40 backdrop-blur" : "bg-primary/8 text-gold ring-gold/40",
        )}
      >
        <Image src="/images/holy-crosses/mark.webp" alt="" width={88} height={88} className="size-9" />
      </span>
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
