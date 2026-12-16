import Form from "next/form";
import { SelectField } from "@/components/portal/fields";
import { ActionForm, SubmitButton } from "@/components/portal/forms";
import { EmptyState, PageHeader, Panel, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectMenu } from "@/components/ui/select-menu";
import { promotionReview } from "@/domain/promotion";
import { managedUnits } from "@/domain/targets";
import { pick } from "@/i18n";
import { portalPage } from "@/lib/page";
import { isCourseAdmin } from "@/lib/permissions";
import { getSiteSettings } from "@/lib/site";
import { confirmPromotionAction } from "@/server/pillars";

export default async function PromotionPage({ searchParams }: PageProps<"/[lang]/portal/promotion">) {
  const { t, locale, user, p } = await portalPage(isCourseAdmin);
  const c = t.pillars;
  const L = c.promotion;
  const [sections, settings, sp] = await Promise.all([managedUnits(user, ["section"]), getSiteSettings(), searchParams]);
  const header = <PageHeader title={L.title} subtitle={L.subtitle} />;
  const section = sections.find((s) => s.id === sp.section) ?? sections[0];
  if (!section) return <>{header}<EmptyState title={L.noClass} /></>;
  const limits = { minResult: settings.promotionMinResult, minAttendance: settings.promotionMinAttendance };
  const r = await promotionReview(user, section.id, limits);
  const graduates = r.grade === 12;
  const sectionOpts = (list: typeof r.promoteTo) => list.map((s) => ({ value: s.id, label: `${pick(locale, s.level, s.levelAm)} · ${s.name}` }));
  const blocked = r.grade === null ? L.noGrade : !r.nextYear && !graduates ? L.noNextYear : null;
  const promoteLabel = graduates ? L.graduate : L.promote;
  const tone = { promote: "green", retain: "gold", unclear: "muted" } as const;

  return (
    <>
      {header}
      <Form action={p("/promotion")} className="mb-4 flex gap-2">
        <SelectMenu name="section" defaultValue={section.id} options={sections.map((s) => ({ value: s.id, label: pick(locale, s.name, s.nameAm) }))} submitOnChange className="max-w-sm" aria-label={t.academic.selectSection} />
        <Button type="submit" variant="secondary">{t.common.open}</Button>
      </Form>
      <p className="mb-4 text-sm text-muted-foreground">
        {L.rule.replace("{r}", String(limits.minResult)).replace("{a}", String(limits.minAttendance))} {c.rateFormula} {c.reports.finalFormula}
      </p>
      {blocked ? <p role="alert" className="mb-4 rounded-lg border border-gold bg-gold/10 p-4 text-sm font-medium">{blocked}</p> : null}
      {r.unpublished.length ? <p className="mb-4 rounded-lg border border-border bg-muted p-4 text-sm">{L.unpublished.replace("{list}", r.unpublished.map((u) => pick(locale, u.subject, u.subjectAm)).join(", "))}</p> : null}
      {r.rows.length === 0 ? (
        <EmptyState title={L.empty} />
      ) : (
        <ActionForm action={confirmPromotionAction} className="space-y-6">
          <input type="hidden" name="sectionId" value={section.id} />
          <ul className="space-y-3">
            {r.rows.map((s) => (
              <li key={s.enrollmentId} className="grid items-center gap-3 rounded-xl border border-border bg-card p-4 shadow-sm lg:grid-cols-[1.5fr_0.7fr_0.8fr_0.9fr_1fr_1.6fr]">
                <span className="font-medium">{pick(locale, s.name, s.nameAm)}</span>
                <span className="text-sm"><span className="text-muted-foreground">{L.result}: </span><strong className="tabular-nums">{s.final ? `${s.final.total} / 100` : "-"}</strong></span>
                <span className="text-sm"><span className="text-muted-foreground">{L.attendance}: </span><strong className="tabular-nums">{s.attendance?.rate != null ? `${s.attendance.rate}%` : "-"}</strong></span>
                <span><Pill tone={tone[s.suggestion]}>{s.suggestion === "promote" ? promoteLabel : L[s.suggestion]}</Pill></span>
                <SelectMenu
                  name={`d:${s.enrollmentId}`}
                  defaultValue={s.suggestion === "unclear" ? "" : s.suggestion}
                  placeholder={L.wait}
                  options={[{ value: "promote", label: promoteLabel }, { value: "retain", label: L.retain }]}
                  aria-label={`${L.decision}: ${s.name}`}
                />
                <Input name={`n:${s.enrollmentId}`} placeholder={L.noteNeeded} aria-label={`${L.noteNeeded}: ${s.name}`} />
              </li>
            ))}
          </ul>
          {blocked ? null : (
            <Panel>
              <div className="grid gap-4 sm:grid-cols-2">
                {graduates ? null : r.promoteTo.length ? <SelectField label={L.promoteTo} name="promoteTo" options={sectionOpts(r.promoteTo)} /> : <p className="text-sm">{L.promoteTo}: <strong>{L.noNextClass.replace("{y}", r.nextYear!.name)}</strong></p>}
                {r.retainTo.length ? <SelectField label={L.retainTo} name="retainTo" options={sectionOpts(r.retainTo)} /> : r.nextYear ? <p className="text-sm">{L.retainTo}: <strong>{L.noNextClass.replace("{y}", r.nextYear.name)}</strong></p> : <p className="text-sm">{L.noNextYear}</p>}
              </div>
              <p className="mt-5 text-sm text-muted-foreground">{L.confirmBody}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input type="checkbox" name="reviewed" required className="size-4 accent-[var(--primary)]" /> {L.confirmCheck}
                </label>
                <SubmitButton pendingLabel={t.common.saving}>{L.confirm}</SubmitButton>
              </div>
            </Panel>
          )}
        </ActionForm>
      )}
    </>
  );
}
