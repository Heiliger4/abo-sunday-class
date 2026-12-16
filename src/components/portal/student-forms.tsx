"use client";
import Link from "next/link";
import { Check, Copy, KeyRound, Plus } from "lucide-react";
import { useState } from "react";
import { SelectField, TextField } from "@/components/portal/fields";
import { ActionForm, SubmitButton, type ActionState } from "@/components/portal/forms";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { SelectOption } from "@/components/ui/select-menu";
import type { Dictionary } from "@/i18n";
import { registerStudentAction, resetStudentPasswordAction } from "@/server/pillars";

type Labels = Dictionary["pillars"]["students"];
type Common = { save: string; saving: string; cancel: string; fullName: string; fullNameAm: string; phone: string };
export type StudentValues = {
  name: string; nameAm: string | null; birthDate: string | null; gender: string | null; phone: string | null;
  guardianName: string | null; guardianRelation: string | null; guardianPhone: string | null;
};
type Login = { id: string; name: string; username: string; password: string };

export function StudentFields({ L, C, v }: { L: Labels; C: Common; v?: StudentValues }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <TextField label={C.fullNameAm} name="nameAm" lang="am" defaultValue={v?.nameAm ?? ""} autoComplete="off" />
      <TextField label={C.fullName} name="name" required defaultValue={v?.name} autoComplete="off" />
      <TextField label={L.birthDate} name="birthDate" type="date" defaultValue={v?.birthDate ?? ""} />
      <SelectField label={L.gender} name="gender" placeholder="-" defaultValue={v?.gender ?? ""} options={[{ value: "male", label: L.male }, { value: "female", label: L.female }]} />
      <TextField label={C.phone} name="phone" type="tel" defaultValue={v?.phone ?? ""} autoComplete="off" />
      <TextField label={L.guardianName} name="guardianName" defaultValue={v?.guardianName ?? ""} autoComplete="off" />
      <TextField label={L.guardianRelation} name="guardianRelation" defaultValue={v?.guardianRelation ?? ""} autoComplete="off" />
      <TextField label={L.guardianPhone} name="guardianPhone" type="tel" defaultValue={v?.guardianPhone ?? ""} autoComplete="off" />
    </div>
  );
}

/** The username and password, shown once so the admin can write them down. */
function LoginCard({ login, L }: { login: Login; L: Labels }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{L.loginOnce}</p>
      <dl className="rounded-lg border border-gold/50 bg-gold/10 p-4">
        <dt className="font-heading text-lg font-semibold">{login.name}</dt>
        <dd className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <span className="text-muted-foreground">{L.login}</span>
          <span className="font-mono text-base font-semibold select-all">{login.username}</span>
          <span className="text-muted-foreground">{L.password}</span>
          <span className="font-mono text-base font-semibold select-all">{login.password}</span>
        </dd>
      </dl>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => navigator.clipboard?.writeText(`${login.name}\n${login.username}\n${login.password}`).then(() => setCopied(true))}
      >
        {copied ? <Check className="size-4" /> : <Copy className="size-4" />} {L.login} + {L.password}
      </Button>
    </div>
  );
}

export function RegisterStudent({ L, C, sections, profileBase }: { L: Labels; C: Common; sections: SelectOption[]; profileBase: string }) {
  const [open, setOpen] = useState(false);
  const [login, setLogin] = useState<Login | null>(null);
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setLogin(null);
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" /> {L.register}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">{login ? L.loginTitle : L.register}</DialogTitle>
          <DialogDescription className={login ? "sr-only" : undefined}>{L.subtitle}</DialogDescription>
        </DialogHeader>
        {login ? (
          <>
            <LoginCard login={login} L={L} />
            <div className="flex justify-end gap-2">
              <Button variant="outline" asChild>
                <Link href={`${profileBase}/${login.id}`}>{L.openProfile}</Link>
              </Button>
              <Button onClick={() => setOpen(false)}>{L.done}</Button>
            </div>
          </>
        ) : (
          <ActionForm action={registerStudentAction} onSuccess={(s) => setLogin(s.data?.login as Login)} className="space-y-4">
            {(state) => <RegisterBody L={L} C={C} sections={sections} profileBase={profileBase} state={state} />}
          </ActionForm>
        )}
      </DialogContent>
    </Dialog>
  );
}

function RegisterBody({ L, C, sections, profileBase, state }: { L: Labels; C: Common; sections: SelectOption[]; profileBase: string; state: ActionState | null }) {
  const duplicates = (state?.data?.duplicates ?? []) as { id: string; name: string; code: string; why: ("name" | "phone" | "birthDate")[] }[];
  return (
    <div className="space-y-4">
      <StudentFields L={L} C={C} />
      {sections.length ? <SelectField label={L.sectionNow} name="sectionId" placeholder={L.later} options={sections} /> : null}
      {duplicates.length ? (
        <div role="alert" className="space-y-2 rounded-lg border border-gold bg-gold/10 p-4 text-sm">
          <p className="font-semibold">{L.duplicateTitle}</p>
          <p className="text-muted-foreground">{L.duplicateBody}</p>
          <ul className="space-y-1">
            {duplicates.map((d) => (
              <li key={d.id}>
                <Link href={`${profileBase}/${d.id}`} target="_blank" className="font-medium underline">
                  {d.name}
                </Link>{" "}
                <span className="font-mono text-xs">{d.code}</span> <span className="text-muted-foreground">({d.why.map((w) => L.why[w]).join(", ")})</span>
              </li>
            ))}
          </ul>
          <label className="flex items-center gap-2 pt-1 font-medium">
            <input type="checkbox" name="different" className="size-4 accent-[var(--primary)]" /> {L.registerAnyway}
          </label>
        </div>
      ) : null}
      <div className="flex justify-end">
        <SubmitButton pendingLabel={C.saving}>{L.register}</SubmitButton>
      </div>
    </div>
  );
}

export function ResetStudentPassword({ id, name, L, C }: { id: string; name: string; L: Labels; C: Common }) {
  const [open, setOpen] = useState(false);
  const [login, setLogin] = useState<Login | null>(null);
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setLogin(null);
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <KeyRound className="size-4" /> {L.resetPassword}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{login ? L.loginTitle : `${L.resetPassword}: ${name}`}</DialogTitle>
          <DialogDescription>{login ? " " : L.resetConfirm}</DialogDescription>
        </DialogHeader>
        {login ? (
          <>
            <LoginCard login={login} L={L} />
            <Button onClick={() => setOpen(false)}>{L.done}</Button>
          </>
        ) : (
          <ActionForm action={resetStudentPasswordAction} onSuccess={(s) => setLogin(s.data?.login as Login)} className="flex justify-end gap-2">
            <input type="hidden" name="id" value={id} />
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {C.cancel}
            </Button>
            <SubmitButton>{L.resetPassword}</SubmitButton>
          </ActionForm>
        )}
      </DialogContent>
    </Dialog>
  );
}
