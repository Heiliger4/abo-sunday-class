import { mapEmbed } from "@/lib/maps";
/**
 * Google Maps satellite view with street names (no API key needed). The iframe
 * is lazy: nothing is fetched until the footer nears the viewport, and Google's
 * own gesture handling keeps page scrolling free.
 */
export function LocationMap({ lat, lng, title, locale }: { lat: number; lng: number; title: string; locale: "en" | "am" }) {
  const src = mapEmbed({ lat, lng }, locale);
  return (
    <div className="relative aspect-[16/11] overflow-hidden rounded-lg bg-[oklch(0.25_0.03_264)] ring-1 ring-gold/25">
      <iframe title={title} src={src} loading="lazy" allowFullScreen referrerPolicy="no-referrer-when-downgrade" className="absolute inset-0 size-full border-0" />
    </div>
  );
}
