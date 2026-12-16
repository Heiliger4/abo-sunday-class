import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/portal/fields";
import type { Dictionary } from "@/i18n";
import type { schema } from "@/db";

export function OnlineCourseFields({ t, c }: { t: Dictionary; c?: typeof schema.onlineCourse.$inferSelect }) {
  return (
    <>
      {c ? <input type="hidden" name="id" value={c.id} /> : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField label={`${t.common.title} (${t.common.english})`} name="titleEn" defaultValue={c?.titleEn} required />
        <TextField label={`${t.common.title} (${t.common.amharic})`} name="titleAm" defaultValue={c?.titleAm ?? ""} />
        <TextAreaField label={`${t.common.description} (${t.common.english})`} name="descriptionEn" defaultValue={c?.descriptionEn} rows={3} />
        <TextAreaField label={`${t.common.description} (${t.common.amharic})`} name="descriptionAm" defaultValue={c?.descriptionAm ?? ""} rows={3} />
        <TextField label={t.online.instructor} name="instructor" defaultValue={c?.instructor ?? ""} />
        <TextField label={t.online.slug} name="slug" defaultValue={c?.slug ?? ""} placeholder="auto" />
        <TextField label={t.online.cover} name="coverUrl" type="url" defaultValue={c?.coverUrl ?? ""} className="sm:col-span-2" />
        <SelectField
          label={t.online.visibility}
          name="visibility"
          defaultValue={c?.visibility ?? "public"}
          options={[
            { value: "public", label: t.online.public },
            { value: "members", label: t.online.members },
          ]}
        />
        <TextField label={t.academic.order} name="sortOrder" type="number" defaultValue={c?.sortOrder ?? 0} />
      </div>
      <CheckboxField label={t.common.published} name="published" defaultChecked={c?.published ?? false} />
    </>
  );
}
