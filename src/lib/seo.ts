import type { Metadata } from "next";
import { lp, type Locale } from "@/i18n";

export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const OG_IMAGE = { url: "/og.jpg", width: 1200, height: 630, alt: "Saris Abo Sunday School · Debre Genet Abune Gebre Menfes Kidus Church" };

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
  const imgs = images?.length ? images : [OG_IMAGE];
  return {
    title,
    description,
    alternates: {
      canonical: lp(locale, path),
      languages: { en: lp("en", path), am: lp("am", path), "x-default": lp("en", path) },
    },
    openGraph: {
      type,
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
