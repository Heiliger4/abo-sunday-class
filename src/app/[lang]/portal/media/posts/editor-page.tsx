import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { PageHeader } from "@/components/portal/ui";
import { db, schema } from "@/db";
import { lp, pick } from "@/i18n";
import { portalPage } from "@/lib/page";
import { savePostAction } from "@/server/media";
import { PostForm, type PostValues } from "./post-form";

/** <input type="datetime-local"> value in Addis Ababa time (UTC+3). */
const addisLocal = (d: Date | null) => (d ? new Date(d.getTime() + 3 * 3600_000).toISOString().slice(0, 16) : "");

export async function PostEditorPage({ id }: { id?: string }) {
  const { t, locale, p, now } = await portalPage(["admin", "media"]);
  let values: PostValues = { status: "draft" };
  let publicHref: string | undefined;
  if (id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
    const [post] = await db.select().from(schema.blogPost).where(eq(schema.blogPost.id, id));
    if (!post) notFound();
    values = { ...post, publishAt: addisLocal(post.publishedAt) };
    if (post.status === "published" && post.publishedAt && post.publishedAt.getTime() <= now) publicHref = lp(locale, `/blog/${post.slug}`);
  }
  const categories = await db.select().from(schema.blogCategory).orderBy(asc(schema.blogCategory.sortOrder), asc(schema.blogCategory.nameEn));
  return (
    <>
      <PageHeader
        title={id ? t.blog.editPost : t.blog.newPost}
        subtitle={values.titleEn ? pick(locale, values.titleEn, values.titleAm) : undefined}
        back={{ href: p("/media/posts"), label: t.blog.posts }}
      />
      <PostForm
        action={savePostAction}
        values={values}
        categories={categories.map((c) => ({ value: c.id, label: pick(locale, c.nameEn, c.nameAm) }))}
        labels={t.blog}
        editHref={p("/media/posts/")}
        publicHref={publicHref}
      />
    </>
  );
}
