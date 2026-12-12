"use client";
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** A password box with a show/hide button. */
export function PasswordInput({
  labels,
  className,
  forceShow,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "type"> & { labels: { show: string; hide: string }; forceShow?: boolean }) {
  const [choice, setShow] = useState<boolean | null>(null);
  const show = choice ?? forceShow ?? false;
  const label = show ? labels.hide : labels.show;
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} className={cn("pr-12", className)} />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-md text-muted-foreground hover:text-foreground"
        aria-label={label}
        aria-pressed={show}
        title={label}
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}
