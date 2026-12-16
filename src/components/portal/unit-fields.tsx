import { SelectField, TextAreaField, TextField } from "@/components/portal/fields";
import type { Dictionary } from "@/i18n";

type UnitRow = { id: string; name: string; nameAm: string | null; description?: string | null; descriptionAm?: string | null; sortOrder?: number; category?: string };

/** Fields for a hymn group, Abinet level, Abinet group or department. */
export function UnitFields({ t, kind, v, levelId, order = 1 }: { t: Dictionary; kind: "hymn" | "abinet" | "abinet_group" | "department"; v?: UnitRow; levelId?: string; order?: number }) {
  const L = t.pillars.units;
  return (
    <>
      <input type="hidden" name="kind" value={kind} />
      {v ? <input type="hidden" name="id" value={v.id} /> : null}
      {levelId ? <input type="hidden" name="abinetLevelId" value={levelId} /> : null}
      <TextField label={`${t.common.name} (${t.common.amharic})`} name="nameAm" lang="am" defaultValue={v?.nameAm ?? ""} />
      <TextField label={`${t.common.name} (${t.common.english})`} name="name" required defaultValue={v?.name} />
      {kind === "hymn" ? <SelectField label={L.category} name="category" defaultValue={v?.category ?? "children"} options={Object.entries(L.categories).map(([value, label]) => ({ value, label }))} /> : null}
      {kind !== "abinet_group" ? (
        <>
          <TextAreaField label={`${t.common.description} (${t.common.amharic})`} name="descriptionAm" lang="am" rows={2} defaultValue={v?.descriptionAm ?? ""} />
          <TextAreaField label={`${t.common.description} (${t.common.english})`} name="description" rows={2} defaultValue={v?.description ?? ""} />
          <TextField label={L.order} name="sortOrder" type="number" min={0} max={999} defaultValue={v?.sortOrder ?? order} />
        </>
      ) : null}
    </>
  );
}
