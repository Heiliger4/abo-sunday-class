import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ExternalLink, GripVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { OnlineCourseFields } from "../fields";
import { TextAreaField, TextField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog } from "@/components/portal/forms";
import { EmptyState, PageHeader, Panel, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { lp, pick } from "@/i18n";
import { portalPage } from "@/lib/page";
import { parseYouTubeId, ytThumb } from "@/lib/youtube";
import { deleteLessonAction, deleteOnlineCourseAction, saveLessonAction, saveOnlineCourseAction } from "@/server/admin";

export default async function OnlineCourseEditor({ params }: PageProps<"/[lang]/portal/admin/online-courses/[id]">) {
  const { t, locale, p } = await portalPage(["admin"]);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [c] = await db.select().from(schema.onlineCourse).where(eq(schema.onlineCourse.id, id));
  if (!c) notFound();
  const lessons = await db.select().from(schema.onlineLesson).where(eq(schema.onlineLesson.courseId, id)).orderBy(asc(schema.onlineLesson.sortOrder));
  const lessonForm = (l?: (typeof lessons)[number]) => (
    <>
      <input type="hidden" name="courseId" value={c.id} />
      {l ? <input type="hidden" name="id" value={l.id} /> : null}
      <TextField label={t.online.videoUrl} name="videoUrl" defaultValue={l?.videoUrl} required placeholder="https://www.youtube.com/watch?v=…" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField label={`${t.common.title} (${t.common.english})`} name="titleEn" defaultValue={l?.titleEn} required />
        <TextField label={`${t.common.title} (${t.common.amharic})`} name="titleAm" defaultValue={l?.titleAm ?? ""} />
        <TextAreaField label={`${t.online.summary} (${t.common.english})`} name="summaryEn" defaultValue={l?.summaryEn ?? ""} rows={3} />
        <TextAreaField label={`${t.online.summary} (${t.common.amharic})`} name="summaryAm" defaultValue={l?.summaryAm ?? ""} rows={3} />
        <TextField label={t.online.duration} name="durationLabel" defaultValue={l?.durationLabel ?? ""} />
        <TextField label={t.academic.order} name="sortOrder" type="number" defaultValue={l?.sortOrder ?? lessons.length + 1} />
      </div>
    </>
  );
  return (
    <>
      <PageHeader
        back={{ href: p("/admin/online-courses"), label: t.online.title }}
        title={pick(locale, c.titleEn, c.titleAm)}
        subtitle={`${lessons.length} ${t.home.lessons}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href={lp(locale, `/courses/${c.slug}`)} target="_blank">
                <ExternalLink className="size-4" /> {t.common.view}
              </Link>
            </Button>
            <FormDialog wide title={t.common.edit} action={saveOnlineCourseAction} submitLabel={t.common.save} trigger={<Button variant="outline"><Pencil className="size-4" />{t.common.edit}</Button>}>
              <OnlineCourseFields t={t} c={c} />
            </FormDialog>
            <ConfirmAction action={deleteOnlineCourseAction} fields={{ id: c.id }} title={t.common.confirmDelete} description={c.titleEn} confirmLabel={t.common.delete} cancelLabel={t.common.cancel} trigger={<Button variant="outline" className="text-destructive"><Trash2 className="size-4" /></Button>} />
          </>
        }
      />
      <div className="mb-4 flex gap-2">
        {c.published ? <Pill tone="green">{t.common.published}</Pill> : <Pill>{t.common.draft}</Pill>}
        <Pill tone={c.visibility === "members" ? "gold" : "muted"}>{c.visibility === "members" ? t.online.members : t.online.public}</Pill>
      </div>
      <Panel
        title={t.online.lessons}
        actions={
          <FormDialog wide title={t.online.newLesson} action={saveLessonAction} submitLabel={t.common.add} trigger={<Button><Plus className="size-4" />{t.online.newLesson}</Button>}>
            {lessonForm()}
          </FormDialog>
        }
        bodyClassName="p-0"
      >
        {lessons.length === 0 ? (
          <div className="p-5">
            <EmptyState title={t.common.noResults} />
          </div>
        ) : (
          <ol className="divide-y divide-border">
            {lessons.map((l, i) => {
              const vid = parseYouTubeId(l.videoUrl);
              return (
                <li key={l.id} className="flex items-center gap-4 px-5 py-3">
                  <GripVertical className="size-4 text-muted-foreground" />
                  <span className="w-6 text-sm text-muted-foreground tabular-nums">{i + 1}</span>
                  {vid ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={ytThumb(vid)} alt="" loading="lazy" className="aspect-video w-28 rounded-lg object-cover" />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{pick(locale, l.titleEn, l.titleAm)}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {l.durationLabel ? `${l.durationLabel} · ` : ""}
                      {l.videoUrl}
                    </p>
                  </div>
                  <FormDialog wide title={l.titleEn} action={saveLessonAction} submitLabel={t.common.save} trigger={<Button variant="ghost" size="icon" aria-label={t.common.edit}><Pencil className="size-4" /></Button>}>
                    {lessonForm(l)}
                  </FormDialog>
                  <ConfirmAction action={deleteLessonAction} fields={{ id: l.id }} title={t.common.confirmDelete} description={l.titleEn} confirmLabel={t.common.delete} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="icon" aria-label={t.common.delete}><Trash2 className="size-4 text-destructive" /></Button>} />
                </li>
              );
            })}
          </ol>
        )}
      </Panel>
    </>
  );
}
