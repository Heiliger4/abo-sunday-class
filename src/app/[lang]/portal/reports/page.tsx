import Form from "next/form";
import Link from "next/link";
import { Download } from "lucide-react";
import { EmptyState, PageHeader, Panel } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectMenu } from "@/components/ui/select-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { reportsFor, runReport } from "@/domain/reports";
import { managedUnits } from "@/domain/targets";
import { pick } from "@/i18n";
import { getCurrentYear } from "@/lib/access";
import { portalPage } from "@/lib/page";
import { isStaff } from "@/lib/permissions";
import { getSiteSettings } from "@/lib/site";
import { cn } from "@/lib/utils";

const MAX = 200;

export default async function ReportsPage({ searchParams }: PageProps<"/[lang]/portal/reports">) {
  const { t, locale, user, p } = await portalPage(isStaff);
  const R = t.pillars.reports;
  const [sp, settings, year] = await Promise.all([searchParams, getSiteSettings(), getCurrentYear()]);
  const allowed = reportsFor(user);
  const view = allowed.find((r) => r === sp.view) ?? allowed[0];
  const date = (k: "from" | "to") => (typeof sp[k] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp[k] as string) ? (sp[k] as string) : undefined);
  const params = { from: date("from"), to: date("to"), unit: typeof sp.unit === "string" ? sp.unit : undefined };
  const report = await runReport(user, view, { t, locale, params, minResult: settings.promotionMinResult, minAttendance: settings.promotionMinAttendance });
  const q = new URLSearchParams({ ...Object.fromEntries(Object.entries(params).filter(([, v]) => v)), lang: locale } as Record<string, string>);
  const dated = view === "attendance" || view === "followup";
  const sections = view === "results" ? await managedUnits(user, ["section"]) : [];

  return (
    <>
      <PageHeader
        title={R.title}
        subtitle={R.subtitle}
        actions={
          <Button variant="outline" asChild>
            <a href={`/api/export/${view}?${q}`} download><Download className="size-4" /> {R.export}</a>
          </Button>
        }
      />
      <nav className="mb-5 flex flex-wrap gap-1.5" aria-label={R.title}>
        {allowed.map((r) => (
          <Link key={r} href={p(`/reports?view=${r}`)} aria-current={r === view ? "page" : undefined} className={cn("rounded-md border px-3 py-2 text-sm", r === view ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted")}>
            {R.names[r]}
          </Link>
        ))}
      </nav>
      {dated || sections.length ? (
        <Form action={p("/reports")} className="mb-4 flex flex-wrap items-end gap-2">
          <input type="hidden" name="view" value={view} />
          {dated ? (
            <>
              <label className="text-sm">{R.from}<Input type="date" name="from" defaultValue={params.from ?? year?.startDate} className="mt-1 w-40" /></label>
              <label className="text-sm">{R.to}<Input type="date" name="to" defaultValue={params.to ?? year?.endDate} className="mt-1 w-40" /></label>
            </>
          ) : (
            <SelectMenu name="unit" defaultValue={params.unit ?? ""} placeholder={t.common.all} options={sections.map((s) => ({ value: s.id, label: pick(locale, s.name, s.nameAm) }))} submitOnChange className="sm:w-64" aria-label={t.academic.section} />
          )}
          <Button type="submit" variant="secondary">{t.common.filter}</Button>
        </Form>
      ) : null}
      {report.note ? <p className="mb-3 text-sm text-muted-foreground">{report.note}</p> : null}
      {report.rows.length === 0 ? (
        <EmptyState title={R.empty} />
      ) : (
        <Panel title={R.names[view]} bodyClassName="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">{report.columns.map((c) => <TableHead key={c}>{c}</TableHead>)}</TableRow>
            </TableHeader>
            <TableBody>
              {report.rows.slice(0, MAX).map((r, i) => {
                // The first text cell leads to the record behind the row.
                const linkAt = r.href ? r.cells.findIndex((x) => typeof x === "string" && x) : -1;
                return (
                  <TableRow key={i} className={r.flag ? "bg-gold/10" : undefined}>
                    {r.cells.map((v, j) => (
                      <TableCell key={j} className={cn(typeof v === "number" && "tabular-nums", "max-w-80 whitespace-normal")}>
                        {j === linkAt ? <Link href={p(r.href!)} className="font-medium underline decoration-gold/50 underline-offset-4 hover:text-primary">{v}</Link> : (v ?? "-")}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {report.rows.length > MAX ? <p className="p-4 text-sm text-muted-foreground">{R.showing.replace("{n}", String(MAX)).replace("{m}", String(report.rows.length))}</p> : null}
        </Panel>
      )}
    </>
  );
}
