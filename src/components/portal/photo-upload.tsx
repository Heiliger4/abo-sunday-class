"use client";
import { ImagePlus, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { addPhotoAction } from "@/server/showcase";

/** Sends the chosen photos one after another, so a slow connection loses at most one. */
export function PhotoUpload({ albumId, label }: { albumId: string; label: string }) {
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const send = async (files: File[]) => {
    for (const [i, photo] of files.entries()) {
      setProgress([i + 1, files.length]);
      const fd = new FormData();
      fd.set("albumId", albumId);
      fd.set("photo", photo);
      const r = await addPhotoAction(null, fd).catch(() => ({ ok: false, message: undefined }));
      if (!r.ok) toast.error(`${photo.name}: ${r.message ?? "!"}`);
    }
    setProgress(null);
    if (input.current) input.current.value = "";
    router.refresh();
  };
  return (
    <>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => void send([...(e.target.files ?? [])])} />
      <Button type="button" disabled={!!progress} onClick={() => input.current?.click()}>
        {progress ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
        {progress ? `${progress[0]} / ${progress[1]}` : label}
      </Button>
    </>
  );
}
