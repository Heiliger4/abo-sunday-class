import { REPORTS, runReport, toCsv, type ReportId } from "@/domain/reports";
import { getDictionary, hasLocale } from "@/i18n";
import { audit } from "@/lib/audit";
import { ActionError } from "@/lib/errors";
import { getCurrentUser } from "@/lib/session";
import { getSiteSettings } from "@/lib/site";

/** The same reports as on the page, as CSV. The same scope checks apply, and every export is logged. */
export async function GET(req: Request, ctx: RouteContext<"/api/export/[report]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { report } = await ctx.params;
  if (!(REPORTS as readonly string[]).includes(report)) return new Response("Not found", { status: 404 });
  const q = new URL(req.url).searchParams;
  const lang = q.get("lang");
  const locale = hasLocale(lang) ? lang : "en";
  const date = (k: string) => (/^\d{4}-\d{2}-\d{2}$/.test(q.get(k) ?? "") ? q.get(k)! : undefined);
  const s = await getSiteSettings();
  try {
    const data = await runReport(user, report as ReportId, {
      t: getDictionary(locale), locale, params: { from: date("from"), to: date("to"), unit: q.get("unit") ?? undefined }, minResult: s.promotionMinResult, minAttendance: s.promotionMinAttendance,
    });
    await audit({ actorId: user.id, action: "report.export", entity: "report", entityId: report, after: { rows: data.rows.length } });
    return new Response(toCsv(data), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${report}-${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (e) {
    if (e instanceof ActionError) return new Response("Forbidden", { status: 403 });
    throw e;
  }
}
