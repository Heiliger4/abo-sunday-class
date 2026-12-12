import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft, ChevronRight, Hash, Search, X } from "lucide-react";
import { AutoSubmitForm } from "@/components/site/auto-submit";
import { PageHero } from "@/components/site/page-hero";
import { PostCard } from "@/components/site/post-card";
import { getDictionary, lp, pick, type Dictionary, type Locale } from "@/i18n";
import { getBlogFacets, getPublishedPosts, type PostFilters } from "@/lib/blog";
import { getLocale } from "@/lib/i18n-server";
import { pageSeo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return pageSeo({ locale, path: "/blog", title: t.blog.title, description: t.blog.subtitle });
}

export default async function BlogPage({ searchParams }: PageProps<"/[lang]/blog">) {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return (
    <>
      <PageHero eyebrow={t.blog.eyebrow} title={t.blog.title} subtitle={t.blog.subtitle} />
      <section className="bg-parchment min-h-[60vh] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Suspense fallback={<BlogSkeleton />}>
            <BlogResults searchParams={searchParams} t={t} locale={locale} />
          </Suspense>
        </div>
      </section>
    </>
  );
}

function BlogSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="h-96 animate-pulse rounded-xl bg-muted/60" />
      ))}
    </div>
  );
}

async function BlogResults({ searchParams, t, locale }: { searchParams: Promise<Record<string, string | string[] | undefined>>; t: Dictionary; locale: Locale }) {
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).trim() : "");
  const f: PostFilters = {
    category: str("category").slice(0, 80) || undefined,
    author: str("author").slice(0, 64) || undefined,
    tag: str("tag").slice(0, 40).toLowerCase() || undefined,
    q: str("q").slice(0, 100) || undefined,
    sort: (["new", "old", "read"].includes(str("sort")) ? str("sort") : "new") as PostFilters["sort"],
    page: Math.max(1, Number.parseInt(str("page")) || 1),
  };
  const [{ posts, total, page, pages }, facets] = await Promise.all([getPublishedPosts(f), getBlogFacets()]);
  const base = lp(locale, "/blog");
  const href = (patch: Partial<Record<keyof PostFilters, string | number | undefined>>) => {
    const next = { category: f.category, author: f.author, tag: f.tag, q: f.q, sort: f.sort === "new" ? undefined : f.sort, page: undefined as number | undefined, ...patch };
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v !== undefined && v !== "" && !(k === "page" && v === 1)) u.set(k, String(v));
    return u.size ? `${base}?${u}` : base;
  };
  const filtered = Boolean(f.category || f.author || f.tag || f.q);
  const showFeatured = !filtered && page === 1 && f.sort === "new" && posts.length > 0;
  const [lead, ...rest] = showFeatured ? posts : [undefined, ...posts];
  const chip = (active: boolean) =>
    cn(
      "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition",
      active ? "border-primary bg-primary text-primary-foreground dark:border-gold dark:bg-gold dark:text-night" : "border-border bg-card hover:border-gold/60",
    );

  return (
    <>
      {/* Filter bar */}
      <div className="mb-10 space-y-5" data-reveal>
        <AutoSubmitForm action={base} className="flex flex-wrap items-center gap-2">
          {f.category ? <input type="hidden" name="category" value={f.category} /> : null}
          {f.tag ? <input type="hidden" name="tag" value={f.tag} /> : null}
          <div className="relative min-w-60 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              name="q"
              defaultValue={f.q}
              placeholder={t.blog.searchPlaceholder}
              aria-label={t.blog.search}
              className="h-11 w-full rounded-md border border-border bg-card pr-3 pl-9 text-sm shadow-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/30"
            />
          </div>
          <select name="author" defaultValue={f.author ?? ""} aria-label={t.blog.author} className="h-11 rounded-md border border-border bg-card px-3 text-sm shadow-sm">
            <option value="">{t.blog.allAuthors}</option>
            {facets.authors.map((a) => (
              <option key={a.id} value={a.id}>
                {locale === "am" && a.nameAm ? a.nameAm : a.name} ({a.n})
              </option>
            ))}
          </select>
          <select name="sort" defaultValue={f.sort} aria-label={t.blog.sort} className="h-11 rounded-md border border-border bg-card px-3 text-sm shadow-sm">
            <option value="new">{t.blog.sortNew}</option>
            <option value="old">{t.blog.sortOld}</option>
            <option value="read">{t.blog.sortRead}</option>
          </select>
          <button type="submit" className="h-11 rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90">
            {t.common.search}
          </button>
        </AutoSubmitForm>

        {facets.categories.length ? (
          <nav aria-label={t.blog.category} className="flex flex-wrap gap-2">
            <Link href={href({ category: undefined })} className={chip(!f.category)}>
              {t.blog.allCategories}
            </Link>
            {facets.categories.map((c) => (
              <Link key={c.slug} href={href({ category: c.slug })} className={chip(f.category === c.slug)} aria-current={f.category === c.slug ? "page" : undefined}>
                {pick(locale, c.nameEn, c.nameAm)}
                <span className="text-xs opacity-60">{c.n}</span>
              </Link>
            ))}
          </nav>
        ) : null}

        {facets.tags.length ? (
          <nav aria-label={t.blog.tag} className="flex flex-wrap gap-1.5">
            {facets.tags.map(({ tag }) => (
              <Link
                key={tag}
                href={href({ tag: f.tag === tag ? undefined : tag })}
                className={cn(
                  "inline-flex items-center rounded px-2 py-0.5 text-xs transition",
                  f.tag === tag ? "bg-gold/25 text-foreground ring-1 ring-gold" : "text-muted-foreground hover:bg-gold/10 hover:text-foreground",
                )}
              >
                <Hash className="size-3" />
                {tag}
              </Link>
            ))}
          </nav>
        ) : null}

        {filtered ? (
          <p className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            {t.blog.results.replace("{n}", String(total))}
            <Link href={base} className="inline-flex items-center gap-1 text-primary hover:underline dark:text-gold">
              <X className="size-3.5" /> {t.blog.clear}
            </Link>
          </p>
        ) : null}
      </div>

      {posts.length === 0 ? (
        <p className="py-24 text-center text-lg text-muted-foreground">{t.blog.noPosts}</p>
      ) : (
        <>
          {lead ? (
            <div className="mb-8">
              <PostCard post={lead} t={t} locale={locale} big />
            </div>
          ) : null}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((post, i) => (post ? <PostCard key={post.id} post={post} t={t} locale={locale} index={i} /> : null))}
          </div>
        </>
      )}

      {pages > 1 ? (
        <nav className="mt-12 flex items-center justify-between text-sm" aria-label="Pagination">
          <Link
            href={href({ page: page - 1 })}
            aria-disabled={page <= 1}
            className={cn("inline-flex items-center gap-1 rounded-md border border-border bg-card px-4 py-2 hover:border-gold", page <= 1 && "pointer-events-none opacity-40")}
          >
            <ChevronLeft className="size-4" /> {t.blog.prev}
          </Link>
          <span className="text-muted-foreground">{t.blog.page.replace("{n}", String(page)).replace("{m}", String(pages))}</span>
          <Link
            href={href({ page: page + 1 })}
            aria-disabled={page >= pages}
            className={cn("inline-flex items-center gap-1 rounded-md border border-border bg-card px-4 py-2 hover:border-gold", page >= pages && "pointer-events-none opacity-40")}
          >
            {t.blog.next} <ChevronRight className="size-4" />
          </Link>
        </nav>
      ) : null}
    </>
  );
}
