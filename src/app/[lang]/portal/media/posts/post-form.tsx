"use client";
import { useRouter } from "next/navigation";
import { ExternalLink, Save, Send } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/portal/fields";
import { ActionForm, type FormAction } from "@/components/portal/forms";
import { RichEditor, type EditorLabels } from "@/components/portal/rich-editor";
import { cn } from "@/lib/utils";

export type PostFormLabels = {
  titleLabel: string;
  slug: string;
  slugHint: string;
  excerpt: string;
  excerptHint: string;
  content: string;
  english: string;
  amharic: string;
  category: string;
  noCategory: string;
  tagsLabel: string;
  tagsHint: string;
  featuredLabel: string;
  cover: string;
  coverHint: string;
  removeCover: string;
  publishAt: string;
  publishAtHint: string;
  saveDraft: string;
  publish: string;
  update: string;
  unpublish: string;
  view: string;
  editorPlaceholder: string;
  words: string;
  tb: EditorLabels;
};

export type PostValues = {
  id?: string;
  titleEn?: string;
  titleAm?: string | null;
  slug?: string;
  excerptEn?: string | null;
  excerptAm?: string | null;
  contentEn?: string;
  contentAm?: string | null;
  categoryId?: string | null;
  tags?: string[];
  featured?: boolean;
  coverUrl?: string | null;
  status?: "draft" | "published";
  /** "YYYY-MM-DDTHH:MM" in Addis Ababa time */
  publishAt?: string;
};

export function PostForm({
  action,
  values,
  categories,
  labels,
  editHref,
  publicHref,
}: {
  action: FormAction;
  values: PostValues;
  categories: { value: string; label: string }[];
  labels: PostFormLabels;
  /** "/en/portal/media/posts/", the new post's id is appended after the first save. */
  editHref: string;
  publicHref?: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"en" | "am">("en");
  const [preview, setPreview] = useState<string | null>(values.coverUrl ?? null);
  const isPublished = values.status === "published";

  return (
    <ActionForm
      action={action}
      className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_20rem]"
      onSuccess={(s) => {
        const id = s.data?.id as string | undefined;
        if (!values.id && id) router.replace(`${editHref}${id}`);
        else router.refresh();
      }}
    >
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}

      <div className="min-w-0 space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField label={`${labels.titleLabel} (${labels.english})`} name="titleEn" defaultValue={values.titleEn} required maxLength={200} className="sm:col-span-2" />
          <TextField label={`${labels.titleLabel} (${labels.amharic})`} name="titleAm" defaultValue={values.titleAm ?? ""} maxLength={200} lang="am" className="sm:col-span-2" />
        </div>

        <div>
          <div className="mb-2 flex items-end justify-between gap-3">
            <p className="text-sm font-medium">{labels.content}</p>
            <div className="inline-flex rounded-md border border-border p-0.5 text-sm" role="tablist">
              {(["en", "am"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={tab === k}
                  onClick={() => setTab(k)}
                  className={cn("rounded px-3 py-1 transition", tab === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
                >
                  {k === "en" ? labels.english : labels.amharic}
                </button>
              ))}
            </div>
          </div>
          {/* Both editors stay mounted so both languages are submitted. */}
          <div className={cn(tab !== "en" && "hidden")}>
            <RichEditor name="contentEn" initialHtml={values.contentEn} placeholder={labels.editorPlaceholder} labels={labels.tb} wordsLabel={labels.words} />
          </div>
          <div className={cn(tab !== "am" && "hidden")}>
            <RichEditor name="contentAm" initialHtml={values.contentAm} placeholder={labels.editorPlaceholder} labels={labels.tb} wordsLabel={labels.words} lang="am" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextAreaField label={`${labels.excerpt} (${labels.english})`} name="excerptEn" defaultValue={values.excerptEn ?? ""} rows={3} maxLength={400} hint={labels.excerptHint} />
          <TextAreaField label={`${labels.excerpt} (${labels.amharic})`} name="excerptAm" defaultValue={values.excerptAm ?? ""} rows={3} maxLength={400} lang="am" />
        </div>
      </div>

      <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
        <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-sm">
          {/* Enter submits with the first button in the markup, so put the safe choice first: */}
          <div className="flex flex-col gap-2">
            <IntentButton intent={isPublished ? "publish" : "draft"} primary={isPublished} className={isPublished ? "order-1" : "order-2"}>
              {isPublished ? <Send className="size-4" /> : <Save className="size-4" />}
              {isPublished ? labels.update : labels.saveDraft}
            </IntentButton>
            <IntentButton intent={isPublished ? "draft" : "publish"} primary={!isPublished} className={isPublished ? "order-2" : "order-1"}>
              {isPublished ? <Save className="size-4" /> : <Send className="size-4" />}
              {isPublished ? labels.unpublish : labels.publish}
            </IntentButton>
          </div>
          {publicHref ? (
            <a href={publicHref} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 text-sm text-primary hover:underline dark:text-gold">
              <ExternalLink className="size-3.5" /> {labels.view}
            </a>
          ) : null}
          <TextField label={labels.publishAt} name="publishAt" type="datetime-local" defaultValue={values.publishAt ?? ""} hint={labels.publishAtHint} />
        </div>

        <div className="space-y-4 rounded-xl border border-border bg-card p-4 shadow-sm">
          <SelectField label={labels.category} name="categoryId" options={categories} placeholder={labels.noCategory} defaultValue={values.categoryId ?? ""} />
          <TextField label={labels.tagsLabel} name="tags" defaultValue={(values.tags ?? []).join(", ")} hint={labels.tagsHint} />
          <TextField label={labels.slug} name="slug" defaultValue={values.slug ?? ""} hint={labels.slugHint} className="font-mono" />
          <CheckboxField label={labels.featuredLabel} name="featured" defaultChecked={values.featured} />
        </div>

        <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-sm">
          <p className="text-sm font-medium">{labels.cover}</p>
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- local preview / object URL
            <img src={preview} alt="" className="aspect-[16/9] w-full rounded-md object-cover ring-1 ring-border" />
          ) : null}
          <input
            type="file"
            name="cover"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-primary-foreground"
            onChange={(e) => {
              const f = e.target.files?.[0];
              setPreview(f ? URL.createObjectURL(f) : (values.coverUrl ?? null));
            }}
          />
          <p className="text-xs text-muted-foreground">{labels.coverHint}</p>
          {values.coverUrl ? <CheckboxField label={labels.removeCover} name="removeCover" /> : null}
        </div>
      </aside>
    </ActionForm>
  );
}

function IntentButton({ intent, primary, className, children }: { intent: "draft" | "publish"; primary?: boolean; className?: string; children: ReactNode }) {
  const { pending, data } = useFormStatus();
  const mine = pending && data?.get("intent") === intent;
  return (
    <button
      type="submit"
      name="intent"
      value={intent}
      disabled={pending}
      className={cn(
        "inline-flex w-full items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition disabled:opacity-60",
        primary ? "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90" : "border border-border hover:bg-muted",
        className,
      )}
    >
      {mine ? <Loader2 className="size-4 animate-spin" /> : null}
      {children}
    </button>
  );
}
