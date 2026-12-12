import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/portal/fields";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toAddisInput, type Dictionary } from "@/i18n";
import type { schema } from "@/db";

export function AssignmentFields({
  t,
  courseId,
  a,
  assessments,
}: {
  t: Dictionary;
  courseId: string;
  a?: typeof schema.assignment.$inferSelect;
  assessments: { id: string; name: string }[];
}) {
  return (
    <>
      <input type="hidden" name="courseId" value={courseId} />
      {a ? <input type="hidden" name="id" value={a.id} /> : null}
      <TextField label={t.common.title} name="title" defaultValue={a?.title} required />
      <TextAreaField label={t.teacher.instructions} name="instructions" defaultValue={a?.instructions} rows={5} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField label={t.teacher.due} name="dueAt" type="datetime-local" defaultValue={toAddisInput(a?.dueAt)} />
        <TextField label={t.teacher.maxScore} name="maxScore" type="number" min={1} step="0.5" defaultValue={a ? Number(a.maxScore) : 10} required />
      </div>
      <TextField label={t.teacher.resourceUrl} name="resourceUrl" type="url" defaultValue={a?.resourceUrl ?? ""} />
      <div className="space-y-1.5">
        <Label htmlFor="file">
          {t.teacher.attachment} {a?.attachmentName ? <span className="text-xs text-muted-foreground">({a.attachmentName})</span> : null}
        </Label>
        <Input id="file" name="file" type="file" />
      </div>
      <SelectField
        label={t.teacher.linkToGradebook}
        name="assessmentId"
        placeholder={t.common.none}
        defaultValue={a?.assessmentId ?? ""}
        options={assessments.map((x) => ({ value: x.id, label: x.name }))}
      />
      <CheckboxField label={t.common.published} name="published" defaultChecked={a?.published ?? true} />
    </>
  );
}
