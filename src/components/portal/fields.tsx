import type { ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function Field({
  label,
  name,
  hint,
  className,
  children,
  required,
}: {
  label: string;
  name: string;
  hint?: string;
  className?: string;
  children?: ReactNode;
  required?: boolean;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={name} className="text-sm">
        {label}
        {required ? <span className="text-destructive">*</span> : null}
      </Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function TextField({
  label,
  name,
  hint,
  className,
  ...props
}: React.ComponentProps<typeof Input> & { label: string; name: string; hint?: string }) {
  return (
    <Field label={label} name={name} hint={hint} className={className} required={props.required}>
      <Input id={name} name={name} {...props} />
    </Field>
  );
}

export function TextAreaField({
  label,
  name,
  hint,
  className,
  ...props
}: React.ComponentProps<typeof Textarea> & { label: string; name: string; hint?: string }) {
  return (
    <Field label={label} name={name} hint={hint} className={className} required={props.required}>
      <Textarea id={name} name={name} rows={4} {...props} />
    </Field>
  );
}

export const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30 [&>option]:bg-popover";

export function SelectField({
  label,
  name,
  options,
  hint,
  className,
  placeholder,
  ...props
}: React.ComponentProps<"select"> & {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  hint?: string;
  placeholder?: string;
}) {
  return (
    <Field label={label} name={name} hint={hint} className={className} required={props.required}>
      <select id={name} name={name} className={selectClass} {...props}>
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function CheckboxField({
  label,
  name,
  defaultChecked,
  hint,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 hover:bg-muted/50">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="mt-0.5 size-4 accent-[var(--primary)]"
      />
      <span>
        <span className="text-sm font-medium">{label}</span>
        {hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}
      </span>
    </label>
  );
}
