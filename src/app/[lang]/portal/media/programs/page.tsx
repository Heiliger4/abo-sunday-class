import Link from "next/link";
import { desc, gte, lt } from "drizzle-orm";
import { CalendarDays, Copy, ListOrdered, Pencil, Plus, Trash2 } from "lucide-react";
import { TextField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog } from "@/components/portal/forms";
import { EmptyState, PageHeader, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { formatDate, pick, type Dictionary, type Locale } from "@/i18n";
import { portalPage } from "@/lib/page";
import { addisToday } from "@/lib/programs";
import { deleteProgramAction, duplicateProgramAction } from "@/server/media";

type Row = typeof schema.dayProgram.$inferSelect;

function ProgramCard({ r, t, locale, p, today }: { r: Row; t: Dictionary; locale: Locale; p: (s: string) => string; today: string }) {
  return (
    <li className="card-sacred flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="grid w-16 shrink-0 place-items-center rounded-lg bg-night py-2 text-center text-white">
        <span className="font-heading text-2xl leading-none text-gold">{formatDate(locale, r.date, { day: "numeric" })}</span>
        <span className="mt-1 text-[10px] tracking-wider uppercase">{formatDate(locale, r.date, { month: "short" })}</span>
      </div>
      <div className="min-w-0 flex-1">
        <Link href={p(`/media/programs/${r.id}`)} className="font-heading text-xl font-semibold hover:underline">
          {pick(locale, r.titleEn, r.titleAm)}
        </Link>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {formatDate(locale, r.date, { weekday: "long" })} · {t.programs.steps.replace("{n}", String(r.steps.length))}
          {r.date === today ? <Pill tone="gold">{t.programs.today}</Pill> : null}
          {r.published ? <Pill tone="green">{t.common.published}</Pill> : <Pill>{t.common.draft}</Pill>}
        </p>
      </div>
      <div className="flex gap-1">
        <Button asChild variant="ghost" size="icon" aria-label={t.common.edit}>
          <Link href={p(`/media/programs/${r.id}`)}><Pencil className="size-4" /></Link>
        </Button>
        <FormDialog
          title={t.programs.duplicate}
          action={duplicateProgramAction}
          submitLabel={t.common.create}
          trigger={<Button variant="ghost" size="icon" aria-label={t.programs.duplicate}><Copy className="size-4" /></Button>}
        >
          <input type="hidden" name="id" value={r.id} />
          <TextField label={t.programs.duplicateTo} name="date" type="date" required />
        </FormDialog>
        <ConfirmAction
          action={deleteProgramAction}
          fields={{ id: r.id }}
          title={t.common.confirmDelete}
          description={r.titleEn}
          confirmLabel={t.common.delete}
          cancelLabel={t.common.cancel}
          trigger={<Button variant="ghost" size="icon" aria-label={t.common.delete}><Trash2 className="size-4 text-destructive" /></Button>}
        />
      </div>
    </li>
  );
}

export default async function ProgramsAdmin() {
  const { t, locale, p, now } = await portalPage(["admin", "media"]);
  const today = addisToday(now);
  const [upcoming, past] = await Promise.all([
    db.select().from(schema.dayProgram).where(gte(schema.dayProgram.date, today)).orderBy(schema.dayProgram.date),
    db.select().from(schema.dayProgram).where(lt(schema.dayProgram.date, today)).orderBy(desc(schema.dayProgram.date)).limit(30),
  ]);
  return (
    <>
      <PageHeader
        title={t.programs.title}
        subtitle={t.programs.subtitle}
        actions={
          <Button asChild>
            <Link href={p("/media/programs/new")}><Plus className="size-4" /> {t.programs.newProgram}</Link>
          </Button>
        }
      />
      {upcoming.length + past.length === 0 ? <EmptyState title={t.programs.empty} icon={<ListOrdered className="size-8" />} /> : null}
      {upcoming.length ? (
        <section className="mb-8">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-[0.15em] text-muted-foreground uppercase">
            <CalendarDays className="size-4 text-gold" /> {t.programs.upcoming}
          </h2>
          <ul className="space-y-3">{upcoming.map((r) => <ProgramCard key={r.id} r={r} t={t} locale={locale} p={p} today={today} />)}</ul>
        </section>
      ) : null}
      {past.length ? (
        <section>
          <h2 className="mb-3 text-sm font-semibold tracking-[0.15em] text-muted-foreground uppercase">{t.programs.past}</h2>
          <ul className="space-y-3 opacity-90">{past.map((r) => <ProgramCard key={r.id} r={r} t={t} locale={locale} p={p} today={today} />)}</ul>
        </section>
      ) : null}
    </>
  );
}
