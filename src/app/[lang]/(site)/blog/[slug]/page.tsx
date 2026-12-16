import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { StopMediaOnLeave } from "@/components/stop-media";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Clock, Hash } from "lucide-react";
import { EthiopianCross } from "@/components/brand/ethiopian-cross";
import { AngelDivider } from "@/components/site/angel-divider";
import { PostCard } from "@/components/site/post-card";
import { ShareButtons } from "@/components/site/share-buttons";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, getDictionary, lp, pick, word } from "@/i18n";
import { getPostBySlug, getRelatedPosts } from "@/lib/blog";
import { getLocale } from "@/lib/i18n-server";
import { jsonLd, pageSeo, SITE_URL } from "@/lib/seo";
import { getSiteSettings } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocale();
  const row = await getPostBySlug(decodeURIComponent(slug));
  if (!row) return { title: getDictionary(locale).notFound.title, robots: { index: false } };
  const { post } = row;
  const meta = pageSeo({
    locale,
    path: `/blog/${post.slug}`,
    title: pick(locale, post.titleEn, post.titleAm),
    description: pick(locale, post.excerptEn, post.excerptAm).slice(0, 300),
    images: post.coverUrl ? [{ url: post.coverUrl, alt: post.titleEn }] : undefined,
    type: "article",
  });
  return {
    ...meta,
    authors: row.authorName ? [{ name: row.authorName }] : undefined,
    keywords: post.tags,
    openGraph: {
      ...meta.openGraph,
      type: "article",
      publishedTime: post.publishedAt?.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      authors: row.authorName ? [row.authorName] : undefined,
      tags: post.tags,
      section: row.categoryEn ?? undefined,
    },
  };
}

export default function PostPage({ params }: PageProps<"/[lang]/blog/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 pt-40 pb-24">
          <Skeleton className="h-14 w-4/5" />
          <Skeleton className="mt-6 h-5 w-1/3" />
          <Skeleton className="mt-12 aspect-video w-full rounded-xl" />
        </div>
      }
    >
      <PostContent params={params} />
    </Suspense>
  );
}

async function PostContent({ params }: { params: PageProps<"/[lang]/blog/[slug]">["params"] }) {
  const { slug } = await params;
  const locale = await getLocale();
  const t = getDictionary(locale);
  const row = await getPostBySlug(decodeURIComponent(slug));
  if (!row) notFound();
  const { post } = row;
  const [related, site] = await Promise.all([getRelatedPosts(post.id, post.categoryId), getSiteSettings()]);
  const title = pick(locale, post.titleEn, post.titleAm);
  const useAm = locale === "am" && post.contentAm;
  const html = useAm ? post.contentAm! : post.contentEn || post.contentAm || "";
  const author = locale === "am" && row.authorNameAm ? row.authorNameAm : row.authorName;
  const path = lp(locale, `/blog/${post.slug}`);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "BlogPosting",
                headline: title,
                description: pick(locale, post.excerptEn, post.excerptAm),
                image: post.coverUrl ? `${SITE_URL}${post.coverUrl}` : `${SITE_URL}/og-${locale}.jpg`,
                datePublished: post.publishedAt?.toISOString(),
                dateModified: post.updatedAt.toISOString(),
                author: author ? { "@type": "Person", name: author } : undefined,
                publisher: { "@type": "Organization", name: site.nameEn, logo: { "@type": "ImageObject", url: `${SITE_URL}/icon-512.png` } },
                mainEntityOfPage: `${SITE_URL}${path}`,
                inLanguage: useAm ? "am" : "en",
                keywords: post.tags.join(", "),
                articleSection: row.categoryEn ?? undefined,
                timeRequired: `PT${post.readingMinutes}M`,
              },
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: t.nav.home, item: `${SITE_URL}${lp(locale, "/")}` },
                  { "@type": "ListItem", position: 2, name: t.blog.title, item: `${SITE_URL}${lp(locale, "/blog")}` },
                  { "@type": "ListItem", position: 3, name: title, item: `${SITE_URL}${path}` },
                ],
              },
            ],
          })}
      />

      <header className="relative isolate overflow-hidden bg-night pt-32 pb-16 text-white sm:pt-40">
        {post.coverUrl ? (
          <Image src={post.coverUrl} alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-35" />
        ) : null}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-night/60 via-night/80 to-night" />
        <EthiopianCross className="absolute top-1/2 left-1/2 -z-10 size-[30rem] -translate-x-1/2 -translate-y-1/2 text-gold/[0.06]" strokeWidth={0.8} />
        <div className="stagger mx-auto max-w-3xl px-4 text-center sm:px-6">
          <Link href={lp(locale, "/blog")} className="inline-flex items-center gap-1.5 text-sm text-white/65 hover:text-gold">
            <ArrowLeft className="size-4" /> {t.blog.backToBlog}
          </Link>
          {row.categorySlug ? (
            <p style={{ "--i": 1 } as React.CSSProperties} className="mt-6">
              <Link
                href={`${lp(locale, "/blog")}?category=${row.categorySlug}`}
                className="rounded-md bg-gold/15 px-3 py-1 text-xs font-semibold tracking-[0.2em] text-gold uppercase ring-1 ring-gold/40 hover:bg-gold/25"
              >
                {pick(locale, row.categoryEn, row.categoryAm)}
              </Link>
            </p>
          ) : null}
          <h1 style={{ "--i": 2 } as React.CSSProperties} className="mt-5 font-heading text-4xl leading-tight font-semibold text-balance sm:text-6xl">
            {title}
          </h1>
          <p style={{ "--i": 3 } as React.CSSProperties} className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-white/70">
            {author ? (
              <Link href={`${lp(locale, "/blog")}?author=${post.authorId}`} className="font-medium text-white hover:text-gold">
                {t.blog.by} {author}
              </Link>
            ) : null}
            {post.publishedAt ? <time dateTime={post.publishedAt.toISOString()}>{formatDate(locale, post.publishedAt, { day: "numeric", month: "long", year: "numeric" })}</time> : null}
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" /> {t.blog.minRead.replace("{n}", String(post.readingMinutes))}
            </span>
          </p>
        </div>
        {post.coverUrl ? (
          <div className="mx-auto mt-10 max-w-4xl px-4 sm:mt-12 sm:px-6">
            <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-black/40 shadow-2xl ring-1 ring-gold/40">
              <Image src={post.coverUrl} alt={title} fill priority sizes="(min-width: 896px) 896px, 100vw" className="object-cover" />
            </div>
          </div>
        ) : null}
      </header>

      <div className="tilet w-full" />

      <article className="bg-parchment py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <StopMediaOnLeave>
            <div className="prose-sacred drop-cap" lang={useAm ? "am" : undefined} dangerouslySetInnerHTML={{ __html: html }} />
          </StopMediaOnLeave>

          <div className="mt-14 flex flex-col gap-6 border-t border-gold/25 pt-8 sm:flex-row sm:items-center sm:justify-between">
            {post.tags.length ? (
              <ul className="flex flex-wrap gap-1.5">
                {post.tags.map((tag) => (
                  <li key={tag}>
                    <Link href={`${lp(locale, "/blog")}?tag=${encodeURIComponent(tag)}`} className="inline-flex items-center rounded bg-gold/10 px-2 py-1 text-xs hover:bg-gold/20">
                      <Hash className="size-3" />
                      {word(locale, tag)}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <span />
            )}
            <ShareButtons url={path} title={title} labels={t.blog} />
          </div>
          <p className="mt-10 text-center font-heading text-xl text-muted-foreground italic">{t.footer.blessing}</p>
        </div>
      </article>

      {related.length ? (
        <>
          <AngelDivider band={2} />
          <section className="py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <h2 className="mb-10 text-center font-heading text-4xl font-semibold">{t.blog.related}</h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((p, i) => (
                  <PostCard key={p.id} post={p} t={t} locale={locale} index={i} />
                ))}
              </div>
            </div>
          </section>
        </>
      ) : null}
    </>
  );
}
