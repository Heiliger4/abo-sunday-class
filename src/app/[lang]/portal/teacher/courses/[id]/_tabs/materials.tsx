import { asc, eq } from "drizzle-orm";
import { Eye, EyeOff, FileText, Link2, Plus, Trash2, MonitorPlay } from "lucide-react";
import { CheckboxField, TextAreaField, TextField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog, InlineAction } from "@/components/portal/forms";
import { MaterialKindFields } from "@/components/portal/material-kind-fields";
import { EmptyState, Panel, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import type { CourseInfo } from "@/lib/access";
import { createMaterialAction, deleteMaterialAction, toggleMaterialAction } from "@/server/teacher";
import type { Ctx } from "./types";

export async function MaterialsTab({ ctx: { t }, course }: { ctx: Ctx; course: CourseInfo }) {
  const materials = await db
    .select()
    .from(schema.material)
    .where(eq(schema.material.courseId, course.id))
    .orderBy(asc(schema.material.topic), asc(schema.material.sortOrder), asc(schema.material.createdAt));
  const topics = [...new Set(materials.map((m) => m.topic))];
  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <FormDialog
          title={t.teacher.newMaterial}
          action={createMaterialAction}
          submitLabel={t.common.add}
          pendingLabel={t.common.saving}
          trigger={<Button><Plus className="size-4" />{t.teacher.newMaterial}</Button>}
        >
          <input type="hidden" name="courseId" value={course.id} />
          <TextField label={t.common.title} name="title" required />
          <TextField label={t.teacher.topic} name="topic" list="topics" placeholder="General" />
          <datalist id="topics">
            {topics.map((tp) => (
              <option key={tp} value={tp} />
            ))}
          </datalist>
          <MaterialKindFields
            labels={{
              kind: t.teacher.materialKind,
              file: t.teacher.kindFile,
              link: t.teacher.kindLink,
              video: t.teacher.kindVideo,
              url: t.teacher.url,
              fileLabel: t.teacher.file,
            }}
          />
          <TextAreaField label={t.common.description} name="description" rows={3} />
          <CheckboxField label={t.common.published} name="published" defaultChecked />
        </FormDialog>
      </div>
      {materials.length === 0 ? <EmptyState title={t.common.noResults} /> : null}
      {topics.map((topic) => (
        <Panel key={topic} title={topic} bodyClassName="p-0">
          <ul className="divide-y divide-border">
            {materials
              .filter((m) => m.topic === topic)
              .map((m) => {
                const Icon = m.kind === "file" ? FileText : m.kind === "video" ? MonitorPlay : Link2;
                const href = m.kind === "file" ? `/api/files/${m.filePath}` : (m.url ?? "#");
                return (
                  <li key={m.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary dark:text-gold">
                      <Icon className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">
                        {m.title}
                      </a>
                      <p className="truncate text-xs text-muted-foreground">{m.description ?? m.fileName ?? m.url}</p>
                    </div>
                    {!m.published ? <Pill>{t.common.draft}</Pill> : null}
                    <InlineAction action={toggleMaterialAction} fields={{ id: m.id }} variant="ghost" size="icon" title={m.published ? t.teacher.unpublish : t.teacher.publish}>
                      {m.published ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                    </InlineAction>
                    <ConfirmAction action={deleteMaterialAction} fields={{ id: m.id }} title={t.common.confirmDelete} description={m.title} confirmLabel={t.common.delete} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="icon" aria-label={t.common.delete}><Trash2 className="size-4 text-destructive" /></Button>} />
                  </li>
                );
              })}
          </ul>
        </Panel>
      ))}
    </div>
  );
}
