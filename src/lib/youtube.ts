/** Extracts an 11-char YouTube video id from a URL or a bare id. */
export function parseYouTubeId(input: string | null | undefined): string | null {
  if (!input) return null;
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  try {
    const url = new URL(s);
    const host = url.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return url.pathname.slice(1, 12) || null;
    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      const v = url.searchParams.get("v");
      if (v && /^[\w-]{11}$/.test(v)) return v;
      const m = url.pathname.match(/\/(?:embed|shorts|live|v)\/([\w-]{11})/);
      if (m) return m[1];
    }
  } catch {
    /* not a URL */
  }
  return null;
}

export const ytThumb = (id: string, q: "hq" | "maxres" | "sd" = "hq") =>
  `https://i.ytimg.com/vi/${id}/${q === "maxres" ? "maxresdefault" : q === "sd" ? "sddefault" : "hqdefault"}.jpg`;
