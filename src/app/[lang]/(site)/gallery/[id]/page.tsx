import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { PhotoGrid, ShowcaseGate } from "@/components/site/showcase";
import { publishedAlbums, publishedPhotos } from "@/domain/showcase";
import { formatDate, getDictionary, lp, type Locale } from "@/i18n";
import { getLocale } from "@/lib/i18n-server";
import { pageSeo } from "@/lib/seo";

type Props = PageProps<"/[lang]/gallery/[id]">;
const find = async (id: string) => (await publishedAlbums()).find((a) => a.id === id);
const text = (l: Locale, en: string | null, am: string | null) => (l === "am" ? (am ?? en) : (en ?? am)) ?? "";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const locale = await getLocale();
  const a = await find(id);
  if (!a) return { title: getDictionary(locale).notFound.title, robots: { index: false } };
  const title = text(locale, a.titleEn, a.titleAm);
  return { ...(a.isSample ? { robots: { index: false } } : {}), ...pageSeo({ locale, path: `/gallery/${id}`, title, description: text(locale, a.descriptionEn, a.descriptionAm) || title }) };
}

export default async function AlbumPage({ params }: Props) {
  const locale = await getLocale();
  return (
    <ShowcaseGate locale={locale}>
      <div className="mx-auto min-h-[70vh] max-w-7xl px-4 pt-32 pb-24 sm:px-6 lg:px-8">
        <Suspense>
          <Album params={params} />
        </Suspense>
      </div>
    </ShowcaseGate>
  );
}

async function Album({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const locale = await getLocale();
  const t = getDictionary(locale);
  const [a, photos] = await Promise.all([find(id), publishedPhotos()]);
  if (!a) notFound();
  const about = text(locale, a.descriptionEn, a.descriptionAm);
  return (
    <>
      <Link href={lp(locale, "/gallery")} className="mb-8 inline-flex items-center gap-2 text-sm font-medium hover:text-primary"><ArrowLeft className="size-4" /> {t.pillars.showcase.gallery}</Link>
      <h1 className="font-heading text-4xl font-semibold sm:text-5xl">{text(locale, a.titleEn, a.titleAm)}</h1>
      <p className="mt-2 mb-3 flex items-center gap-2 text-muted-foreground">{[t.pillars.showcase.albumCategory[a.category], a.eventDate ? formatDate(locale, a.eventDate) : null].filter(Boolean).join(", ")}</p>
      {about ? <p className="mb-10 max-w-[65ch] text-lg leading-relaxed whitespace-pre-line">{about}</p> : <div className="mb-10" />}
      <PhotoGrid photos={photos.filter((p) => p.albumId === id)} locale={locale} t={t} />
    </>
  );
}
