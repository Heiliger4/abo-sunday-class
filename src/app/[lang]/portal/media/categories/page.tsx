import { asc, count, eq } from "drizzle-orm";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { TextField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog } from "@/components/portal/forms";
import { EmptyState, PageHeader } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { pick, type Dictionary } from "@/i18n";
import { portalPage } from "@/lib/page";
import { deleteCategoryAction, saveCategoryAction } from "@/server/media";

function CategoryFields({ t, c }: { t: Dictionary; c?: typeof schema.blogCategory.$inferSelect }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {c ? <input type="hidden" name="id" value={c.id} /> : null}
      <TextField label={`${t.common.name} (${t.common.english})`} name="nameEn" defaultValue={c?.nameEn} required maxLength={80} />
      <TextField label={`${t.common.name} (${t.common.amharic})`} name="nameAm" defaultValue={c?.nameAm ?? ""} maxLength={80} />
      <TextField label={t.blog.slug} name="slug" defaultValue={c?.slug ?? ""} hint={t.blog.slugHint} />
      <TextField label={t.blog.sortOrder} name="sortOrder" type="number" min={0} max={1000} defaultValue={c?.sortOrder ?? 0} />
    </div>
  );
}

export default async function CategoriesAdmin() {
  const { t, locale } = await portalPage(["admin", "media"]);
  const rows = await db
    .select({ c: schema.blogCategory, posts: count(schema.blogPost.id) })
    .from(schema.blogCategory)
    .leftJoin(schema.blogPost, eq(schema.blogPost.categoryId, schema.blogCategory.id))
    .groupBy(schema.blogCategory.id)
    .orderBy(asc(schema.blogCategory.sortOrder), asc(schema.blogCategory.nameEn));
  return (
    <>
      <PageHeader
        title={t.blog.categoriesTitle}
        actions={
          <FormDialog title={t.blog.newCategory} action={saveCategoryAction} submitLabel={t.common.create} trigger={<Button><Plus className="size-4" />{t.blog.newCategory}</Button>}>
            <CategoryFields t={t} />
          </FormDialog>
        }
      />
      {rows.length === 0 ? <EmptyState title={t.blog.noCategory} icon={<Tags className="size-8" />} /> : null}
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map(({ c, posts }) => (
          <li key={c.id} className="card-sacred flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
            <div className="min-w-0">
              <p className="font-heading text-xl font-semibold">{pick(locale, c.nameEn, c.nameAm)}</p>
              <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">/{c.slug}</p>
              <p className="mt-2 text-sm text-muted-foreground">{t.blog.postCount.replace("{n}", String(posts))}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              <FormDialog title={t.common.edit} action={saveCategoryAction} submitLabel={t.common.save} trigger={<Button variant="ghost" size="icon" aria-label={t.common.edit}><Pencil className="size-4" /></Button>}>
                <CategoryFields t={t} c={c} />
              </FormDialog>
              <ConfirmAction
                action={deleteCategoryAction}
                fields={{ id: c.id }}
                title={t.common.confirmDelete}
                description={c.nameEn}
                confirmLabel={t.common.delete}
                cancelLabel={t.common.cancel}
                trigger={<Button variant="ghost" size="icon" aria-label={t.common.delete}><Trash2 className="size-4 text-destructive" /></Button>}
              />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
