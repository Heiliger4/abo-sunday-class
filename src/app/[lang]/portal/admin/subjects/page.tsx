import { asc } from "drizzle-orm";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { TextAreaField, TextField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog } from "@/components/portal/forms";
import { EmptyState, PageHeader } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { portalPage } from "@/lib/page";
import { isFullCourseAdmin } from "@/lib/permissions";
import { deleteSubjectAction, saveSubjectAction } from "@/server/admin";

export default async function SubjectsPage() {
  const { t } = await portalPage(isFullCourseAdmin);
  const subjects = await db.select().from(schema.subject).orderBy(asc(schema.subject.code));
  const form = (s?: (typeof subjects)[number]) => (
    <>
      {s ? <input type="hidden" name="id" value={s.id} /> : null}
      <div className="grid grid-cols-3 gap-3">
        <TextField label={t.academic.code} name="code" defaultValue={s?.code} required maxLength={12} />
        <TextField label={`${t.common.name} (${t.common.english})`} name="name" defaultValue={s?.name} required className="col-span-2" />
      </div>
      <TextField label={`${t.common.name} (${t.common.amharic})`} name="nameAm" defaultValue={s?.nameAm ?? ""} />
      <TextAreaField label={t.common.description} name="description" defaultValue={s?.description ?? ""} rows={3} />
    </>
  );
  return (
    <>
      <PageHeader
        title={t.academic.subjects}
        actions={
          <FormDialog title={t.academic.newSubject} action={saveSubjectAction} submitLabel={t.common.create} trigger={<Button><Plus className="size-4" />{t.academic.newSubject}</Button>}>
            {form()}
          </FormDialog>
        }
      />
      {subjects.length === 0 ? <EmptyState title={t.common.noResults} /> : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {subjects.map((s, i) => (
          <div
            key={s.id}
            className="card-sacred rounded-2xl border border-border bg-card p-5 shadow-sm animate-in fade-in slide-in-from-bottom-2 fill-mode-both"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className="flex items-start justify-between">
              <span className="rounded-lg bg-primary px-2.5 py-1 font-mono text-xs font-semibold text-primary-foreground">{s.code}</span>
              <div className="flex">
                <FormDialog title={s.name} action={saveSubjectAction} submitLabel={t.common.save} trigger={<Button variant="ghost" size="icon" aria-label={t.common.edit}><Pencil className="size-4" /></Button>}>
                  {form(s)}
                </FormDialog>
                <ConfirmAction action={deleteSubjectAction} fields={{ id: s.id }} title={t.common.confirmDelete} description={s.name} confirmLabel={t.common.delete} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="icon" aria-label={t.common.delete}><Trash2 className="size-4 text-destructive" /></Button>} />
              </div>
            </div>
            <h3 className="mt-3 font-heading text-xl font-semibold">{s.name}</h3>
            {s.nameAm ? <p className="text-sm text-muted-foreground">{s.nameAm}</p> : null}
            {s.description ? <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{s.description}</p> : null}
          </div>
        ))}
      </div>
    </>
  );
}
