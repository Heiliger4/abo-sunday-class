"use client";
import { CalendarPlus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { SelectField, TextField } from "@/components/portal/fields";
import { ActionForm, SubmitButton } from "@/components/portal/forms";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { Dictionary, Locale } from "@/i18n";
import { saveEntryAction } from "@/server/pillars";

type Conflict = { why: "room" | "teacher" | "students"; name: string; nameAm: string | null; time: string; place: string; people: string[]; more: number };
type Entry = { id?: string; dayOfWeek: number; startTime: string; endTime: string; place: string; startDate: string; endDate: string | null };

/** Adds or changes a timetable entry. Clashes come back as a warning the admin can accept. */
export function EntryDialog({ target, entry, L, days, locale, saveLabel, trigger }: { target: string; entry: Entry; L: Dictionary["pillars"]["units"]; days: string[]; locale: Locale; saveLabel: string; trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(entry);
  const set = (k: keyof Entry) => (e: React.ChangeEvent<HTMLInputElement>) => setV((p) => ({ ...p, [k]: e.target.value }));
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setV(entry);
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm">
            <CalendarPlus className="size-4" /> {L.addEntry}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">{L.timetable}</DialogTitle>
          <DialogDescription className="sr-only">{L.addEntry}</DialogDescription>
        </DialogHeader>
        <ActionForm action={saveEntryAction} onSuccess={() => setOpen(false)} className="space-y-4">
          {(state) => {
            const conflicts = (state?.data?.conflicts ?? []) as Conflict[];
            return (
              <>
                <input type="hidden" name="target" value={target} />
                {v.id ? <input type="hidden" name="id" value={v.id} /> : null}
                <SelectField label={L.day} name="dayOfWeek" value={String(v.dayOfWeek)} onValueChange={(d) => setV((p) => ({ ...p, dayOfWeek: Number(d) }))} options={days.map((label, i) => ({ value: String(i), label }))} />
                <div className="grid grid-cols-2 gap-3">
                  <TextField label={L.from} name="startTime" type="time" required value={v.startTime} onChange={set("startTime")} />
                  <TextField label={L.to} name="endTime" type="time" required value={v.endTime} onChange={set("endTime")} />
                </div>
                <TextField label={L.place} name="place" required value={v.place} onChange={set("place")} />
                <div className="grid grid-cols-2 gap-3">
                  <TextField label={L.starts} name="startDate" type="date" required value={v.startDate} onChange={set("startDate")} />
                  <TextField label={L.ends} name="endDate" type="date" value={v.endDate ?? ""} onChange={set("endDate")} />
                </div>
                {conflicts.length ? (
                  <div role="alert" className="space-y-2 rounded-lg border border-gold bg-gold/10 p-4 text-sm">
                    <p className="font-semibold">{L.conflictTitle}</p>
                    <ul className="space-y-1.5">
                      {conflicts.map((c, i) => (
                        <li key={i}>
                          <span className="font-medium">{locale === "am" && c.nameAm ? c.nameAm : c.name}</span>, {c.time}, {c.place}: {L.conflict[c.why]}
                          {c.people.length ? <span className="text-muted-foreground"> ({c.people.join(", ")}{c.more ? ` +${c.more}` : ""})</span> : null}
                        </li>
                      ))}
                    </ul>
                    {state?.data?.block ? (
                      <p className="font-medium">{L.conflictBlocked}</p>
                    ) : (
                      <label className="flex items-center gap-2 font-medium">
                        <input type="checkbox" name="acceptConflicts" className="size-4 accent-[var(--primary)]" /> {L.conflictAccept}
                      </label>
                    )}
                  </div>
                ) : null}
                <div className="flex justify-end">
                  <SubmitButton>{saveLabel}</SubmitButton>
                </div>
              </>
            );
          }}
        </ActionForm>
      </DialogContent>
    </Dialog>
  );
}
