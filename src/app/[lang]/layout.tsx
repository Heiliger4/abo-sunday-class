import type { Metadata, Viewport } from "next";
import { OG_IMAGE, SITE_URL } from "@/lib/seo";
import { Cormorant_Garamond, Inter, Noto_Sans_Ethiopic, Noto_Serif_Ethiopic } from "next/font/google";
import { notFound } from "next/navigation";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getDictionary, hasLocale, locales } from "@/i18n";
import { getSiteSettings } from "@/lib/site";
import "../globals.css";

const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });
// Ethiopic fonts are not preloaded: the browser only fetches them when Amharic glyphs appear.
const ethiopicSerif = Noto_Serif_Ethiopic({
  subsets: ["ethiopic"],
  weight: ["500", "600", "700"],
  variable: "--font-ethiopic-serif",
  display: "swap",
  preload: false,
});
const ethiopicSans = Noto_Sans_Ethiopic({
  subsets: ["ethiopic"],
  weight: ["400", "500", "600"],
  variable: "--font-ethiopic-sans",
  display: "swap",
  preload: false,
});

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : "en";
  const t = getDictionary(locale);
  const s = await getSiteSettings();
  const name = locale === "am" ? s.nameAm || s.nameEn : s.nameEn;
  const tagline = locale === "am" ? s.taglineAm || s.taglineEn : s.taglineEn;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${name} · ${tagline}`, template: `%s · ${name}` },
    description: t.meta.description,
    applicationName: name,
    keywords: [
      "Saris Abo", "Sunday School", "Ethiopian Orthodox Tewahedo Church", "Abune Gebre Menfes Kidus", "Debre Genet",
      "Addis Ababa church", "Orthodox education", "Ge'ez", "Mezmur", "Bible study",
      "ሳሪስ አቦ", "ሰንበት ትምህርት ቤት", "ኦርቶዶክስ ተዋሕዶ", "አቡነ ገብረ መንፈስ ቅዱስ",
    ],
    category: "education",
    creator: name,
    publisher: name,
    formatDetection: { telephone: true, email: true, address: true },
    alternates: { languages: { en: "/", am: "/am", "x-default": "/" } },
    openGraph: {
      siteName: name,
      title: `${name} · ${tagline}`,
      description: t.meta.description,
      images: [OG_IMAGE],
      type: "website",
      locale: locale === "am" ? "am_ET" : "en_US",
    },
    twitter: { card: "summary_large_image", title: name, description: t.meta.description, images: [OG_IMAGE.url] },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
    icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }], apple: "/apple-touch-icon.png" },
    manifest: "/manifest.webmanifest",
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } } : {}),
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f9f6ee" },
    { media: "(prefers-color-scheme: dark)", color: "#141a2e" },
  ],
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <html
      lang={lang}
      suppressHydrationWarning
      className={`${display.variable} ${body.variable} ${ethiopicSerif.variable} ${ethiopicSans.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="min-h-dvh">
        <ThemeProvider>
          <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
          <Toaster richColors position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
