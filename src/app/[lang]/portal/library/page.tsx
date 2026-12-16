import { and, desc, eq, or } from "drizzle-orm";
import { Archive, ExternalLink, FileText, Plus } from "lucide-react";
import { Field, SelectField, TextAreaField, TextField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog } from "@/components/portal/forms";
import { EmptyState, PageHeader, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { audienceOptions, forStaff, forStudent, untargeted } from "@/domain/audience";
import { formatDate, pick } from "@/i18n";
import { portalPage } from "@/lib/page";
import { isStaff } from "@/lib/permissions";
import { keyToPath } from "@/lib/storage";
import { archiveMaterialAction, shareMaterialAction } from "@/server/pillars";

/** Documents and links for an audience: students see theirs, staff see what is in their areas. */
export default async function LibraryPage() {
  const { t, locale, user } = await portalPage((u) => u.role === "student" || isStaff(u));
  const L = t.pillars.library;
  const m = schema.sharedMaterial;
  const staff = isStaff(user);
  const options = staff ? await audienceOptions(user) : [];
  const reach = user.grants.main ? undefined : or(untargeted(m), user.role === "student" ? await forStudent(m, user.id) : undefined, staff ? await forStaff(m, user) : undefined, eq(m.createdBy, user.id));
  const rows = await db.select().from(m).where(and(eq(m.status, "active"), reach)).orderBy(desc(m.createdAt)).limit(200);
  const names = new Map(options.map((o) => [o.value.split(":")[1], pick(locale, o.name, o.nameAm)]));
  return (
    <>
      <PageHeader
        title={L.title}
        subtitle={L.subtitle}
        actions={
          options.length ? (
            <FormDialog title={L.add} description={L.fileOrLink} action={shareMaterialAction} submitLabel={L.add} pendingLabel={t.common.saving} trigger={<Button><Plus className="size-4" /> {L.add}</Button>}>
              <TextField label={`${t.common.title} (${t.common.amharic})`} name="titleAm" />
              <TextField label={`${t.common.title} (${t.common.english})`} name="title" required />
              <SelectField label={L.audience} name="target" options={[...(user.grants.main ? [{ value: "students", label: L.allStudents }] : []), ...options.map((o) => ({ value: o.value, label: pick(locale, o.name, o.nameAm) }))]} />
              <Field label={t.teacher.file} name="file"><input id="file" type="file" name="file" className="block w-full text-sm file:mr-3 file:rounded-md file:border file:bg-card file:px-3 file:py-2" /></Field>
              <TextField label={t.teacher.url} name="url" type="url" placeholder="https://" />
              <TextAreaField label={`${t.common.description} (${t.common.amharic})`} name="descriptionAm" rows={2} />
              <TextAreaField label={`${t.common.description} (${t.common.english})`} name="description" rows={2} />
            </FormDialog>
          ) : null
        }
      />
      {rows.length === 0 ? <EmptyState title={L.none} icon={<FileText className="size-8" />} /> : null}
      <ul className="space-y-3">
        {rows.map((r) => {
          const target = r.levelId ?? r.sectionId ?? r.hymnGroupId ?? r.abinetLevelId ?? r.departmentId;
          return (
            <li key={r.id} className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
              <div className="min-w-0">
                <a href={r.filePath ? `/api/files/${keyToPath(r.filePath)}` : r.url!} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-medium underline decoration-gold/50 underline-offset-4">
                  {r.filePath ? <FileText className="size-4 text-gold" /> : <ExternalLink className="size-4 text-gold" />} {pick(locale, r.title, r.titleAm)}
                </a>
                {r.description || r.descriptionAm ? <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">{pick(locale, r.description ?? r.descriptionAm, r.descriptionAm)}</p> : null}
                <p className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">{formatDate(locale, r.createdAt)} {target ? (names.has(target) ? <Pill>{names.get(target)}</Pill> : null) : <Pill>{L.allStudents}</Pill>}</p>
              </div>
              {user.grants.main || r.createdBy === user.id ? (
                <ConfirmAction action={archiveMaterialAction} fields={{ id: r.id }} title={`${t.pillars.units.archive}: ${r.title}`} description={L.archiveBody} confirmLabel={t.pillars.units.archive} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="icon" aria-label={t.pillars.units.archive}><Archive className="size-4" /></Button>} />
              ) : null}
            </li>
          );
        })}
      </ul>
    </>
  );
}
