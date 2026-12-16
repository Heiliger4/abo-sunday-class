"use client";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Clock, ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CheckboxField, TextAreaField, TextField } from "@/components/portal/fields";
import { ActionForm, SubmitButton, type FormAction } from "@/components/portal/forms";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export type Step = {
  start: string;
  end?: string | null;
  titleEn: string;
  titleAm?: string | null;
  detailsEn?: string | null;
  detailsAm?: string | null;
  lead?: string | null;
  contentEn?: string | null;
  contentAm?: string | null;
  image?: string | null;
};

type Labels = {
  english: string;
  amharic: string;
  date: string;
  title: string;
  note: string;
  noteHint: string;
  stepsTitle: string;
  addStep: string;
  removeStep: string;
  moveUp: string;
  moveDown: string;
  start: string;
  end: string;
  stepTitle: string;
  details: string;
  leadLabel: string;
  contentField: string;
  addImage: string;
  removeImage: string;
  uploading: string;
  uploadFailed: string;
  publishedLabel: string;
  save: string;
};

const blank = (prev?: Step): Step => {
  // Start the new step where the last one ended (or an hour after it began).
  let start = "09:00";
  if (prev?.end) start = prev.end;
  else if (prev?.start) {
    const [h, m] = prev.start.split(":").map(Number);
    start = `${String(Math.min(23, h + 1)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
  return { start, end: "", titleEn: "", titleAm: "", detailsEn: "", detailsAm: "", lead: "", contentEn: "", contentAm: "", image: null };
};

export function ProgramForm({
  action,
  values,
  labels,
  editHref,
}: {
  action: FormAction;
  values: { id?: string; date?: string; titleEn?: string; titleAm?: string | null; noteEn?: string | null; noteAm?: string | null; steps?: Step[]; published?: boolean };
  labels: Labels;
  editHref: string;
}) {
  const router = useRouter();
  const [steps, setSteps] = useState<Step[]>(values.steps?.length ? values.steps : [blank()]);
  const update = (i: number, patch: Partial<Step>) => setSteps((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const move = (i: number, d: -1 | 1) =>
    setSteps((s) => {
      const j = i + d;
      if (j < 0 || j >= s.length) return s;
      const c = [...s];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });

  return (
    <ActionForm
      action={action}
      className="space-y-6"
      onSuccess={(s) => {
        const id = s.data?.id as string | undefined;
        if (!values.id && id) router.replace(`${editHref}${id}`);
        else router.refresh();
      }}
    >
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}
      <input type="hidden" name="steps" value={JSON.stringify(steps.filter((s) => s.titleEn.trim() || s.titleAm?.trim()).map((s) => ({ ...s, titleEn: s.titleEn.trim() || s.titleAm?.trim() || "" })))} />

      <div className="grid gap-4 rounded-xl border border-border bg-card p-5 shadow-sm sm:grid-cols-[12rem_1fr_1fr]">
        <TextField label={labels.date} name="date" type="date" required defaultValue={values.date} />
        <TextField label={`${labels.title} (${labels.english})`} name="titleEn" required maxLength={200} defaultValue={values.titleEn} />
        <TextField label={`${labels.title} (${labels.amharic})`} name="titleAm" maxLength={200} defaultValue={values.titleAm ?? ""} lang="am" />
        <TextAreaField label={`${labels.note} (${labels.english})`} name="noteEn" rows={2} defaultValue={values.noteEn ?? ""} hint={labels.noteHint} className="sm:col-span-3 lg:col-span-1" />
        <TextAreaField label={`${labels.note} (${labels.amharic})`} name="noteAm" rows={2} defaultValue={values.noteAm ?? ""} lang="am" className="sm:col-span-3 lg:col-span-2" />
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-2xl font-semibold">{labels.stepsTitle}</h2>
        </div>
        <ol className="relative space-y-3 border-l-2 border-gold/30 pl-6">
          {steps.map((s, i) => (
            <li key={i} className="relative rounded-xl border border-border bg-card p-4 shadow-sm">
              <span className="absolute top-5 -left-[2.05rem] grid size-6 place-items-center rounded-full bg-night text-[11px] font-semibold text-gold ring-4 ring-background">
                {i + 1}
              </span>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-[7rem_7rem_1fr_1fr_auto]">
                <label className="space-y-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Clock className="size-3" />{labels.start}</span>
                  <Input type="time" required value={s.start} onChange={(e) => update(i, { start: e.target.value })} />
                </label>
                <label className="space-y-1 text-xs text-muted-foreground">
                  <span>{labels.end}</span>
                  <Input type="time" value={s.end ?? ""} onChange={(e) => update(i, { end: e.target.value })} />
                </label>
                <label className="space-y-1 text-xs text-muted-foreground">
                  <span>{labels.stepTitle} (${labels.english})</span>
                  <Input value={s.titleEn} maxLength={200} onChange={(e) => update(i, { titleEn: e.target.value })} />
                </label>
                <label className="space-y-1 text-xs text-muted-foreground">
                  <span>{labels.stepTitle} (${labels.amharic})</span>
                  <Input lang="am" value={s.titleAm ?? ""} maxLength={200} onChange={(e) => update(i, { titleAm: e.target.value })} />
                </label>
                <div className="flex items-end gap-1">
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="grid size-9 place-items-center rounded-md border border-border hover:bg-muted disabled:opacity-30" aria-label={labels.moveUp}>
                    <ArrowUp className="size-4" />
                  </button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === steps.length - 1} className="grid size-9 place-items-center rounded-md border border-border hover:bg-muted disabled:opacity-30" aria-label={labels.moveDown}>
                    <ArrowDown className="size-4" />
                  </button>
                  <button type="button" onClick={() => setSteps((x) => x.filter((_, j) => j !== i))} className="grid size-9 place-items-center rounded-md border border-border text-destructive hover:bg-destructive/10" aria-label={labels.removeStep}>
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_14rem]">
                <Textarea rows={2} placeholder={`${labels.details} (${labels.english})`} value={s.detailsEn ?? ""} maxLength={5000} onChange={(e) => update(i, { detailsEn: e.target.value })} aria-label={`${labels.details} (${labels.english})`} />
                <Textarea rows={2} lang="am" placeholder={`${labels.details} (${labels.amharic})`} value={s.detailsAm ?? ""} maxLength={5000} onChange={(e) => update(i, { detailsAm: e.target.value })} aria-label={`${labels.details} (${labels.amharic})`} />
                <Input placeholder={labels.leadLabel} value={s.lead ?? ""} maxLength={120} onChange={(e) => update(i, { lead: e.target.value })} aria-label={labels.leadLabel} />
              </div>
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                <Textarea rows={4} placeholder={`${labels.contentField} (${labels.english})`} value={s.contentEn ?? ""} maxLength={20000} onChange={(e) => update(i, { contentEn: e.target.value })} aria-label={`${labels.contentField} (${labels.english})`} className="max-h-96" />
                <Textarea rows={4} lang="am" placeholder={`${labels.contentField} (${labels.amharic})`} value={s.contentAm ?? ""} maxLength={20000} onChange={(e) => update(i, { contentAm: e.target.value })} aria-label={`${labels.contentField} (${labels.amharic})`} className="max-h-96" />
              </div>
              <StepImage url={s.image} labels={labels} onChange={(image) => update(i, { image })} />
            </li>
          ))}
        </ol>
        <button
          type="button"
          onClick={() => setSteps((s) => [...s, blank(s.at(-1))])}
          className="mt-3 ml-6 inline-flex items-center gap-2 rounded-md border border-dashed border-gold/60 px-4 py-2 text-sm font-medium text-primary transition hover:bg-gold/10 dark:text-gold"
        >
          <Plus className="size-4" /> {labels.addStep}
        </button>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 shadow-sm">
        <CheckboxField label={labels.publishedLabel} name="published" defaultChecked={values.published} />
        <SubmitButton>{labels.save}</SubmitButton>
      </div>
    </ActionForm>
  );
}

/** The picture shown when a visitor opens the step. Uploaded at once; saved with the form. */
function StepImage({ url, labels, onChange }: { url?: string | null; labels: Labels; onChange: (url: string | null) => void }) {
  const [busy, setBusy] = useState(false);
  const upload = async (file: File) => {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/blog-images", { method: "POST", body: fd });
      if (!res.ok) throw new Error();
      onChange(((await res.json()) as { url: string }).url);
    } catch {
      toast.error(labels.uploadFailed);
    } finally {
      setBusy(false);
    }
  };
  if (url)
    return (
      <div className="relative mt-3 w-fit">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="" className="h-28 w-auto rounded-md border border-border object-cover" />
        <button type="button" onClick={() => onChange(null)} aria-label={labels.removeImage} title={labels.removeImage} className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full bg-destructive text-white shadow">
          <X className="size-4" />
        </button>
      </div>
    );
  return (
    <label className="mt-3 inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-3 text-sm text-muted-foreground transition focus-within:ring-2 focus-within:ring-gold hover:border-gold hover:text-foreground">
      {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
      {busy ? labels.uploading : labels.addImage}
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        disabled={busy}
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void upload(f);
        }}
      />
    </label>
  );
}
