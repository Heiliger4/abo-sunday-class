"use client";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectMenu } from "@/components/ui/select-menu";

export function MaterialKindFields({
  labels,
}: {
  labels: { kind: string; file: string; link: string; video: string; url: string; fileLabel: string };
}) {
  const [kind, setKind] = useState<"file" | "link" | "video">("file");
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="kind">{labels.kind}</Label>
        <SelectMenu
          id="kind"
          name="kind"
          value={kind}
          onValueChange={(v) => setKind(v as typeof kind)}
          options={[
            { value: "file", label: labels.file },
            { value: "video", label: labels.video },
            { value: "link", label: labels.link },
          ]}
        />
      </div>
      {kind === "file" ? (
        <div className="space-y-1.5">
          <Label htmlFor="file">{labels.fileLabel}</Label>
          <Input
            id="file"
            name="file"
            type="file"
            required
            accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.png,.jpg,.jpeg,.webp,.mp3,.m4a,.zip"
          />
          <p className="text-xs text-muted-foreground">PDF, Word, PowerPoint, Excel, images, audio · ≤ 25 MB</p>
        </div>
      ) : (
        <div className="space-y-1.5">
          <Label htmlFor="url">{labels.url}</Label>
          <Input
            id="url"
            name="url"
            type="url"
            required
            placeholder={kind === "video" ? "https://www.youtube.com/watch?v=…" : "https://…"}
          />
        </div>
      )}
    </>
  );
}
