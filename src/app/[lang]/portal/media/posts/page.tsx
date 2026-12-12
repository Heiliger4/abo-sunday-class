import Link from "next/link";
import { and, desc, eq, gt, ilike, or, sql, type SQL } from "drizzle-orm";
import { ExternalLink, NotebookPen, Pencil, Plus, Search, Star, Trash2 } from "lucide-react";
import { ConfirmAction } from "@/components/portal/forms";
import { selectClass } from "@/components/portal/fields";
import { EmptyState, PageHeader, Pagination, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { db, schema } from "@/db";
import { formatDate, lp, pick } from "@/i18n";
import { portalPage } from "@/lib/page";
import { deletePostAction } from "@/server/media";

const PER_PAGE = 20;

export default async function PostsAdmin({ searchParams }: PageProps<"/[lang]/portal/media/posts">) {
  const { t, locale, p, now } = await portalPage(["admin", "media"]);
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).trim() : "");
  const q = str("q").slice(0, 100);
  const status = ["draft", "published", "scheduled"].includes(str("status")) ? str("status") : "";
  const category = /^[0-9a-f-]{36}$/i.test(str("category")) ? str("category") : "";
  const author = str("author").slice(0, 64);
  const page = Math.max(1, Number.parseInt(str("page")) || 1);

  const conds: SQL[] = [];
  if (q) conds.push(or(ilike(schema.blogPost.titleEn, `%${q}%`), ilike(schema.blogPost.titleAm, `%${q}%`))!);
  if (status === "draft") conds.push(eq(schema.blogPost.status, "draft"));
  if (status === "published") conds.push(and(eq(schema.blogPost.status, "published"), sql`${schema.blogPost.publishedAt} <= now()`)!);
  if (status === "scheduled") conds.push(and(eq(schema.blogPost.status, "published"), gt(schema.blogPost.publishedAt, new Date(now)))!);
  if (category) conds.push(eq(schema.blogPost.categoryId, category));
  if (author) conds.push(eq(schema.blogPost.authorId, author));
  const where = conds.length ? and(...conds) : undefined;

  const [rows, [{ total }], categories, authors] = await Promise.all([
    db
      .select({ post: schema.blogPost, categoryEn: schema.blogCategory.nameEn, categoryAm: schema.blogCategory.nameAm, authorName: schema.user.name })
      .from(schema.blogPost)
      .leftJoin(schema.blogCategory, eq(schema.blogCategory.id, schema.blogPost.categoryId))
      .leftJoin(schema.user, eq(schema.user.id, schema.blogPost.authorId))
      .where(where)
      .orderBy(desc(schema.blogPost.updatedAt))
      .limit(PER_PAGE)
      .offset((page - 1) * PER_PAGE),
    db.select({ total: sql<number>`count(*)::int` }).from(schema.blogPost).where(where),
    db.select().from(schema.blogCategory).orderBy(schema.blogCategory.sortOrder, schema.blogCategory.nameEn),
    db
      .selectDistinct({ id: schema.user.id, name: schema.user.name })
      .from(schema.blogPost)
      .innerJoin(schema.user, eq(schema.user.id, schema.blogPost.authorId)),
  ]);

  const href = (n: number) => {
    const u = new URLSearchParams({ ...(q && { q }), ...(status && { status }), ...(category && { category }), ...(author && { author }), ...(n > 1 && { page: String(n) }) });
    return p(`/media/posts${u.size ? `?${u}` : ""}`);
  };
  const statusOf = (post: typeof schema.blogPost.$inferSelect) =>
    post.status === "draft" ? "draft" : post.publishedAt && post.publishedAt.getTime() > now ? "scheduled" : "published";

  return (
    <>
      <PageHeader
        title={t.blog.posts}
        subtitle={t.blog.results.replace("{n}", String(total))}
        actions={
          <Button asChild>
            <Link href={p("/media/posts/new")}>
              <Plus className="size-4" /> {t.blog.newPost}
            </Link>
          </Button>
        }
      />
      <form className="mb-5 flex flex-wrap items-center gap-2" role="search">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder={t.blog.searchPlaceholder} className="pl-9" aria-label={t.blog.search} />
        </div>
        <select name="status" defaultValue={status} className={`${selectClass} w-40`} aria-label={t.common.status}>
          <option value="">{t.common.all}</option>
          <option value="published">{t.blog.statusPublished}</option>
          <option value="scheduled">{t.blog.statusScheduled}</option>
          <option value="draft">{t.blog.statusDraft}</option>
        </select>
        <select name="category" defaultValue={category} className={`${selectClass} w-44`} aria-label={t.blog.category}>
          <option value="">{t.blog.allCategories}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {pick(locale, c.nameEn, c.nameAm)}
            </option>
          ))}
        </select>
        <select name="author" defaultValue={author} className={`${selectClass} w-44`} aria-label={t.blog.author}>
          <option value="">{t.blog.allAuthors}</option>
          {authors.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline">
          {t.common.filter}
        </Button>
      </form>

      {rows.length === 0 ? (
        <EmptyState title={t.blog.noPosts} icon={<NotebookPen className="size-8" />} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t.blog.titleLabel}</TableHead>
                <TableHead>{t.common.status}</TableHead>
                <TableHead className="hidden md:table-cell">{t.blog.category}</TableHead>
                <TableHead className="hidden lg:table-cell">{t.blog.author}</TableHead>
                <TableHead className="hidden sm:table-cell">{t.blog.publishAt}</TableHead>
                <TableHead className="w-28" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ post, categoryEn, categoryAm, authorName }) => {
                const st = statusOf(post);
                return (
                  <TableRow key={post.id}>
                    <TableCell className="max-w-80">
                      <Link href={p(`/media/posts/${post.id}`)} className="flex items-center gap-1.5 font-medium hover:underline">
                        {post.featured ? <Star className="size-3.5 shrink-0 fill-gold text-gold" /> : null}
                        <span className="truncate">{pick(locale, post.titleEn, post.titleAm)}</span>
                      </Link>
                      <span className="text-xs text-muted-foreground">{t.blog.minRead.replace("{n}", String(post.readingMinutes))}</span>
                    </TableCell>
                    <TableCell>
                      <Pill tone={st === "published" ? "green" : st === "scheduled" ? "gold" : "muted"}>
                        {st === "published" ? t.blog.statusPublished : st === "scheduled" ? t.blog.statusScheduled : t.blog.statusDraft}
                      </Pill>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{categoryEn ? pick(locale, categoryEn, categoryAm) : "-"}</TableCell>
                    <TableCell className="hidden lg:table-cell">{authorName ?? "-"}</TableCell>
                    <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                      {post.publishedAt ? formatDate(locale, post.publishedAt) : "-"}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button asChild variant="ghost" size="icon" aria-label={t.common.edit}>
                          <Link href={p(`/media/posts/${post.id}`)}>
                            <Pencil className="size-4" />
                          </Link>
                        </Button>
                        {st === "published" ? (
                          <Button asChild variant="ghost" size="icon" aria-label={t.blog.view}>
                            <a href={lp(locale, `/blog/${post.slug}`)} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="size-4" />
                            </a>
                          </Button>
                        ) : null}
                        <ConfirmAction
                          action={deletePostAction}
                          fields={{ id: post.id }}
                          title={t.blog.deletePost}
                          description={post.titleEn}
                          confirmLabel={t.common.delete}
                          cancelLabel={t.common.cancel}
                          trigger={
                            <Button variant="ghost" size="icon" aria-label={t.common.delete}>
                              <Trash2 className="size-4 text-destructive" />
                            </Button>
                          }
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
      <Pagination
        page={page}
        pageCount={Math.max(1, Math.ceil(total / PER_PAGE))}
        hrefFor={href}
        labels={{ previous: t.blog.prev, next: t.blog.next, page: "", of: "/" }}
      />
    </>
  );
}
