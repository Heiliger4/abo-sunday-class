import en, { type Dictionary } from "./en";
import am from "./am";

export const locales = ["en", "am"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
export type { Dictionary };

const dictionaries: Record<Locale, Dictionary> = { en, am };

export const hasLocale = (v: string | undefined | null): v is Locale => v === "en" || v === "am";
export const getDictionary = (locale: Locale): Dictionary => dictionaries[locale] ?? en;

/** Build a locale-aware href. English lives at the root, Amharic under /am. */
export function lp(locale: Locale, path: string = "/"): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  if (locale === "en") return p;
  return p === "/" ? "/am" : `/am${p}`;
}

/** Pick the localized value of bilingual DB content, falling back to English. */
export function pick(locale: Locale, en: string | null | undefined, am: string | null | undefined): string {
  if (locale === "am" && am && am.trim()) return am;
  return en ?? "";
}

export function formatDate(locale: Locale, d: Date | string | null | undefined, opts?: Intl.DateTimeFormatOptions) {
  if (!d) return "-";
  const date = typeof d === "string" ? new Date(d.length === 10 ? `${d}T00:00:00Z` : d) : d;
  // Defaults apply only when the caller picks no fields of its own; otherwise
  // { weekday: "short" } would come back as "Sat, 12 Dec 2026".
  const picksFields = opts && Object.keys(opts).some((k) => k !== "timeZone" && k !== "hour12");
  return new Intl.DateTimeFormat(locale === "am" ? "am-ET" : "en-GB", {
    ...(picksFields ? {} : { day: "numeric", month: "short", year: "numeric" }),
    timeZone: "Africa/Addis_Ababa",
    ...opts,
  }).format(date);
}

export function formatDateTime(locale: Locale, d: Date | string | null | undefined) {
  return formatDate(locale, d, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** Value for <input type="datetime-local"> in Addis Ababa time. */
export function toAddisInput(d: Date | null | undefined) {
  if (!d) return "";
  return new Date(d.getTime() + 3 * 3600_000).toISOString().slice(0, 16);
}

/** Today's date (YYYY-MM-DD) in Addis Ababa. */
export function addisToday() {
  return new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10);
}
