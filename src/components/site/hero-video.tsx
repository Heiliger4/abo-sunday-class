"use client";
import Image from "next/image";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { silence } from "@/components/stop-media";
import { cn } from "@/lib/utils";

type Labels = { play: string; pause: string; mute: string; unmute: string };

/**
 * Cinematic background video:
 * 1. A local poster paints instantly (LCP) with a slow Ken Burns drift.
 * 2. Once the page is idle, the YouTube player is mounted (privacy-enhanced domain),
 *    muted and looping, then cross-faded in. No recommendations, no branding chrome.
 *    On phones it waits for the first touch or scroll.
 * 3. On Save-Data or reduced-motion, the video only loads when the visitor presses play.
 */
export function HeroVideo({ videoId, poster, labels }: { videoId: string; poster: string; labels: Labels }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  /** What the visitor asked for before the player could listen; applied once it is ready. */
  const ready = useRef(false);
  const waiting = useRef<{ play?: boolean; muted?: boolean }>({});
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const playing = mounted && !paused;
  const [muted, setMuted] = useState(true);

  // Leaving the page stops the video at once; coming back starts it afresh, muted.
  useLayoutEffect(() => {
    if (!mounted) return;
    const f = frame.current;
    return () => {
      silence(f);
      setMounted(false);
      setVisible(false);
      setPaused(false);
      setMuted(true);
    };
  }, [mounted]);

  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (conn?.saveData || reduce) return; // load only when the visitor presses play
    const start = () => setMounted(true);
    // Phones: the poster shows first and the player (about 1 MB) waits for the
    // first touch or scroll, so the page itself is ready sooner.
    if (window.matchMedia("(max-width: 767px)").matches) {
      const events = ["pointerdown", "touchstart", "scroll", "keydown"] as const;
      const go = (e: Event) => {
        // A tap on the play button is handled by the button itself.
        if (e.target instanceof Node && controls.current?.contains(e.target)) return;
        off();
        start();
      };
      const off = () => events.forEach((e) => window.removeEventListener(e, go));
      events.forEach((e) => window.addEventListener(e, go, { passive: true }));
      return off;
    }
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(start, 1200);
    return () => clearTimeout(id);
  }, []);

  const send = useCallback((message: object) => {
    frame.current?.contentWindow?.postMessage(JSON.stringify(message), "*");
  }, []);
  const apply = useCallback(
    ({ play, muted: mute }: { play?: boolean; muted?: boolean }) => {
      const run = (func: string) => send({ event: "command", func, args: [] });
      if (mute !== undefined) run(mute ? "mute" : "unMute");
      if (play !== undefined) run(play ? "playVideo" : "pauseVideo");
    },
    [send],
  );

  // Talk to the player: commands sent before it is ready are lost, so greet it
  // until it answers, then apply what was asked and follow its real state.
  useEffect(() => {
    if (!mounted) return;
    const hello = window.setInterval(() => send({ event: "listening", id: "hero" }), 250);
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || typeof e.data !== "string") return;
      let data: { event?: string; info?: { playerState?: number } | null };
      try {
        data = JSON.parse(e.data);
      } catch {
        return;
      }
      if (!ready.current && (data.event === "onReady" || data.event === "initialDelivery" || data.event === "infoDelivery")) {
        ready.current = true;
        window.clearInterval(hello);
        apply(waiting.current);
        waiting.current = {};
        return;
      }
      const state = data.event === "infoDelivery" ? data.info?.playerState : undefined;
      if (state === 1) setPaused(false);
      if (state === 2) setPaused(true);
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.clearInterval(hello);
      window.removeEventListener("message", onMessage);
      ready.current = false;
      waiting.current = {};
    };
  }, [mounted, send, apply]);

  const ask = (wish: { play?: boolean; muted?: boolean }) => {
    if (ready.current) apply(wish);
    else waiting.current = { ...waiting.current, ...wish };
  };
  const togglePlay = () => {
    if (!mounted) {
      setMounted(true);
      setPaused(false);
      return;
    }
    ask({ play: !playing });
    setPaused(playing);
  };
  const toggleMute = () => {
    // Some browsers pause a video when its sound comes on, so ask it to keep playing.
    ask(muted && playing ? { muted: false, play: true } : { muted: !muted });
    setMuted(!muted);
  };

  const params = new URLSearchParams({
    autoplay: "1",
    mute: "1",
    loop: "1",
    playlist: videoId,
    controls: "0",
    rel: "0",
    playsinline: "1",
    modestbranding: "1",
    iv_load_policy: "3",
    disablekb: "1",
    fs: "0",
    enablejsapi: "1",
  });

  return (
    <>
      {/* Sized from this box, not the window: the film always fills it at 16:9, without black edges */}
      <div className="@container-[size] absolute inset-0 overflow-hidden" aria-hidden>
        <Image
          src={poster}
          alt=""
          fill
          priority
          fetchPriority="high"
          quality={75}
          sizes="100vw"
          className="animate-ken-burns object-cover"
        />
        {mounted ? (
          <iframe
            ref={frame}
            title="Hero video"
            src={`https://www.youtube-nocookie.com/embed/${videoId}?${params}`}
            allow="autoplay; encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            tabIndex={-1}
            onLoad={() => window.setTimeout(() => setVisible(true), 1800)}
            className={cn(
              "pointer-events-none absolute top-1/2 left-1/2 h-[max(100cqh,56.25cqw)] w-[max(100cqw,177.78cqh)] max-w-none -translate-x-1/2 -translate-y-1/2 scale-[1.18] border-0 transition-opacity duration-[2000ms]",
              visible ? "opacity-100" : "opacity-0",
            )}
          />
        ) : null}
      </div>

      <div ref={controls} className="absolute right-4 bottom-20 z-20 flex gap-2 sm:right-8 sm:bottom-24">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? labels.pause : labels.play}
          title={playing ? labels.pause : labels.play}
          className="grid size-11 place-items-center rounded-md border border-white/25 bg-black/30 text-white backdrop-blur-md transition hover:scale-105 hover:border-gold hover:text-gold focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
        >
          {playing ? <Pause className="size-4" /> : <Play className="size-4 translate-x-px" />}
        </button>
        {mounted ? (
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? labels.unmute : labels.mute}
            title={muted ? labels.unmute : labels.mute}
            className="grid size-11 place-items-center rounded-md border border-white/25 bg-black/30 text-white backdrop-blur-md transition hover:scale-105 hover:border-gold hover:text-gold focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
          >
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
        ) : null}
      </div>
    </>
  );
}
