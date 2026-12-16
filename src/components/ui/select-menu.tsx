"use client";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { Select as S } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Radix reserves "" for "nothing chosen", so an empty choice travels under this name. */
const EMPTY = "__empty";
const enc = (v: string) => (v === "" ? EMPTY : v);
const dec = (v: string) => (v === EMPTY ? "" : v);

export type SelectOption = { value: string; label: string };

/**
 * The site's dropdown. Posts with its form like a native select (a hidden input
 * carries the value), follows `defaultValue` after navigation, resets with the
 * form, and can submit the form as soon as a choice is made.
 */
export function SelectMenu({
  id,
  name,
  options,
  placeholder,
  defaultValue,
  value: controlled,
  onValueChange,
  submitOnChange,
  disabled,
  required,
  className,
  size = "default",
  ...aria
}: {
  id?: string;
  name?: string;
  options: SelectOption[];
  /** Label of an extra first choice whose value is "". */
  placeholder?: string;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  submitOnChange?: boolean;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  size?: "default" | "lg";
  "aria-label"?: string;
}) {
  // Like a native select, the first option is chosen when nothing else is.
  const initial = defaultValue ?? (placeholder !== undefined ? "" : (options[0]?.value ?? ""));
  const [inner, setInner] = useState(initial);
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) {
    setSeen(initial);
    setInner(initial);
  }
  const value = controlled ?? inner;
  const input = useRef<HTMLInputElement>(null);
  const submitNext = useRef(false);

  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const onReset = (e: Event) => !e.defaultPrevented && setInner(initial);
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [initial]);
  // Submit after the hidden input holds the new value.
  useEffect(() => {
    if (!submitNext.current) return;
    submitNext.current = false;
    input.current?.form?.requestSubmit();
  }, [value]);

  const all = placeholder !== undefined ? [{ value: "", label: placeholder }, ...options] : options;
  const current = all.find((o) => o.value === value);

  return (
    <>
      {name ? <input ref={input} type="hidden" name={name} value={value} disabled={disabled} /> : null}
      <S.Root
        value={enc(value)}
        disabled={disabled}
        onValueChange={(v) => {
          const next = dec(v);
          submitNext.current = Boolean(submitOnChange);
          setInner(next);
          onValueChange?.(next);
        }}
      >
        <S.Trigger
          id={id}
          aria-required={required}
          aria-label={aria["aria-label"]}
          className={cn(
            "group flex w-full items-center justify-between gap-2 rounded-md border border-input bg-card px-3 text-left text-sm shadow-xs transition outline-none hover:border-gold/60 focus-visible:border-gold focus-visible:ring-[3px] focus-visible:ring-gold/30 disabled:cursor-not-allowed disabled:opacity-50 data-[state=open]:border-gold data-[state=open]:ring-[3px] data-[state=open]:ring-gold/20",
            size === "lg" ? "h-11" : "h-9",
            className,
          )}
        >
          <span className={cn("min-w-0 truncate", value === "" && "text-muted-foreground")}>
            <S.Value>{current?.label ?? ""}</S.Value>
          </span>
          <ChevronDown className="size-4 shrink-0 text-gold transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden />
        </S.Trigger>
        <S.Portal>
          <S.Content
            position="popper"
            sideOffset={6}
            collisionPadding={12}
            className="z-[80] max-h-[min(22rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-1.5rem)] origin-[var(--radix-select-content-transform-origin)] overflow-hidden rounded-lg border border-gold/35 bg-popover text-popover-foreground shadow-xl shadow-black/15 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 motion-reduce:animate-none"
          >
            <S.ScrollUpButton className="flex h-6 items-center justify-center text-gold">
              <ChevronUp className="size-4" />
            </S.ScrollUpButton>
            <S.Viewport className="p-1.5">
              {all.map((o) => (
                <S.Item
                  key={o.value}
                  value={enc(o.value)}
                  className="relative flex min-h-10 cursor-pointer items-center rounded-md py-2 pr-9 pl-3 text-sm outline-none select-none data-[highlighted]:bg-gold/15 data-[state=checked]:font-semibold data-[state=checked]:text-primary sm:min-h-9 dark:data-[state=checked]:text-gold"
                >
                  <S.ItemText>{o.label}</S.ItemText>
                  <S.ItemIndicator className="absolute right-2.5">
                    <Check className="size-4 text-gold" />
                  </S.ItemIndicator>
                </S.Item>
              ))}
            </S.Viewport>
            <S.ScrollDownButton className="flex h-6 items-center justify-center text-gold">
              <ChevronDown className="size-4" />
            </S.ScrollDownButton>
          </S.Content>
        </S.Portal>
      </S.Root>
    </>
  );
}
