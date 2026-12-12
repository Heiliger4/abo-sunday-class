"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** React tags a DOM node with its fiber once that node has been hydrated. */
const isHydrated = (el: Element) => Object.keys(el).some((k) => k.startsWith("__reactFiber$"));

/**
 * One observer for the whole page: any element with `data-reveal` animates in
 * when scrolled into view. Server Components only add an attribute, no per-item JS.
 * Streamed sections can reach the DOM before React hydrates them; touching their
 * attributes then would cause a hydration mismatch, so those wait a moment.
 */
export function RevealObserver() {
  const pathname = usePathname();
  useEffect(() => {
    const waiting = new Set<Element>();
    let timer = 0;
    const show = (el: Element) => {
      el.setAttribute("data-shown", "");
      io.unobserve(el);
      waiting.delete(el);
    };
    const retry = () => {
      timer = 0;
      for (const el of waiting) if (isHydrated(el)) show(el);
      if (waiting.size) timer = window.setTimeout(retry, 120);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) {
            waiting.delete(e.target);
            continue;
          }
          if (isHydrated(e.target)) show(e.target);
          else waiting.add(e.target);
        }
        if (waiting.size && !timer) timer = window.setTimeout(retry, 120);
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    const scan = () =>
      document.querySelectorAll("[data-reveal]:not([data-shown])").forEach((el) => io.observe(el));
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
      window.clearTimeout(timer);
    };
  }, [pathname]);
  return null;
}
