"use client";
import { Wand2 } from "lucide-react";
import { useState } from "react";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";

const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function PasswordField({ name, label, generateLabel, labels }: { name: string; label: string; generateLabel: string; labels: { show: string; hide: string } }) {
  const [value, setValue] = useState("");
  const [made, setMade] = useState(0); // a generated password is shown, so it can be copied
  const generate = () => {
    const bytes = crypto.getRandomValues(new Uint32Array(10));
    setValue(Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join(""));
    setMade((n) => n + 1);
  };
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>
        {label}
        <span className="text-destructive">*</span>
      </Label>
      <div className="flex gap-2">
        <div className="flex-1">
          <PasswordInput
            key={made}
            forceShow={made > 0}
            labels={labels}
            id={name}
            name={name}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            minLength={8}
            required
            autoComplete="new-password"
            className="font-mono"
          />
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
