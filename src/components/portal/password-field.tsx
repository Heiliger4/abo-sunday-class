"use client";
import { Eye, EyeOff, Wand2 } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function PasswordField({ name, label, generateLabel }: { name: string; label: string; generateLabel: string }) {
  const [value, setValue] = useState("");
  const [show, setShow] = useState(false);
  const generate = () => {
    const bytes = crypto.getRandomValues(new Uint32Array(10));
    setValue(Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join(""));
    setShow(true);
  };
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>
        {label}
        <span className="text-destructive">*</span>
      </Label>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Input
            id={name}
            name={name}
            type={show ? "text" : "password"}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            minLength={8}
            required
            autoComplete="new-password"
            className="pr-10 font-mono"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground"
            aria-label="toggle"
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        <button
          type="button"
          onClick={generate}
          className="inline-flex items-center gap-1.5 rounded-md border px-3 text-sm hover:bg-muted"
        >
          <Wand2 className="size-4" /> {generateLabel}
        </button>
      </div>
    </div>
  );
}
