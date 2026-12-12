"use client";
import { Check, Link2, Send, Share2 } from "lucide-react";
import { useState } from "react";

/** Share via the device sheet when there is one, plus Telegram / Facebook / WhatsApp and copy-link. */
export function ShareButtons({ url, title, labels }: { url: string; title: string; labels: { share: string; copyLink: string; copied: string } }) {
  const [copied, setCopied] = useState(false);
  const full = () => (url.startsWith("http") ? url : `${window.location.origin}${url}`);
  const btn = "grid size-10 place-items-center rounded-md border border-border bg-card text-muted-foreground transition hover:border-gold hover:text-foreground";
  const open = (u: string) => window.open(u, "_blank", "noopener,noreferrer,width=640,height=560");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs font-semibold tracking-[0.2em] text-muted-foreground uppercase">{labels.share}</span>
      <button
        type="button"
        className={btn}
        aria-label={labels.share}
        onClick={async () => {
          if (navigator.share) await navigator.share({ title, url: full() }).catch(() => {});
          else open(`https://t.me/share/url?url=${encodeURIComponent(full())}&text=${encodeURIComponent(title)}`);
        }}
      >
        <Share2 className="size-4" />
      </button>
      <button type="button" className={btn} aria-label="Telegram" onClick={() => open(`https://t.me/share/url?url=${encodeURIComponent(full())}&text=${encodeURIComponent(title)}`)}>
        <Send className="size-4" />
      </button>
      <button type="button" className={btn} aria-label="Facebook" onClick={() => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(full())}`)}>
        <span className="text-sm font-bold">f</span>
      </button>
      <button type="button" className={btn} aria-label="WhatsApp" onClick={() => open(`https://wa.me/?text=${encodeURIComponent(`${title} ${full()}`)}`)}>
        <span className="text-[11px] font-bold">WA</span>
      </button>
      <button
        type="button"
        className={btn}
        aria-label={copied ? labels.copied : labels.copyLink}
        onClick={async () => {
          await navigator.clipboard.writeText(full()).catch(() => {});
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }}
      >
        {copied ? <Check className="size-4 text-gold" /> : <Link2 className="size-4" />}
      </button>
      <span className="sr-only" aria-live="polite">{copied ? labels.copied : ""}</span>
    </div>
  );
}
