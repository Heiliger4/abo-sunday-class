"use client";
import { MousePointerClick } from "lucide-react";
import { useState } from "react";

/**
 * OpenStreetMap preview. The iframe is lazy (fetched only when the footer nears
 * the viewport) and inert until clicked, so scrolling past never gets trapped.
 */
export function LocationMap({ lat, lng, title, activateLabel }: { lat: number; lng: number; title: string; activateLabel: string }) {
  const [active, setActive] = useState(false);
  const d = 0.006;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d}%2C${lat - d * 0.65}%2C${lng + d}%2C${lat + d * 0.65}&layer=mapnik&marker=${lat}%2C${lng}`;
  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-[oklch(0.25_0.03_264)] ring-1 ring-gold/25">
      <iframe
        title={title}
        src={src}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="map-tone absolute inset-0 size-full border-0"
        tabIndex={active ? 0 : -1}
      />
      {!active ? (
        <button
          type="button"
          onClick={() => setActive(true)}
          className="group absolute inset-0 flex items-end justify-center bg-gradient-to-t from-night/70 via-transparent to-transparent p-3"
        >
          <span className="inline-flex items-center gap-2 rounded-md bg-night/80 px-3 py-1.5 text-xs text-white/85 backdrop-blur transition group-hover:text-gold">
            <MousePointerClick className="size-3.5" />
            {activateLabel}
          </span>
        </button>
      ) : null}
    </div>
  );
}
