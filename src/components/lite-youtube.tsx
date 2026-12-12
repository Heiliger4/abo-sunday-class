"use client";
import Image from "next/image";
import { Play } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { silence } from "@/components/stop-media";
import { ytThumb } from "@/lib/youtube";
import { cn } from "@/lib/utils";

/** Click-to-load YouTube: ~0 KB until the visitor presses play. */
export function LiteYouTube({
  id,
  title,
  playLabel = "Play",
  className,
  autoLoad = false,
}: {
  id: string;
  title: string;
  playLabel?: string;
  className?: string;
  autoLoad?: boolean;
}) {
  const [active, setActive] = useState(autoLoad);
  const frame = useRef<HTMLIFrameElement>(null);
  // Leaving the page stops the video at once; coming back shows the play button.
  useLayoutEffect(() => {
    if (!active) return;
    const f = frame.current;
    return () => {
      silence(f);
      setActive(false);
    };
  }, [active]);
  return (
    <div className={cn("relative aspect-video w-full overflow-hidden rounded-xl bg-black", className)}>
      {active ? (
        <iframe
          ref={frame}
          className="absolute inset-0 size-full border-0"
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setActive(true)}
          className="group absolute inset-0 size-full"
          aria-label={`${playLabel}: ${title}`}
        >
          <Image
            src={ytThumb(id, "hq")}
            alt=""
            fill
            sizes="(max-width: 768px) 100vw, 800px"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20" />
          <span className="absolute top-1/2 left-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-gold text-gold-foreground shadow-2xl ring-8 ring-gold/25 transition-transform duration-300 group-hover:scale-110">
            <Play className="size-7 translate-x-0.5 fill-current" />
          </span>
        </button>
      )}
    </div>
  );
}
