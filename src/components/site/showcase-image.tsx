import { cn } from "@/lib/utils";

/** Uploaded photos live at showcase/… and come in two sizes; sample photos are files under /images. */
export const showcaseSrc = (src: string, small = false) =>
  src.startsWith("/") ? src : `/api/${(small ? src.replace(/\.webp$/, "-s.webp") : src).split("/").map(encodeURIComponent).join("/")}`;

/**
 * Deliberately not next/image: its optimised copies stay in a long-lived cache, and
 * these photos must disappear at once when consent is withdrawn. They are already
 * stored small and as WebP.
 */
export function ShowcaseImage({ src, alt, className, large, width, height }: { src: string; alt: string; className?: string; large?: boolean; width?: number; height?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={showcaseSrc(src, !large)} alt={alt} width={width} height={height} loading="lazy" decoding="async" className={cn("bg-muted object-cover", className)} />
  );
}
