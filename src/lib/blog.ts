import "server-only";
import { and, arrayContains, asc, count, desc, eq, ilike, ne, or, sql, type SQL } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import sanitize from "sanitize-html";
import { db, schema } from "@/db";

export const BLOG_TAG = "blog";
export const PAGE_SIZE = 9;

/* ───────────────────────────── Content safety ───────────────────────────── */

/**
 * Everything the editor can produce, and nothing more. Runs on save, so pages
 * render stored HTML directly. Iframes are allowed only for YouTube embeds.
 */
export function cleanHtml(html: string): string {
  return sanitize(html, {
    allowedTags: [
      "p", "br", "h2", "h3", "h4", "strong", "b", "em", "i", "u", "s", "mark", "sub", "sup", "code", "pre",
      "blockquote", "ul", "ol", "li", "hr", "a", "img", "figure", "figcaption", "div", "span",
      "table", "thead", "tbody", "tr", "th", "td", "colgroup", "col", "iframe",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "title", "width", "height"],
      iframe: ["src", "width", "height", "allowfullscreen", "allow", "frameborder"],
      div: ["data-youtube-video"],
      th: ["colspan", "rowspan", "colwidth"],
      td: ["colspan", "rowspan", "colwidth"],
      col: ["style"],
      mark: ["data-color"],
      "*": ["style", "class"],
    },
    allowedStyles: {
      "*": { "text-align": [/^(left|right|center|justify)$/] },
      col: { "min-width": [/^\d+px$/], width: [/^\d+px$/] },
    },
    allowedClasses: { "*": ["tableWrapper"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["http", "https"] },
    allowProtocolRelative: false,
    allowedIframeHostnames: ["www.youtube.com", "www.youtube-nocookie.com"],
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          ...(attribs.href && /^https?:/i.test(attribs.href) ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {}),
        },
      }),
      img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy", decoding: "async" } }),
    },
    // Images may be our own uploads (relative) or https.
    exclusiveFilter: (frame) =>
      frame.tag === "img" && !(frame.attribs.src?.startsWith("/api/media/blog/") || /^https:\/\//.test(frame.attribs.src ?? "")),
  });
}

export function textOf(html: string) {
  return sanitize(html, { allowedTags: [], allowedAttributes: {} }).replace(/\s+/g, " ").trim();
}

/** ~200 words a minute; Ge'ez script runs a little slower, so count characters too. */
export function readingMinutes(html: string) {
  const text = textOf(html);
  const words = text.split(" ").filter(Boolean).length;
  return Math.max(1, Math.round(Math.max(words / 200, text.length / 1100)));
}

export function slugify(input: string) {
  const base = input
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return base || "post";
}

/* ───────────────────────────── Public queries ───────────────────────────── */

export type PostFilters = {
  category?: string; // slug
  author?: string; // user id
  tag?: string;
  q?: string;
  sort?: "new" | "old" | "read";
  page?: number;
};

const cardFields = {
  id: schema.blogPost.id,
  slug: schema.blogPost.slug,
  titleEn: schema.blogPost.titleEn,
  titleAm: schema.blogPost.titleAm,
  excerptEn: schema.blogPost.excerptEn,
  excerptAm: schema.blogPost.excerptAm,
  coverUrl: schema.blogPost.coverUrl,
  tags: schema.blogPost.tags,
  featured: schema.blogPost.featured,
  readingMinutes: schema.blogPost.readingMinutes,
  publishedAt: schema.blogPost.publishedAt,
  categorySlug: schema.blogCategory.slug,
  categoryEn: schema.blogCategory.nameEn,
  categoryAm: schema.blogCategory.nameAm,
  authorId: schema.user.id,
  authorName: schema.user.name,
  authorNameAm: schema.user.nameAm,
};
export type PostCard = Awaited<ReturnType<typeof getPublishedPosts>>["posts"][number];

const published = () => and(eq(schema.blogPost.status, "published"), sql`${schema.blogPost.publishedAt} <= now()`)!;

export async function getPublishedPosts(f: PostFilters) {
  "use cache";
  cacheTag(BLOG_TAG);
  cacheLife("hours");
  const conds: SQL[] = [published()];
  if (f.category) conds.push(eq(schema.blogCategory.slug, f.category));
  if (f.author) conds.push(eq(schema.blogPost.authorId, f.author));
  if (f.tag) conds.push(arrayContains(schema.blogPost.tags, [f.tag]));
  if (f.q) {
    const like = `%${f.q.replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
    conds.push(
      or(
        ilike(schema.blogPost.titleEn, like),
        ilike(schema.blogPost.titleAm, like),
        ilike(schema.blogPost.excerptEn, like),
        ilike(schema.blogPost.excerptAm, like),
        ilike(schema.blogPost.contentEn, like),
        ilike(schema.blogPost.contentAm, like),
      )!,
    );
  }
  const where = and(...conds);
  const page = Math.max(1, f.page ?? 1);
  const order =
    f.sort === "old"
      ? [asc(schema.blogPost.publishedAt)]
      : f.sort === "read"
        ? [asc(schema.blogPost.readingMinutes), desc(schema.blogPost.publishedAt)]
        : [desc(schema.blogPost.publishedAt)];
  const base = db
    .select(cardFields)
    .from(schema.blogPost)
    .leftJoin(schema.blogCategory, eq(schema.blogCategory.id, schema.blogPost.categoryId))
    .leftJoin(schema.user, eq(schema.user.id, schema.blogPost.authorId));
  const [posts, [{ total }]] = await Promise.all([
    base.where(where).orderBy(...order).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE),
    db
      .select({ total: count() })
      .from(schema.blogPost)
      .leftJoin(schema.blogCategory, eq(schema.blogCategory.id, schema.blogPost.categoryId))
      .where(where),
  ]);
  return { posts, total, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Facets for the filter bar: categories, authors and tags that have published posts. */
export async function getBlogFacets() {
  "use cache";
  cacheTag(BLOG_TAG);
  cacheLife("hours");
  const [categories, authors, tagRows] = await Promise.all([
    db
      .select({
        slug: schema.blogCategory.slug,
        nameEn: schema.blogCategory.nameEn,
        nameAm: schema.blogCategory.nameAm,
        n: count(schema.blogPost.id),
      })
      .from(schema.blogCategory)
      .leftJoin(schema.blogPost, and(eq(schema.blogPost.categoryId, schema.blogCategory.id), published()))
      .groupBy(schema.blogCategory.id)
      .orderBy(asc(schema.blogCategory.sortOrder), asc(schema.blogCategory.nameEn)),
    db
      .select({ id: schema.user.id, name: schema.user.name, nameAm: schema.user.nameAm, n: count(schema.blogPost.id) })
      .from(schema.blogPost)
      .innerJoin(schema.user, eq(schema.user.id, schema.blogPost.authorId))
      .where(published())
      .groupBy(schema.user.id)
      .orderBy(desc(count(schema.blogPost.id))),
    db
      .select({ tag: sql<string>`unnest(${schema.blogPost.tags})`.as("tag") })
      .from(schema.blogPost)
      .where(published()),
  ]);
  const tagCount = new Map<string, number>();
  for (const { tag } of tagRows) tagCount.set(tag, (tagCount.get(tag) ?? 0) + 1);
  const tags = [...tagCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 24).map(([tag, n]) => ({ tag, n }));
  return { categories, authors, tags };
}

export async function getPostBySlug(slug: string) {
  "use cache";
  cacheTag(BLOG_TAG, `post:${slug}`);
  cacheLife("hours");
  const [row] = await db
    .select({
      post: schema.blogPost,
      categorySlug: schema.blogCategory.slug,
      categoryEn: schema.blogCategory.nameEn,
      categoryAm: schema.blogCategory.nameAm,
      authorName: schema.user.name,
      authorNameAm: schema.user.nameAm,
    })
    .from(schema.blogPost)
    .leftJoin(schema.blogCategory, eq(schema.blogCategory.id, schema.blogPost.categoryId))
    .leftJoin(schema.user, eq(schema.user.id, schema.blogPost.authorId))
    .where(and(eq(schema.blogPost.slug, slug), published()))
    .limit(1);
  return row ?? null;
}

/** Same category first, then most recent. */
export async function getRelatedPosts(id: string, categoryId: string | null, limit = 3) {
  "use cache";
  cacheTag(BLOG_TAG);
  cacheLife("hours");
  return db
    .select(cardFields)
    .from(schema.blogPost)
    .leftJoin(schema.blogCategory, eq(schema.blogCategory.id, schema.blogPost.categoryId))
    .leftJoin(schema.user, eq(schema.user.id, schema.blogPost.authorId))
    .where(and(published(), ne(schema.blogPost.id, id)))
    .orderBy(
      categoryId ? desc(sql`(${schema.blogPost.categoryId} = ${categoryId})`) : desc(schema.blogPost.publishedAt),
      desc(schema.blogPost.publishedAt),
    )
    .limit(limit);
}

export async function getLatestPosts(limit = 3) {
  "use cache";
  cacheTag(BLOG_TAG);
  cacheLife("hours");
  return db
    .select(cardFields)
    .from(schema.blogPost)
    .leftJoin(schema.blogCategory, eq(schema.blogCategory.id, schema.blogPost.categoryId))
    .leftJoin(schema.user, eq(schema.user.id, schema.blogPost.authorId))
    .where(published())
    .orderBy(desc(schema.blogPost.featured), desc(schema.blogPost.publishedAt))
    .limit(limit);
}

export async function getPublishedSlugs() {
  "use cache";
  cacheTag(BLOG_TAG);
  cacheLife("hours");
  return db
    .select({ slug: schema.blogPost.slug, updatedAt: schema.blogPost.updatedAt })
    .from(schema.blogPost)
    .where(published());
}
