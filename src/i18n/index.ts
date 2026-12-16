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

/** "5:30 PM" as it is said in Amharic, where the day starts at six: "ከቀኑ 11፡30". */
export function localTime(locale: Locale, time: string) {
  const m = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (locale !== "am" || !m) return time;
  const h24 = (Number(m[1]) % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0);
  const part = h24 < 6 ? "ከሌሊቱ" : h24 < 12 ? "ከጠዋቱ" : h24 < 18 ? "ከቀኑ" : "ከምሽቱ";
  return `${part} ${(h24 + 6) % 12 || 12}፡${m[2]}`;
}

/** Terms have one name in the database; "Term 1" is shown in Amharic on Amharic pages. */
export const termLabel = (locale: Locale, name: string) => (locale === "am" ? name.replace(/^Term (\d+)$/i, "ወሰነ ትምህርት $1") : name);

/** Short words that are stored once, in English. Known ones are shown in Amharic on Amharic pages; the rest stay as typed. */
const WORDS: Record<string, string> = {
  Excellent: "እጅግ በጣም ጥሩ", "Very good": "በጣም ጥሩ", Good: "ጥሩ", Satisfactory: "አጥጋቢ", "Needs improvement": "መሻሻል ይገባዋል",
  prayer: "ጸሎት", families: "ቤተሰብ", timkat: "ጥምቀት", feasts: "በዓላት", geez: "ግእዝ", liturgy: "ሥርዓተ ቅዳሴ", learning: "ትምህርት",
  "new students": "አዲስ ተማሪዎች", saints: "ቅዱሳን", abo: "አቦ", fasting: "ጾም", genna: "ገና",
};
export const word = (locale: Locale, w: string) => (locale === "am" ? (WORDS[w] ?? w) : w);
const PLACES: [RegExp, string][] = [[/^Meeting room/i, "የስብሰባ ክፍል"], [/^Hymn hall/i, "የመዝሙር አዳራሽ"], [/^Abinet room/i, "የአብነት ክፍል"], [/^Room/i, "ክፍል"], [/^Hall/i, "አዳራሽ"]];
export const placeLabel = (locale: Locale, p: string) => (locale === "am" ? PLACES.reduce((s, [re, am]) => s.replace(re, am), p) : p);
