import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Award as AwardIcon, Plus, Undo2 } from "lucide-react";
import { SelectField, TextAreaField, TextField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog } from "@/components/portal/forms";
import { StudentPicker } from "@/components/portal/student-picker";
import { EmptyState, PageHeader, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { awardCategories, awardScope } from "@/domain/audience";
import { managedUnits, unitMembers } from "@/domain/targets";
import { addisToday, formatDate, pick } from "@/i18n";
import { portalPage } from "@/lib/page";
import { hasAny, isPillarAdmin } from "@/lib/permissions";
import { giveAwardAction, withdrawAwardAction } from "@/server/pillars";

export default async function AwardsPage() {
  const { t, locale, user, p } = await portalPage(isPillarAdmin);
  const L = t.pillars.award;
  const w = schema.award;
  const [rows, units] = await Promise.all([
    db.select({ w, name: schema.user.name, nameAm: schema.user.nameAm }).from(w).innerJoin(schema.user, eq(schema.user.id, w.studentId)).where(awardScope(user)).orderBy(desc(w.awardedOn), desc(w.createdAt)).limit(200),
    managedUnits(user, ["section", "hymn", "abinet", "department"]),
  ]);
  const members = (await Promise.all(units.map((u) => unitMembers(u)))).flat();
  const students = [...new Map(members.map((m) => [m.id, { id: m.id, name: pick(locale, m.name, m.nameAm), nameAm: m.nameAm, username: m.code }])).values()].sort((a, b) => a.name.localeCompare(b.name));
  const cats = awardCategories(user);
  const deps = units.filter((u) => u.kind === "department").map((u) => ({ value: u.id, label: pick(locale, u.name, u.nameAm) }));
  return (
    <>
      <PageHeader
        title={L.title}
        subtitle={L.subtitle}
        actions={
          students.length ? (
            <FormDialog wide title={L.give} action={giveAwardAction} submitLabel={L.give} trigger={<Button><Plus className="size-4" /> {L.give}</Button>}>
              <StudentPicker single name="studentId" students={students} searchLabel={t.common.search} />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <SelectField label={L.category} name="category" options={cats.map((c) => ({ value: c, label: L.categories[c] }))} />
                {hasAny(user.grants.department) && deps.length ? <SelectField label={`${t.pillars.kind.department} (${L.categories.service})`} name="departmentId" options={deps} placeholder={cats.length > 1 ? "-" : undefined} /> : null}
                <TextField label={`${t.common.title} (${t.common.amharic})`} name="titleAm" />
                <TextField label={`${t.common.title} (${t.common.english})`} name="title" required />
                <TextField label={t.common.date} name="awardedOn" type="date" required defaultValue={addisToday()} />
              </div>
              <TextAreaField label={`${L.reason} (${t.common.amharic})`} name="reasonAm" lang="am" rows={2} />
              <TextAreaField label={`${L.reason} (${t.common.english})`} name="reason" required rows={2} />
            </FormDialog>
          ) : null
        }
      />
      {rows.length === 0 ? <EmptyState title={L.none} icon={<AwardIcon className="size-8" />} /> : null}
      <ul className="space-y-3">
        {rows.map(({ w: x, ...s }) => (
          <li key={x.id} className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div>
              <p className="flex flex-wrap items-center gap-2 font-medium"><AwardIcon className="size-4 text-gold" /> {pick(locale, x.title, x.titleAm)} <Pill tone="gold">{L.categories[x.category]}</Pill> {x.status === "withdrawn" ? <Pill>{L.withdrawn}</Pill> : null}</p>
              <p className="mt-1 text-sm"><Link href={p(`/students/${x.studentId}`)} className="underline decoration-gold/50 underline-offset-4">{pick(locale, s.name, s.nameAm)}</Link> · {formatDate(locale, x.awardedOn)}</p>
              <p className="mt-1 text-sm text-muted-foreground">{pick(locale, x.reason, x.reasonAm)}</p>
            </div>
            {x.status === "active" && (user.grants.main || x.givenBy === user.id) ? (
              <ConfirmAction action={withdrawAwardAction} fields={{ id: x.id }} title={L.withdraw} description={L.withdrawBody} confirmLabel={L.withdraw} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="icon" aria-label={L.withdraw}><Undo2 className="size-4 text-destructive" /></Button>} />
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}
