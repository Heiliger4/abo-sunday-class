import type { Metadata } from "next";
import { lp, type Locale } from "@/i18n";
import { SITE_URL } from "@/lib/site-url";

export { SITE_URL };
/** Chat apps remember a picture by its address: give it a new file name whenever it changes.
 * The share card, one per language (1200 × 630, under 300 KB so WhatsApp shows it). */
export const ogImage = (locale: Locale) => ({
  url: `/share-church-${locale}.jpg`,
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: locale === "am" ? "ሳሪስ አቦ ኦርቶዶክስ ተዋሕዶ ቤተ ክርስቲያን" : "Saris Abo Orthodox Tewahedo Church",
});

/** Canonical + hreflang alternates + Open Graph/Twitter for a public page. */
export function pageSeo({
  locale,
  path,
  title,
  description,
  images,
  type = "website",
}: {
  locale: Locale;
  path: string;
  title: string | { absolute: string };
  description: string;
  images?: { url: string; width?: number; height?: number; alt?: string }[];
  type?: "website" | "article";
}): Metadata {
  const plain = typeof title === "string" ? title : title.absolute;
  const imgs = images?.length ? images : [ogImage(locale)];
  return {
    title,
    description,
    alternates: {
      canonical: lp(locale, path),
      languages: { en: lp("en", path), am: lp("am", path), "x-default": lp("en", path) },
    },
    openGraph: {
      type,
      siteName: locale === "am" ? "ሳሪስ አቦ ኦርቶዶክስ ተዋሕዶ ቤተ ክርስቲያን" : "Saris Abo Orthodox Tewahedo Church",
      url: lp(locale, path),
      title: plain,
      description,
      locale: locale === "am" ? "am_ET" : "en_US",
      alternateLocale: locale === "am" ? ["en_US"] : ["am_ET"],
      images: imgs,
    },
    twitter: { card: "summary_large_image", title: plain, description, images: imgs.map((i) => i.url) },
  };
}

/** Serialises JSON-LD safely for a <script> tag. */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
