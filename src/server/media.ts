"use server";

import { updateTag } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { defineAction, UserError, zs } from "@/lib/actions";
import { audit } from "@/lib/audit";
import { BLOG_TAG, cleanHtml, readingMinutes, slugify, textOf } from "@/lib/blog";
import { PROGRAMS_TAG, sortSteps, stepSchema } from "@/lib/programs";
import { deleteUpload, saveImage, UploadError } from "@/lib/storage";

/** Blog, categories and daily programmes: the media manager's work, and the admin's. */
const MEDIA = { roles: ["admin" as const, "media" as const] };

const ownKey = (url: string | null | undefined) => (url?.startsWith("/api/media/") ? url.slice("/api/media/".length) : null);

async function uniqueSlug(base: string, table: "post" | "category", exceptId?: string) {
  const t = table === "post" ? schema.blogPost : schema.blogCategory;
  let slug = base;
  for (let n = 2; n < 50; n++) {
    const [hit] = await db
      .select({ id: t.id })
      .from(t)
      .where(exceptId ? and(eq(t.slug, slug), ne(t.id, exceptId)) : eq(t.slug, slug))
      .limit(1);
    if (!hit) return slug;
    slug = `${base}-${n}`;
  }
  return `${base}-${Date.now().toString(36)}`;
}

/* ─────────────────────────────── Categories ─────────────────────────────── */

export const saveCategoryAction = defineAction(
  {
    ...MEDIA,
    schema: z.object({
      id: zs.id.optional().or(z.literal("").transform(() => undefined)),
      nameEn: zs.text(80),
      nameAm: zs.optText(80),
      slug: zs.optText(80),
      sortOrder: zs.num(0, 1000).default(0),
    }),
  },
  async ({ id, slug, ...v }) => {
    const s = await uniqueSlug(slugify(slug || v.nameEn), "category", id);
    if (id) await db.update(schema.blogCategory).set({ ...v, slug: s }).where(eq(schema.blogCategory.id, id));
    else await db.insert(schema.blogCategory).values({ ...v, slug: s });
    updateTag(BLOG_TAG);
  },
);

export const deleteCategoryAction = defineAction({ ...MEDIA, schema: z.object({ id: zs.id }) }, async ({ id }) => {
  await db.delete(schema.blogCategory).where(eq(schema.blogCategory.id, id));
  updateTag(BLOG_TAG);
});

/* ─────────────────────────────── Posts ─────────────────────────────── */

export const savePostAction = defineAction(
  {
    ...MEDIA,
    refresh: false,
    schema: z.object({
      id: zs.id.optional().or(z.literal("").transform(() => undefined)),
      titleEn: zs.text(200),
      titleAm: zs.optText(200),
      slug: zs.optText(100),
      excerptEn: zs.optText(400),
      excerptAm: zs.optText(400),
      contentEn: z.string().max(400_000).default(""),
      contentAm: z.string().max(400_000).optional(),
      categoryId: z.string().optional().transform((v) => (v && /^[0-9a-f-]{36}$/i.test(v) ? v : null)),
      tags: z.string().max(600).optional(),
      featured: zs.bool,
      intent: z.enum(["draft", "publish"]).default("draft"),
      publishAt: zs.optDateTime,
      cover: zs.file,
      removeCover: zs.bool,
    }),
  },
  async (input, { user, t }) => {
    const before = input.id ? (await db.select().from(schema.blogPost).where(eq(schema.blogPost.id, input.id)))[0] : undefined;
    if (input.id && !before) throw new UserError(t.common.error);

    const contentEn = cleanHtml(input.contentEn);
    const contentAm = input.contentAm ? cleanHtml(input.contentAm) : "";
    if (!textOf(contentEn) && !textOf(contentAm) && input.intent === "publish") throw new UserError(t.blog.emptyContent);

    let coverUrl = before?.coverUrl ?? null;
    if (input.cover) {
      try {
        coverUrl = (await saveImage(input.cover)).url;
      } catch (e) {
        if (e instanceof UploadError) throw new UserError(t.blog.badImage);
        throw e;
      }
      await deleteUpload(ownKey(before?.coverUrl));
    } else if (input.removeCover) {
      await deleteUpload(ownKey(before?.coverUrl));
      coverUrl = null;
    }

    const tags = [
      ...new Set(
        (input.tags ?? "")
          .split(",")
          .map((x) => x.trim().toLowerCase().replace(/^#/, ""))
          .filter((x) => x.length > 0 && x.length <= 40),
      ),
    ].slice(0, 12);

    const publishing = input.intent === "publish";
    const values = {
      titleEn: input.titleEn,
      titleAm: input.titleAm,
      slug: await uniqueSlug(slugify(input.slug || input.titleEn), "post", input.id),
      excerptEn: input.excerptEn ?? (textOf(contentEn).slice(0, 220) || null),
      excerptAm: input.excerptAm ?? (contentAm ? textOf(contentAm).slice(0, 220) || null : null),
      contentEn,
      contentAm: contentAm || null,
      categoryId: input.categoryId,
      tags,
      featured: input.featured,
      coverUrl,
      readingMinutes: readingMinutes(contentEn || contentAm),
      status: publishing ? ("published" as const) : ("draft" as const),
      publishedAt: publishing ? (input.publishAt ?? before?.publishedAt ?? new Date()) : (before?.publishedAt ?? null),
    };

    let id = input.id;
    if (id) await db.update(schema.blogPost).set(values).where(eq(schema.blogPost.id, id));
    else [{ id }] = await db.insert(schema.blogPost).values({ ...values, authorId: user.id }).returning({ id: schema.blogPost.id });

    if (publishing !== (before?.status === "published")) {
      await audit({ actorId: user.id, action: publishing ? "blog.publish" : "blog.unpublish", entity: "blog_post", entityId: id, after: { title: values.titleEn } });
    }
    updateTag(BLOG_TAG);
    if (before) updateTag(`post:${before.slug}`);
    updateTag(`post:${values.slug}`);
    return { message: publishing ? t.blog.publishedMsg : t.blog.draftSaved, data: { id, slug: values.slug } };
  },
);

export const deletePostAction = defineAction({ ...MEDIA, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  const [p] = await db.select().from(schema.blogPost).where(eq(schema.blogPost.id, id));
  if (!p) return;
  await db.delete(schema.blogPost).where(eq(schema.blogPost.id, id));
  await deleteUpload(ownKey(p.coverUrl));
  await audit({ actorId: user.id, action: "blog.delete", entity: "blog_post", entityId: id, before: { title: p.titleEn } });
  updateTag(BLOG_TAG);
  updateTag(`post:${p.slug}`);
});

/* ─────────────────────────── Daily programmes ─────────────────────────── */

export const saveProgramAction = defineAction(
  {
    ...MEDIA,
    refresh: false,
    schema: z.object({
      id: zs.id.optional().or(z.literal("").transform(() => undefined)),
      date: zs.date,
      titleEn: zs.text(200),
      titleAm: zs.optText(200),
      noteEn: zs.optText(2000),
      noteAm: zs.optText(2000),
      steps: z
        .string()
        .max(100_000)
        .transform((s, ctx) => {
          try {
            return JSON.parse(s) as unknown;
          } catch {
            ctx.addIssue({ code: "custom", message: "Invalid steps" });
            return z.NEVER;
          }
        })
        .pipe(z.array(stepSchema).max(60)),
      published: zs.bool,
    }),
  },
  async ({ id, steps, ...v }, { user, t }) => {
    if (v.published && steps.length === 0) throw new UserError(t.programs.needSteps);
    for (const s of steps) if (s.end && s.end <= s.start) throw new UserError(`${s.titleEn}: ${t.programs.endAfterStart}`);
    const values = { ...v, steps: sortSteps(steps) };
    if (id) await db.update(schema.dayProgram).set(values).where(eq(schema.dayProgram.id, id));
    else [{ id }] = await db.insert(schema.dayProgram).values({ ...values, authorId: user.id }).returning({ id: schema.dayProgram.id });
    updateTag(PROGRAMS_TAG);
    return { data: { id } };
  },
);

export const duplicateProgramAction = defineAction(
  { ...MEDIA, schema: z.object({ id: zs.id, date: zs.date }) },
  async ({ id, date }, { user, t }) => {
    const [p] = await db.select().from(schema.dayProgram).where(eq(schema.dayProgram.id, id));
    if (!p) throw new UserError(t.common.error);
    await db.insert(schema.dayProgram).values({
      date,
      titleEn: p.titleEn,
      titleAm: p.titleAm,
      noteEn: p.noteEn,
      noteAm: p.noteAm,
      steps: p.steps,
      published: false,
      authorId: user.id,
    });
    updateTag(PROGRAMS_TAG);
  },
);

export const deleteProgramAction = defineAction({ ...MEDIA, schema: z.object({ id: zs.id }) }, async ({ id }) => {
  await db.delete(schema.dayProgram).where(eq(schema.dayProgram.id, id));
  updateTag(PROGRAMS_TAG);
});
