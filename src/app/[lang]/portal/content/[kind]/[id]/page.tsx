import { asc, eq, inArray, ne, and } from "drizzle-orm";
import { forbidden, notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Archive, Check, CircleAlert, Eye, EyeOff, Pencil, RotateCcw, Send } from "lucide-react";
import { CheckboxField, Field, SelectField, TextAreaField, TextField } from "@/components/portal/fields";
import { ActionForm, ConfirmAction, FormDialog, InlineAction, SubmitButton } from "@/components/portal/forms";
import { PhotoUpload } from "@/components/portal/photo-upload";
import { PageHeader, Panel, Pill } from "@/components/portal/ui";
import { PhotoGrid, ServantStory, Timeline } from "@/components/site/showcase";
import { ShowcaseImage } from "@/components/site/showcase-image";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { loadItem, missingFor, servantGroups, type Album, type HistoryItem, type Photo, type Servant, type ShowcaseKind } from "@/domain/showcase";
import { pick, type Dictionary, type Locale } from "@/i18n";
import { ActionError } from "@/lib/errors";
import { portalPage } from "@/lib/page";
import { canDraftContent } from "@/lib/permissions";
import { saveAlbumAction, saveEventAction, savePhotoAction, saveServantAction, setShowcaseStatusAction } from "@/server/showcase";

type Opt = { value: string; label: string };

/** Edit a servant, a history event or an album next to its exact preview, then publish. */
export default async function ContentEditor({ params }: PageProps<"/[lang]/portal/content/[kind]/[id]">) {
  const { t, locale, user, p } = await portalPage(canDraftContent);
  const { kind, id } = (await params) as { kind: ShowcaseKind; id: string };
  if (!["servant", "event", "album"].includes(kind) || (kind === "event" && !user.grants.content)) notFound();
  const L = t.pillars.showcase;
  const item = id === "new" ? null : await loadItem(user, kind, id).catch((e) => (e instanceof ActionError ? e.message : Promise.reject(e)));
  if (item === "not_found") notFound();
  if (typeof item === "string") forbidden();

  const deps = user.grants.department;
  const [departments, photos, events, servants, groups] = await Promise.all([
    db.select().from(schema.serviceDepartment).where(deps === "all" || user.grants.content ? undefined : inArray(schema.serviceDepartment.id, deps)).orderBy(asc(schema.serviceDepartment.sortOrder)),
    item && kind !== "servant" && kind !== "event" ? db.select().from(schema.galleryPhoto).where(eq(schema.galleryPhoto.albumId, item.id)).orderBy(asc(schema.galleryPhoto.sortOrder), asc(schema.galleryPhoto.createdAt)) : [],
    kind === "album" ? db.select({ id: schema.historyEvent.id, en: schema.historyEvent.titleEn, am: schema.historyEvent.titleAm }).from(schema.historyEvent).where(ne(schema.historyEvent.status, "archived")) : [],
    kind === "album" ? db.select({ id: schema.servantProfile.id, en: schema.servantProfile.name, am: schema.servantProfile.nameAm }).from(schema.servantProfile).where(and(ne(schema.servantProfile.status, "archived"))) : [],
    kind === "servant" ? servantGroups() : [],
  ]);
  const depOpts = departments.map((d) => ({ value: d.id, label: pick(locale, d.name, d.nameAm) }));
  const usable = photos.filter((x) => x.status !== "archived" && x.consent && (!x.showsMinor || x.guardianConsent));
  const check = item ? missingFor(kind, item, usable.length) : null;
  const title = !item ? { servant: L.newServant, event: L.newEvent, album: L.newAlbum, photo: "" }[kind] : "name" in item ? pick(locale, item.name, item.nameAm) : "titleAm" in item ? pick(locale, item.titleEn ?? item.titleAm, item.titleAm) : "";
  const opts = (xs: { id: string; en: string | null; am: string | null }[]) => xs.map((x) => ({ value: x.id, label: pick(locale, x.en ?? x.am, x.am) }));

  const setStatus = (status: "draft" | "published" | "archived", label: string, body: string, icon: ReactNode, destructive = false) => (
    <ConfirmAction action={setShowcaseStatusAction} fields={{ kind, id, status }} title={label} description={body} confirmLabel={label} cancelLabel={t.common.cancel} destructive={destructive} trigger={<Button variant={status === "published" ? "default" : "outline"}>{icon} {label}</Button>} />
  );

  return (
    <>
      <PageHeader
        title={title}
        subtitle={L.kinds[kind]}
        back={{ href: p("/content"), label: L.desk }}
        actions={
          item ? (
            <>
              <Pill tone={item.status === "published" ? "green" : item.status === "draft" ? "gold" : "muted"}>{L.status[item.status]}</Pill>
              {item.status === "published" ? setStatus("draft", L.unpublish, L.unpublishBody, <EyeOff className="size-4" />, true) : null}
              {item.status === "archived" ? setStatus("draft", L.restore, L.unpublishBody, <RotateCcw className="size-4" />) : setStatus("archived", L.archive, L.unpublishBody, <Archive className="size-4" />, true)}
            </>
          ) : null
        }
      />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <Panel title={t.common.edit}>
          {kind === "servant" ? <ServantForm L={L} t={t} v={item as Servant | null} departments={depOpts} groups={groups.map((g) => ({ value: g.id, label: pick(locale, g.name, g.nameAm) }))} free={user.grants.content} /> : null}
          {kind === "event" ? <EventForm L={L} t={t} v={item as HistoryItem | null} /> : null}
          {kind === "album" ? <AlbumForm L={L} t={t} v={item as Album | null} departments={depOpts} free={user.grants.content} /> : null}
        </Panel>

        {item && check ? (
          <div className="space-y-6">
            {item.status === "published" ? null : (
              <Panel title={L.checklist}>
                <ul className="space-y-2 text-sm">
                  {check.missing.map((m) => (
                    <li key={m} className="flex items-center gap-2"><CircleAlert className={check.blocking.includes(m) ? "size-4 text-destructive" : "size-4 text-gold"} /> {t.pillars.reports.missing}: {L.missing[m]}</li>
                  ))}
                  {check.blocking.length === 0 ? <li className="flex items-center gap-2 font-medium"><Check className="size-4 text-liturgical-green" /> {L.ready}</li> : null}
                </ul>
                <div className="mt-4">
                  {check.blocking.length || item.status !== "draft" ? null : user.grants.main ? setStatus("published", L.publish, L.publishBody, <Send className="size-4" />) : <p className="text-sm text-muted-foreground">{L.waiting}</p>}
                </div>
              </Panel>
            )}
            <Panel title={<span className="flex items-center gap-2"><Eye className="size-5 text-gold" /> {L.preview}</span>} hint={L.previewHint}>
              <Preview kind={kind} item={item} photos={usable} groups={groups} departments={departments} t={t} locale={locale} />
            </Panel>
          </div>
        ) : null}
      </div>

      {kind === "album" ? (
        item ? (
          <Panel className="mt-6" title={L.photosOf} hint={L.addPhotosHint} actions={<PhotoUpload albumId={item.id} label={L.addPhotos} />}>
            {photos.length === 0 ? <p className="text-sm text-muted-foreground">{L.noPhotos}</p> : null}
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {photos.map((x) => <PhotoItem key={x.id} x={x} t={t} locale={locale} main={user.grants.main} events={opts(events)} servants={opts(servants)} />)}
            </ul>
          </Panel>
        ) : (
          <p className="mt-6 text-sm text-muted-foreground">{L.saveFirst}</p>
        )
      ) : null}
    </>
  );
}

type Labels = Dictionary["pillars"]["showcase"];

function PhotoField({ L, has }: { L: Labels; has: boolean }) {
  return (
    <div className="space-y-2">
      <Field label={L.photo} name="photo" hint={L.photoHint}>
        <input id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm file:mr-3 file:rounded-md file:border file:bg-card file:px-3 file:py-2" />
      </Field>
      {has ? <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="removePhoto" className="size-4" /> {L.removePhoto}</label> : null}
    </div>
  );
}
function Common({ L, v }: { L: Labels; v: { sortOrder: number; featured: boolean } | null }) {
  return (
    <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
      <TextField label={L.sortOrder} name="sortOrder" type="number" min={0} defaultValue={v?.sortOrder ?? 0} />
      <CheckboxField label={L.featured} name="featured" defaultChecked={v?.featured} />
    </div>
  );
}
const Save = ({ t }: { t: Dictionary }) => <div className="flex justify-end"><SubmitButton pendingLabel={t.common.saving}>{t.common.save}</SubmitButton></div>;
const entries = (o: Record<string, string>): Opt[] => Object.entries(o).map(([value, label]) => ({ value, label }));

function ServantForm({ L, t, v, departments, groups, free }: { L: Labels; t: Dictionary; v: Servant | null; departments: Opt[]; groups: Opt[]; free: boolean }) {
  return (
    <ActionForm action={saveServantAction} className="space-y-4">
      <input type="hidden" name="id" value={v?.id ?? ""} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label={`${t.common.name} (${t.common.amharic})`} name="nameAm" lang="am" defaultValue={v?.nameAm ?? ""} />
        <TextField label={`${t.common.name} (${t.common.english})`} name="name" required defaultValue={v?.name} />
        <SelectField label={L.group} name="groupId" options={groups} placeholder={L.otherServants} defaultValue={v?.groupId ?? ""} className="sm:col-span-2" />
        <TextField label={L.roleAm} name="roleAm" lang="am" hint={L.titleHint} defaultValue={v?.roleAm ?? ""} />
        <TextField label={L.roleEn} name="role" required defaultValue={v?.role} />
        <SelectField label={L.department} name="departmentId" options={departments} placeholder={free ? L.wholeChurch : undefined} defaultValue={v?.departmentId ?? (free ? "" : undefined)} />
        <SelectField label={L.standingLabel} name="standing" options={entries(L.standing)} defaultValue={v?.standing ?? "current"} />
        <TextField label={L.startYear} name="startYear" type="number" min={1} max={2200} defaultValue={v?.startYear ?? ""} />
        <TextField label={L.endYear} name="endYear" type="number" min={1} max={2200} defaultValue={v?.endYear ?? ""} />
      </div>
      <TextAreaField label={L.bioAm} name="bioAm" lang="am" rows={6} defaultValue={v?.bioAm ?? ""} />
      <TextAreaField label={L.bioEn} name="bioEn" rows={6} defaultValue={v?.bioEn ?? ""} />
      <TextAreaField label={L.quoteAm} name="quoteAm" lang="am" rows={2} defaultValue={v?.quoteAm ?? ""} />
      <TextAreaField label={L.quoteEn} name="quoteEn" rows={2} defaultValue={v?.quoteEn ?? ""} />
      <PhotoField L={L} has={!!v?.photo} />
      <CheckboxField label={L.consent} name="consent" defaultChecked={v?.consent} />
      <TextField label={L.consentNote} name="consentNote" defaultValue={v?.consentNote ?? ""} />
      {/* The order is set with the arrows in the list; new people start at the end. */}
      <input type="hidden" name="sortOrder" value={v?.sortOrder ?? 9999} />
      <CheckboxField label={L.featured} name="featured" defaultChecked={v?.featured} />
      <Save t={t} />
    </ActionForm>
  );
}

function EventForm({ L, t, v }: { L: Labels; t: Dictionary; v: HistoryItem | null }) {
  return (
    <ActionForm action={saveEventAction} className="space-y-4">
      <input type="hidden" name="id" value={v?.id ?? ""} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label={`${t.common.title} (${t.common.amharic})`} name="titleAm" lang="am" defaultValue={v?.titleAm ?? ""} />
        <TextField label={`${t.common.title} (${t.common.english})`} name="titleEn" defaultValue={v?.titleEn ?? ""} />
        <TextField label={`${L.dateLabel} (${t.common.amharic})`} name="dateLabel" required hint={L.dateHint} defaultValue={v?.dateLabel} />
        <TextField label={`${L.dateLabel} (${t.common.english})`} name="dateLabelEn" defaultValue={v?.dateLabelEn ?? ""} />
        <TextField label={L.year} name="year" type="number" min={1} max={2200} required defaultValue={v?.year} />
        <SelectField label={L.category} name="category" options={entries(L.eventCategory)} defaultValue={v?.category ?? "milestone"} />
      </div>
      <TextAreaField label={`${t.common.description} (${t.common.amharic})`} name="descriptionAm" lang="am" rows={6} defaultValue={v?.descriptionAm ?? ""} />
      <TextAreaField label={`${t.common.description} (${t.common.english})`} name="descriptionEn" rows={6} defaultValue={v?.descriptionEn ?? ""} />
      <PhotoField L={L} has={!!v?.photo} />
      <Common L={L} v={v} />
      <Save t={t} />
    </ActionForm>
  );
}

function AlbumForm({ L, t, v, departments, free }: { L: Labels; t: Dictionary; v: Album | null; departments: Opt[]; free: boolean }) {
  return (
    <ActionForm action={saveAlbumAction} className="space-y-4">
      <input type="hidden" name="id" value={v?.id ?? ""} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label={`${t.common.title} (${t.common.amharic})`} name="titleAm" lang="am" defaultValue={v?.titleAm ?? ""} />
        <TextField label={`${t.common.title} (${t.common.english})`} name="titleEn" defaultValue={v?.titleEn ?? ""} />
        <SelectField label={L.category} name="category" options={entries(L.albumCategory)} defaultValue={v?.category ?? (free ? "service" : "department")} />
        <TextField label={L.eventDate} name="eventDate" type="date" defaultValue={v?.eventDate ?? ""} />
        <SelectField label={L.department} name="departmentId" options={departments} placeholder={free ? L.wholeChurch : undefined} defaultValue={v?.departmentId ?? (free ? "" : undefined)} />
      </div>
      <TextAreaField label={`${t.common.description} (${t.common.amharic})`} name="descriptionAm" lang="am" rows={3} defaultValue={v?.descriptionAm ?? ""} />
      <TextAreaField label={`${t.common.description} (${t.common.english})`} name="descriptionEn" rows={3} defaultValue={v?.descriptionEn ?? ""} />
      <Common L={L} v={v} />
      <Save t={t} />
    </ActionForm>
  );
}

function PhotoItem({ x, t, locale, main, events, servants }: { x: Photo; t: Dictionary; locale: Locale; main: boolean; events: Opt[]; servants: Opt[] }) {
  const L = t.pillars.showcase;
  const { missing, blocking } = missingFor("photo", x);
  const go = (status: string, label: string, variant: "default" | "ghost" = "ghost") => <InlineAction action={setShowcaseStatusAction} fields={{ kind: "photo", id: x.id, status }} variant={variant}>{label}</InlineAction>;
  return (
    <li className="overflow-hidden rounded-xl border border-border">
      <ShowcaseImage src={x.image} alt={x.altAm ?? x.captionAm ?? ""} className={x.status === "archived" ? "aspect-[4/3] w-full opacity-40" : "aspect-[4/3] w-full"} />
      <div className="space-y-2 p-3 text-sm">
        <p className="flex flex-wrap items-center gap-1.5">
          <Pill tone={x.status === "published" ? "green" : x.status === "draft" ? "gold" : "muted"}>{L.status[x.status]}</Pill>
          {x.featured ? <Pill>{L.cover}</Pill> : null}
          {x.showsMinor ? <Pill tone={x.guardianConsent ? "muted" : "red"}>{L.missing.guardianConsent}</Pill> : null}
        </p>
        <p className="truncate font-medium">{pick(locale, x.captionEn ?? x.captionAm, x.captionAm) || "-"}</p>
        {missing.length ? <p className="text-xs text-muted-foreground">{t.pillars.reports.missing}: {missing.map((m) => L.missing[m]).join(", ")}</p> : null}
        <div className="flex flex-wrap gap-1">
          <FormDialog wide title={L.kinds.photo} action={savePhotoAction} submitLabel={t.common.save} trigger={<Button variant="outline" size="sm"><Pencil className="size-3.5" /> {t.common.edit}</Button>}>
            <input type="hidden" name="id" value={x.id} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField label={L.captionAm} name="captionAm" lang="am" defaultValue={x.captionAm ?? ""} />
              <TextField label={L.captionEn} name="captionEn" defaultValue={x.captionEn ?? ""} />
              <TextField label={L.altAm} name="altAm" lang="am" defaultValue={x.altAm ?? ""} />
              <TextField label={L.altEn} name="altEn" defaultValue={x.altEn ?? ""} />
              <TextField label={L.eventDate} name="takenOn" type="date" defaultValue={x.takenOn ?? ""} />
              <TextField label={L.sortOrder} name="sortOrder" type="number" min={0} defaultValue={x.sortOrder} />
              <SelectField label={L.linkEvent} name="historyEventId" options={events} placeholder="-" defaultValue={x.historyEventId ?? ""} />
              <SelectField label={L.linkServant} name="servantId" options={servants} placeholder="-" defaultValue={x.servantId ?? ""} />
            </div>
            <CheckboxField label={L.photoConsent} name="consent" defaultChecked={x.consent} />
            <CheckboxField label={L.showsMinor} hint={L.minorHint} name="showsMinor" defaultChecked={x.showsMinor} />
            <CheckboxField label={L.guardianConsent} name="guardianConsent" defaultChecked={x.guardianConsent} />
            <CheckboxField label={L.cover} name="featured" defaultChecked={x.featured} />
          </FormDialog>
          {x.status === "published" ? go("draft", L.unpublish) : x.status === "archived" ? go("draft", L.restore) : (
            <>
              {main && !blocking.length ? go("published", L.publish, "default") : null}
              {go("archived", L.archive)}
            </>
          )}
        </div>
      </div>
    </li>
  );
}

/** The same components as on the website, fed with the draft. */
function Preview({ kind, item, photos, departments, groups, t, locale }: { groups: { id: string; name: string; nameAm: string | null }[]; kind: ShowcaseKind; item: Servant | HistoryItem | Album | Photo; photos: Photo[]; departments: { id: string; name: string; nameAm: string | null }[]; t: Dictionary; locale: Locale }) {
  if (kind === "servant") {
    const s = item as Servant;
    const d = departments.find((x) => x.id === s.departmentId);
    const g = groups.find((x) => x.id === s.groupId);
    return <ServantStory s={{ ...s, department: d?.name ?? null, departmentAm: d?.nameAm ?? null, group: g?.name ?? null, groupAm: g?.nameAm ?? null }} photos={[]} locale={locale} t={t} />;
  }
  if (kind === "event") return <Timeline events={[item as HistoryItem]} locale={locale} t={t} />;
  const a = item as Album;
  return (
    <>
      <h2 className="font-heading text-3xl font-semibold">{pick(locale, a.titleEn ?? a.titleAm, a.titleAm)}</h2>
      <p className="mt-1 mb-5 text-muted-foreground">{pick(locale, a.descriptionEn ?? a.descriptionAm, a.descriptionAm)}</p>
      {photos.length ? <PhotoGrid photos={photos} locale={locale} t={t} /> : <p className="text-sm text-muted-foreground">{t.pillars.showcase.noPhotos}</p>}
    </>
  );
}
