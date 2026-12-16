import Link from "next/link";
import { asc } from "drizzle-orm";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/portal/fields";
import { ActionForm, ConfirmAction, FormDialog, SubmitButton } from "@/components/portal/forms";
import { PageHeader, Panel, Pill } from "@/components/portal/ui";
import { ProgramIcon, PROGRAM_ICONS } from "@/components/site/program-icon";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { lp, pick } from "@/i18n";
import { portalPage } from "@/lib/page";
import { getSiteSettings } from "@/lib/site";
import { deleteProgramAction, saveProgramAction, saveSettingsAction } from "@/server/admin";

export default async function SiteContentPage() {
  const { t, locale } = await portalPage(["admin"]);
  const [s, programs] = await Promise.all([
    getSiteSettings(),
    db.select().from(schema.program).orderBy(asc(schema.program.sortOrder)),
  ]);
  const iconOpts = Object.keys(PROGRAM_ICONS).map((k) => ({ value: k, label: k }));
  const programForm = (pr?: (typeof programs)[number]) => (
    <>
      {pr ? <input type="hidden" name="id" value={pr.id} /> : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField label={`${t.common.title} (${t.common.english})`} name="titleEn" defaultValue={pr?.titleEn} required />
        <TextField label={`${t.common.title} (${t.common.amharic})`} name="titleAm" defaultValue={pr?.titleAm ?? ""} />
        <TextAreaField label={`${t.common.description} (${t.common.english})`} name="descriptionEn" defaultValue={pr?.descriptionEn} rows={3} />
        <TextAreaField label={`${t.common.description} (${t.common.amharic})`} name="descriptionAm" defaultValue={pr?.descriptionAm ?? ""} rows={3} />
        <SelectField label={t.site.icon} name="icon" options={iconOpts} defaultValue={pr?.icon ?? "book"} />
        <TextField label={t.academic.order} name="sortOrder" type="number" defaultValue={pr?.sortOrder ?? programs.length + 1} />
      </div>
      <CheckboxField label={t.common.published} name="published" defaultChecked={pr?.published ?? true} />
    </>
  );
  return (
    <>
      <PageHeader
        title={t.site.title}
        subtitle={t.site.subtitle}
        actions={
          <Button asChild variant="outline">
            <Link href={lp(locale, "/")} target="_blank">
              <ExternalLink className="size-4" /> {t.portal.sidebar.viewSite}
            </Link>
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.3fr_1fr]">
        <ActionForm action={saveSettingsAction} className="space-y-6">
          <Panel title={t.site.institution}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField label={t.site.nameEn} name="nameEn" defaultValue={s.nameEn} required />
              <TextField label={t.site.nameAm} name="nameAm" defaultValue={s.nameAm} />
              <TextField label={t.site.taglineEn} name="taglineEn" defaultValue={s.taglineEn} />
              <TextField label={t.site.taglineAm} name="taglineAm" defaultValue={s.taglineAm} />
              <TextField label={t.site.heroVideo} name="heroVideo" defaultValue={s.heroVideo} className="sm:col-span-2" />
              <TextAreaField label={t.site.aboutEn} name="aboutEn" defaultValue={s.aboutEn} rows={4} />
              <TextAreaField label={t.site.aboutAm} name="aboutAm" defaultValue={s.aboutAm} rows={4} />
              <TextAreaField label={t.site.missionEn} name="missionEn" defaultValue={s.missionEn} rows={3} />
              <TextAreaField label={t.site.missionAm} name="missionAm" defaultValue={s.missionAm} rows={3} />
              <TextField label={t.site.foundedYear} name="foundedYear" defaultValue={s.foundedYear} inputMode="numeric" />
            </div>
          </Panel>
          <Panel title={t.site.contactSection}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField label={t.site.address} name="address" defaultValue={s.address} />
              <TextField label={t.site.addressAm} name="addressAm" defaultValue={s.addressAm} />
              <TextField label={t.site.phone} name="phone" defaultValue={s.phone} type="tel" />
              <TextField label={t.site.email} name="email" defaultValue={s.email} type="email" />
              <TextField label={t.site.facebook} name="facebook" defaultValue={s.facebook} type="url" />
              <TextField label={t.site.youtube} name="youtube" defaultValue={s.youtube} type="url" />
              <TextField label={t.site.telegram} name="telegram" defaultValue={s.telegram} type="url" />
              <TextField label={t.site.tiktok} name="tiktok" defaultValue={s.tiktok} type="url" />
              <TextField label={t.site.mapLat} name="mapLat" defaultValue={s.mapLat} inputMode="decimal" hint={t.site.mapHint} />
              <TextField label={t.site.mapLng} name="mapLng" defaultValue={s.mapLng} inputMode="decimal" />
            </div>
          </Panel>
          <Panel title={t.site.scheduleSection}>
            <TextAreaField label={t.site.schedule} name="schedule" defaultValue={s.schedule} rows={7} hint={t.site.scheduleHint} className="font-mono" />
          </Panel>
          <div className="sticky bottom-4 flex justify-end">
            <SubmitButton className="shadow-lg" pendingLabel={t.common.saving}>
              {t.common.save}
            </SubmitButton>
          </div>
        </ActionForm>

        <Panel
          title={t.site.programs}
          className="h-fit"
          actions={
            <FormDialog wide title={t.site.newProgram} action={saveProgramAction} submitLabel={t.common.create} trigger={<Button size="sm"><Plus className="size-4" />{t.common.add}</Button>}>
              {programForm()}
            </FormDialog>
          }
          bodyClassName="p-0"
        >
          <ul className="divide-y divide-border">
            {programs.map((pr) => (
              <li key={pr.id} className="flex items-center gap-3 px-5 py-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-gold">
                  <ProgramIcon name={pr.icon} className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{pick(locale, pr.titleEn, pr.titleAm)}</p>
                  {!pr.published ? <Pill>{t.common.draft}</Pill> : null}
                </div>
                <FormDialog wide title={pr.titleEn} action={saveProgramAction} submitLabel={t.common.save} trigger={<Button variant="ghost" size="icon" aria-label={t.common.edit}><Pencil className="size-4" /></Button>}>
                  {programForm(pr)}
                </FormDialog>
                <ConfirmAction action={deleteProgramAction} fields={{ id: pr.id }} title={t.common.confirmDelete} description={pr.titleEn} confirmLabel={t.common.delete} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="icon" aria-label={t.common.delete}><Trash2 className="size-4 text-destructive" /></Button>} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
