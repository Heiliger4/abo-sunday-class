"use client";
import { useLayoutEffect, useRef } from "react";

/**
 * Next.js keeps the page you just left hidden in memory, and a hidden video
 * goes on playing. Leaving runs effect clean-ups, so that is where we stop it.
 * `replace` (not `src =`) adds no step to the browser's Back history.
 */
export function silence(frame: HTMLIFrameElement | null) {
  frame?.contentWindow?.location.replace("about:blank");
}

/** Wraps stored HTML (blog posts): embedded videos are reset when the reader leaves. */
export function StopMediaOnLeave({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = ref.current;
    return () => root?.querySelectorAll("iframe").forEach((f) => f.replaceWith(f.cloneNode()));
  }, []);
  return <div ref={ref}>{children}</div>;
}
