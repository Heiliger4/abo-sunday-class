"use client";
import { Loader2 } from "lucide-react";
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export type ActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  data?: Record<string, unknown>;
  ts?: number;
};
export type FormAction = (prev: ActionState | null, fd: FormData) => Promise<ActionState>;

export function SubmitButton({
  children,
  pendingLabel,
  className,
  variant,
  size,
}: {
  children: ReactNode;
  pendingLabel?: string;
  className?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className={className} variant={variant} size={size}>
      {pending ? <Loader2 className="size-4 animate-spin" /> : null}
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
  );
}

/** A form bound to a Server Action, with toasts and inline field errors. */
export function ActionForm({
  action,
  children,
  className,
  onSuccess,
  resetOnSuccess = false,
  silent = false,
  encType,
}: {
  action: FormAction;
  children: ReactNode | ((state: ActionState | null) => ReactNode);
  className?: string;
  onSuccess?: (state: ActionState) => void;
  resetOnSuccess?: boolean;
  silent?: boolean;
  encType?: string;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const refused = useRef(false);
  const [state, formAction] = useActionState(async (prev: ActionState | null, fd: FormData) => {
    const res = await action(prev, fd);
    refused.current = !res.ok;
    return res;
  }, null);
  // React empties a form after its action, also when the server refused it.
  // Then everything typed must stay, so people can correct it and try again.
  useEffect(() => {
    const form = ref.current;
    const keep = (e: Event) => refused.current && e.preventDefault();
    form?.addEventListener("reset", keep, true);
    return () => form?.removeEventListener("reset", keep, true);
  }, []);
  const seen = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!state?.ts || seen.current === state.ts) return;
    seen.current = state.ts;
    if (state.ok) {
      if (!silent) toast.success(state.message);
      if (resetOnSuccess) ref.current?.reset();
      onSuccess?.(state);
    } else {
      toast.error(state.message);
    }
  }, [state, onSuccess, resetOnSuccess, silent]);
  return (
    <form ref={ref} action={formAction} className={className} encType={encType} noValidate={false}>
      {typeof children === "function" ? children(state) : children}
      {state && !state.ok && state.fieldErrors ? (
        <ul className="sr-only" aria-live="polite">
          {Object.entries(state.fieldErrors).map(([k, v]) => (
            <li key={k}>
              {k}: {v}
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}

/** A dialog containing a Server-Action form; closes itself on success. */
export function FormDialog({
  trigger,
  title,
  description,
  action,
  children,
  submitLabel,
  pendingLabel,
  wide = false,
}: {
  trigger: ReactNode;
  title: string;
  description?: string;
  action: FormAction;
  children: ReactNode;
  submitLabel: string;
  pendingLabel?: string;
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className={cn("max-h-[90dvh] overflow-y-auto", wide ? "sm:max-w-2xl" : "sm:max-w-lg")}>
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <ActionForm action={action} onSuccess={() => setOpen(false)} className="space-y-4">
          {children}
          <div className="flex justify-end gap-2 pt-2">
            <SubmitButton pendingLabel={pendingLabel}>{submitLabel}</SubmitButton>
          </div>
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}

/** Destructive / important one-click actions behind a confirmation. */
export function ConfirmAction({
  action,
  fields,
  trigger,
  title,
  description,
  confirmLabel,
  cancelLabel,
  destructive = true,
}: {
  action: FormAction;
  fields: Record<string, string>;
  trigger: ReactNode;
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [, formAction, pending] = useActionState(async (prev: ActionState | null, fd: FormData) => {
    const res = await action(prev, fd);
    if (res.ok) {
      toast.success(res.message);
      setOpen(false);
    } else toast.error(res.message);
    return res;
  }, null);
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description ? <AlertDialogDescription>{description}</AlertDialogDescription> : null}
        </AlertDialogHeader>
        <form action={formAction}>
          {Object.entries(fields).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          <AlertDialogFooter>
            <AlertDialogCancel type="button">{cancelLabel}</AlertDialogCancel>
            <AlertDialogAction
              type="submit"
              disabled={pending}
              onClick={(e) => e.stopPropagation()}
              className={cn(destructive && "bg-destructive text-white hover:bg-destructive/90")}
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : null}
              {confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Immediate small action (toggle, publish) with no confirmation. */
export function InlineAction({
  action,
  fields,
  children,
  className,
  variant = "outline",
  size = "sm",
  title,
}: {
  action: FormAction;
  fields: Record<string, string>;
  children: ReactNode;
  className?: string;
  variant?: React.ComponentProps<typeof Button>["variant"];
  size?: React.ComponentProps<typeof Button>["size"];
  title?: string;
}) {
  return (
    <ActionForm action={action} className="inline">
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <SubmitButton variant={variant} size={size} className={className}>
        <span title={title} className="inline-flex items-center gap-1.5">
          {children}
        </span>
      </SubmitButton>
    </ActionForm>
  );
}
