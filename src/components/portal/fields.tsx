import type { ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectMenu } from "@/components/ui/select-menu";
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
    <div className={cn("min-w-0 space-y-1.5", className)}>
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

export function SelectField({
  label,
  name,
  options,
  hint,
  className,
  placeholder,
  ...props
}: Omit<React.ComponentProps<typeof SelectMenu>, "name" | "id"> & {
  label: string;
  name: string;
  hint?: string;
}) {
  return (
    <Field label={label} name={name} hint={hint} className={className} required={props.required}>
      <SelectMenu id={name} name={name} options={options} placeholder={placeholder} {...props} />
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
