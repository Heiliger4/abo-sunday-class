import { cn } from "@/lib/utils";

/**
 * A slim strip of the painted angels from the ceiling of Debre Birhan Selassie,
 * Gondar, used as a section divider. A repeating CSS background, no JS.
 */
const BANDS = {
  1: "url(/images/art/angels-strip.webp)",
  2: "url(/images/art/angels-strip-2.webp)",
} as const;

export const ANGELS_CREDIT = {
  author: "Rod Waddington",
  license: "CC BY-SA 2.0",
  licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0",
  source: "https://commons.wikimedia.org/wiki/File:Angelic_Church_Ceiling,_Gondar_(7180709208).jpg",
};

export function AngelDivider({ band = 1, className }: { band?: 1 | 2; className?: string }) {
  return (
    <div
      role="presentation"
      className={cn("angel-divider relative isolate overflow-hidden", className)}
      style={{ "--strip": BANDS[band] } as React.CSSProperties}
    />
  );
}
