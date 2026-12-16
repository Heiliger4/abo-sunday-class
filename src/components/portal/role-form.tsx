"use client";
import { useState } from "react";
import { SelectField, TextField } from "@/components/portal/fields";
import type { SelectOption } from "@/components/ui/select-menu";
import type { Dictionary } from "@/i18n";

type Role = keyof Dictionary["pillars"]["roles"]["roles"];

/** The scope list follows the chosen role, so a hymn admin can only be given a hymn group. */
export function RoleFields({ L, people, scopes, today }: { L: Dictionary["pillars"]["roles"]; people: SelectOption[]; scopes: Record<Exclude<Role, "content">, SelectOption[]>; today: string }) {
  const [role, setRole] = useState<Role>("department");
  return (
    <>
      <SelectField label={L.person} name="userId" options={people} required />
      <SelectField label={L.role} name="role" value={role} onValueChange={(v) => setRole(v as Role)} options={Object.entries(L.roles).map(([value, label]) => ({ value, label }))} />
      {role !== "content" ? (
        <SelectField key={role} label={L.scope} name="scopeId" hint={L.scopeHint} options={scopes[role]} placeholder={role === "department" ? undefined : L.scopeAll} required={role === "department"} />
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        <TextField label={L.from} name="startDate" type="date" required defaultValue={today} />
        <TextField label={L.until} name="endDate" type="date" />
      </div>
    </>
  );
}
