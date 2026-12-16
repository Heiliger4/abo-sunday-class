import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHero } from "@/components/site/page-hero";
import { AlbumCard, ShowcaseGate } from "@/components/site/showcase";
import { publishedAlbums } from "@/domain/showcase";
import { getDictionary, lp } from "@/i18n";
import { getLocale } from "@/lib/i18n-server";
import { pageSeo } from "@/lib/seo";
import { cn } from "@/lib/utils";

type Props = PageProps<"/[lang]/gallery">;

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const L = getDictionary(locale).pillars.showcase;
  return pageSeo({ locale, path: "/gallery", title: L.gallery, description: L.galleryIntro });
}

export default async function GalleryPage({ searchParams }: Props) {
  const locale = await getLocale();
  const L = getDictionary(locale).pillars.showcase;
  return (
    <ShowcaseGate locale={locale}>
      <PageHero eyebrow={L.galleryEyebrow} title={L.gallery} subtitle={L.galleryIntro} />
      <section className="mx-auto min-h-[50vh] max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <Suspense>
          <Albums searchParams={searchParams} />
        </Suspense>
      </section>
    </ShowcaseGate>
  );
}

async function Albums({ searchParams }: Pick<Props, "searchParams">) {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const L = t.pillars.showcase;
  const [albums, sp] = await Promise.all([publishedAlbums(), searchParams]);
  if (!albums.length) return <p className="py-16 text-center text-lg text-muted-foreground">{L.emptyGallery}</p>;
  const cats = [...new Set(albums.map((a) => a.category))];
  const cat = cats.find((c) => c === sp.category);
  const tab = (href: string, label: string, on: boolean) => (
    <Link key={label} href={href} scroll={false} aria-current={on ? "page" : undefined} className={cn("rounded-md border px-4 py-2.5 text-sm font-medium", on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-gold")}>{label}</Link>
  );
  return (
    <>
      {cats.length > 1 ? (
        <nav className="mb-10 flex flex-wrap gap-2" aria-label={L.category}>
          {tab(lp(locale, "/gallery"), L.allCategories, !cat)}
          {cats.map((c) => tab(`${lp(locale, "/gallery")}?category=${c}`, L.albumCategory[c], c === cat))}
        </nav>
      ) : null}
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {albums.filter((a) => !cat || a.category === cat).map((a) => <AlbumCard key={a.id} a={a} locale={locale} t={t} />)}
      </div>
    </>
  );
}
