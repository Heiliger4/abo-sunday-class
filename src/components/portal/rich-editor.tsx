"use client";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import { TableKit } from "@tiptap/extension-table";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code,
  Eraser,
  Heading2,
  Heading3,
  Heading4,
  Highlighter,
  ImageIcon,
  ImagePlus,
  Italic,
  Link2,
  Link2Off,
  List,
  ListOrdered,
  Loader2,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  SquareCode,
  Strikethrough,
  Table as TableIcon,
  Underline as UnderlineIcon,
  Undo2,
  SquarePlay as YoutubeIcon,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export type EditorLabels = {
  bold: string;
  italic: string;
  underline: string;
  strike: string;
  code: string;
  h2: string;
  h3: string;
  h4: string;
  paragraph: string;
  bullet: string;
  ordered: string;
  quote: string;
  codeBlock: string;
  hr: string;
  link: string;
  unlink: string;
  image: string;
  imageUrl: string;
  youtube: string;
  table: string;
  addRow: string;
  addCol: string;
  delRow: string;
  delCol: string;
  delTable: string;
  left: string;
  center: string;
  right: string;
  justify: string;
  highlight: string;
  clear: string;
  undo: string;
  redo: string;
  linkPrompt: string;
  imagePrompt: string;
  altPrompt: string;
  youtubePrompt: string;
  uploading: string;
  uploadFailed: string;
};

async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch("/api/blog-images", { method: "POST", body });
  const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !json.url) throw new Error(json.error ?? "failed");
  return json.url;
}

function ToolButton({
  icon: Icon,
  label,
  active,
  onClick,
  disabled,
  ready,
}: {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  onClick: () => void;
  disabled?: boolean;
  ready: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled || !ready}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:opacity-40",
        active && "bg-primary/10 text-primary dark:bg-gold/15 dark:text-gold",
      )}
    >
      <Icon className="size-4" />
    </button>
  );
}

function ToolSep() {
  return <span className="mx-1 h-5 w-px shrink-0 bg-border" aria-hidden />;
}

/**
 * A full-featured editor for blog posts. The HTML is mirrored into a hidden
 * input, so it posts with the surrounding Server-Action form; the server
 * sanitizes it before saving.
 */
export function RichEditor({
  name,
  initialHtml,
  placeholder,
  labels,
  wordsLabel,
  lang,
}: {
  name: string;
  initialHtml?: string | null;
  placeholder: string;
  labels: EditorLabels;
  wordsLabel: string;
  lang?: string;
}) {
  const [html, setHtml] = useState(initialHtml ?? "");
  const [uploading, setUploading] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  const insertFiles = async (ed: Editor, files: File[], pos?: number) => {
    const images = files.filter((f) => f.type.startsWith("image/"));
    for (const file of images) {
      setUploading((n) => n + 1);
      try {
        const src = await uploadImage(file);
        const chain = ed.chain().focus();
        (pos !== undefined ? chain.insertContentAt(pos, { type: "image", attrs: { src, alt: "" } }) : chain.setImage({ src, alt: "" })).run();
      } catch {
        toast.error(labels.uploadFailed);
      } finally {
        setUploading((n) => n - 1);
      }
    }
    return images.length > 0;
  };

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: "noopener noreferrer nofollow" } },
      }),
      Image.configure({ HTMLAttributes: { loading: "lazy" } }),
      Youtube.configure({ nocookie: true, modestBranding: true, HTMLAttributes: { class: "" } }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Highlight,
      TableKit.configure({ table: { resizable: false } }),
      Placeholder.configure({ placeholder }),
      CharacterCount,
    ],
    content: initialHtml || "",
    editorProps: {
      attributes: { class: "prose-sacred min-h-[420px] px-5 py-4 outline-none", ...(lang ? { lang } : {}) },
      handlePaste: (_view, event) => {
        const files = [...(event.clipboardData?.files ?? [])];
        if (!files.some((f) => f.type.startsWith("image/")) || !editor) return false;
        void insertFiles(editor, files);
        return true;
      },
      handleDrop: (view, event) => {
        const files = [...(event.dataTransfer?.files ?? [])];
        if (!files.some((f) => f.type.startsWith("image/")) || !editor) return false;
        const pos = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
        void insertFiles(editor, files, pos);
        return true;
      },
    },
    onUpdate: ({ editor: ed }) => setHtml(ed.isEmpty ? "" : ed.getHTML()),
  });

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            underline: e.isActive("underline"),
            strike: e.isActive("strike"),
            code: e.isActive("code"),
            h2: e.isActive("heading", { level: 2 }),
            h3: e.isActive("heading", { level: 3 }),
            h4: e.isActive("heading", { level: 4 }),
            paragraph: e.isActive("paragraph"),
            bullet: e.isActive("bulletList"),
            ordered: e.isActive("orderedList"),
            quote: e.isActive("blockquote"),
            codeBlock: e.isActive("codeBlock"),
            link: e.isActive("link"),
            highlight: e.isActive("highlight"),
            table: e.isActive("table"),
            left: e.isActive({ textAlign: "left" }),
            center: e.isActive({ textAlign: "center" }),
            right: e.isActive({ textAlign: "right" }),
            justify: e.isActive({ textAlign: "justify" }),
            canUndo: e.can().undo(),
            canRedo: e.can().redo(),
            words: e.storage.characterCount.words() as number,
          }
        : null,
  });

  const run = (fn: (e: Editor) => void) => () => editor && fn(editor);
  const s = state;

  const setLink = run((e) => {
    const prev = e.getAttributes("link").href as string | undefined;
    const url = window.prompt(labels.linkPrompt, prev ?? "https://");
    if (url === null) return;
    if (!url.trim()) e.chain().focus().extendMarkRange("link").unsetLink().run();
    else if (/^(https?:\/\/|mailto:|tel:)/i.test(url.trim())) e.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  });
  const imageFromUrl = run((e) => {
    const src = window.prompt(labels.imagePrompt, "https://");
    if (!src || !/^https:\/\//i.test(src)) return;
    const alt = window.prompt(labels.altPrompt, "") ?? "";
    e.chain().focus().setImage({ src, alt }).run();
  });
  const youtube = run((e) => {
    const src = window.prompt(labels.youtubePrompt, "https://www.youtube.com/watch?v=");
    if (src) e.chain().focus().setYoutubeVideo({ src }).run();
  });

  return (
    <div className="overflow-hidden rounded-lg border border-input bg-background shadow-xs focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/30">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-border bg-card/95 p-1.5 backdrop-blur" role="toolbar">
        <ToolButton ready={Boolean(editor)} icon={Undo2} label={labels.undo} onClick={run((e) => e.chain().focus().undo().run())} disabled={!s?.canUndo} />
        <ToolButton ready={Boolean(editor)} icon={Redo2} label={labels.redo} onClick={run((e) => e.chain().focus().redo().run())} disabled={!s?.canRedo} />
        <ToolSep />
        <ToolButton ready={Boolean(editor)} icon={Pilcrow} label={labels.paragraph} active={s?.paragraph} onClick={run((e) => e.chain().focus().setParagraph().run())} />
        <ToolButton ready={Boolean(editor)} icon={Heading2} label={labels.h2} active={s?.h2} onClick={run((e) => e.chain().focus().toggleHeading({ level: 2 }).run())} />
        <ToolButton ready={Boolean(editor)} icon={Heading3} label={labels.h3} active={s?.h3} onClick={run((e) => e.chain().focus().toggleHeading({ level: 3 }).run())} />
        <ToolButton ready={Boolean(editor)} icon={Heading4} label={labels.h4} active={s?.h4} onClick={run((e) => e.chain().focus().toggleHeading({ level: 4 }).run())} />
        <ToolSep />
        <ToolButton ready={Boolean(editor)} icon={Bold} label={labels.bold} active={s?.bold} onClick={run((e) => e.chain().focus().toggleBold().run())} />
        <ToolButton ready={Boolean(editor)} icon={Italic} label={labels.italic} active={s?.italic} onClick={run((e) => e.chain().focus().toggleItalic().run())} />
        <ToolButton ready={Boolean(editor)} icon={UnderlineIcon} label={labels.underline} active={s?.underline} onClick={run((e) => e.chain().focus().toggleUnderline().run())} />
        <ToolButton ready={Boolean(editor)} icon={Strikethrough} label={labels.strike} active={s?.strike} onClick={run((e) => e.chain().focus().toggleStrike().run())} />
        <ToolButton ready={Boolean(editor)} icon={Highlighter} label={labels.highlight} active={s?.highlight} onClick={run((e) => e.chain().focus().toggleHighlight().run())} />
        <ToolButton ready={Boolean(editor)} icon={Code} label={labels.code} active={s?.code} onClick={run((e) => e.chain().focus().toggleCode().run())} />
        <ToolSep />
        <ToolButton ready={Boolean(editor)} icon={List} label={labels.bullet} active={s?.bullet} onClick={run((e) => e.chain().focus().toggleBulletList().run())} />
        <ToolButton ready={Boolean(editor)} icon={ListOrdered} label={labels.ordered} active={s?.ordered} onClick={run((e) => e.chain().focus().toggleOrderedList().run())} />
        <ToolButton ready={Boolean(editor)} icon={Quote} label={labels.quote} active={s?.quote} onClick={run((e) => e.chain().focus().toggleBlockquote().run())} />
        <ToolButton ready={Boolean(editor)} icon={SquareCode} label={labels.codeBlock} active={s?.codeBlock} onClick={run((e) => e.chain().focus().toggleCodeBlock().run())} />
        <ToolButton ready={Boolean(editor)} icon={Minus} label={labels.hr} onClick={run((e) => e.chain().focus().setHorizontalRule().run())} />
        <ToolSep />
        <ToolButton ready={Boolean(editor)} icon={AlignLeft} label={labels.left} active={s?.left} onClick={run((e) => e.chain().focus().setTextAlign("left").run())} />
        <ToolButton ready={Boolean(editor)} icon={AlignCenter} label={labels.center} active={s?.center} onClick={run((e) => e.chain().focus().setTextAlign("center").run())} />
        <ToolButton ready={Boolean(editor)} icon={AlignRight} label={labels.right} active={s?.right} onClick={run((e) => e.chain().focus().setTextAlign("right").run())} />
        <ToolButton ready={Boolean(editor)} icon={AlignJustify} label={labels.justify} active={s?.justify} onClick={run((e) => e.chain().focus().setTextAlign("justify").run())} />
        <ToolSep />
        <ToolButton ready={Boolean(editor)} icon={Link2} label={labels.link} active={s?.link} onClick={setLink} />
        <ToolButton ready={Boolean(editor)} icon={Link2Off} label={labels.unlink} disabled={!s?.link} onClick={run((e) => e.chain().focus().unsetLink().run())} />
        <ToolButton ready={Boolean(editor)} icon={ImagePlus} label={labels.image} onClick={() => fileRef.current?.click()} />
        <ToolButton ready={Boolean(editor)} icon={ImageIcon} label={labels.imageUrl} onClick={imageFromUrl} />
        <ToolButton ready={Boolean(editor)} icon={YoutubeIcon} label={labels.youtube} onClick={youtube} />
        <ToolButton ready={Boolean(editor)} icon={TableIcon} label={labels.table} active={s?.table} onClick={run((e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run())} />
        <ToolSep />
        <ToolButton ready={Boolean(editor)} icon={Eraser} label={labels.clear} onClick={run((e) => e.chain().focus().unsetAllMarks().clearNodes().run())} />
        {uploading > 0 ? (
          <span className="ml-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader2 className="size-3.5 animate-spin" /> {labels.uploading}
          </span>
        ) : null}
      </div>
      {s?.table ? (
        <div className="flex flex-wrap gap-1 border-b border-border bg-muted/40 px-2 py-1 text-xs">
          {(
            [
              [labels.addRow, (e: Editor) => e.chain().focus().addRowAfter().run()],
              [labels.addCol, (e: Editor) => e.chain().focus().addColumnAfter().run()],
              [labels.delRow, (e: Editor) => e.chain().focus().deleteRow().run()],
              [labels.delCol, (e: Editor) => e.chain().focus().deleteColumn().run()],
              [labels.delTable, (e: Editor) => e.chain().focus().deleteTable().run()],
            ] as const
          ).map(([label, fn]) => (
            <button key={label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={run(fn)} className="rounded px-2 py-1 hover:bg-background">
              {label}
            </button>
          ))}
        </div>
      ) : null}
      <EditorContent editor={editor} />
      <div className="flex justify-end border-t border-border px-3 py-1.5 text-xs text-muted-foreground tabular-nums">
        {wordsLabel.replace("{n}", String(s?.words ?? 0))}
      </div>
      <input type="hidden" name={name} value={html} />
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        multiple
        hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (editor) void insertFiles(editor, files);
        }}
      />
    </div>
  );
}
