import Form from "next/form";
import { count, desc, eq, ilike } from "drizzle-orm";
import { PageHeader, Pagination } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { db, schema } from "@/db";
import { formatDateTime } from "@/i18n";
import { portalPage } from "@/lib/page";

const PAGE = 40;

export default async function AuditPage({ searchParams }: PageProps<"/[lang]/portal/admin/audit">) {
  const { t, locale, p } = await portalPage(["admin"]);
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const page = Math.max(1, Number.parseInt(String(sp.page ?? "1"), 10) || 1);
  const where = q ? ilike(schema.auditLog.action, `%${q.replace(/[%_]/g, "\\$&")}%`) : undefined;
  const [rows, [{ n }]] = await Promise.all([
    db
      .select({ a: schema.auditLog, actor: schema.user.name })
      .from(schema.auditLog)
      .leftJoin(schema.user, eq(schema.user.id, schema.auditLog.actorId))
      .where(where)
      .orderBy(desc(schema.auditLog.createdAt))
      .limit(PAGE)
      .offset((page - 1) * PAGE),
    db.select({ n: count() }).from(schema.auditLog).where(where),
  ]);
  const short = (v: unknown) => (v == null ? "" : JSON.stringify(v).slice(0, 160));
  return (
    <>
      <PageHeader title={t.audit.title} subtitle={t.audit.subtitle} />
      <Form action={p("/admin/audit")} className="mb-4 flex max-w-md gap-2">
        <Input name="q" defaultValue={q} placeholder="mark. / grades.publish / user." />
        <Button type="submit" variant="secondary">
          {t.common.filter}
        </Button>
      </Form>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>{t.audit.when}</TableHead>
              <TableHead>{t.audit.actor}</TableHead>
              <TableHead>{t.audit.action}</TableHead>
              <TableHead>{t.audit.entity}</TableHead>
              <TableHead>Before → After</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map(({ a, actor }) => (
              <TableRow key={a.id}>
                <TableCell className="text-xs whitespace-nowrap text-muted-foreground">{formatDateTime(locale, a.createdAt)}</TableCell>
                <TableCell className="text-sm">{actor ?? "-"}</TableCell>
                <TableCell>
                  <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{a.action}</code>
                </TableCell>
                <TableCell className="text-xs text-muted-foreground">{a.entity}</TableCell>
                <TableCell className="max-w-md font-mono text-[11px] text-muted-foreground">
                  {short(a.before)}
                  {a.before != null && a.after != null ? " → " : ""}
                  {short(a.after)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Pagination
        page={page}
        pageCount={Math.max(1, Math.ceil(n / PAGE))}
        hrefFor={(x) => `${p("/admin/audit")}?${new URLSearchParams({ ...(q && { q }), page: String(x) })}`}
        labels={{ previous: t.common.previous, next: t.common.next, page: t.common.page, of: t.common.of }}
      />
    </>
  );
}
