import Form from "next/form";
import Link from "next/link";
import { FileUp, Search, Users } from "lucide-react";
import { RegisterStudent } from "@/components/portal/student-forms";
import { EmptyState, PageHeader, Pagination, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectMenu } from "@/components/ui/select-menu";
import { canRegister, searchStudents, type StudentFilter } from "@/domain/people";
import { managedUnits, type Kind } from "@/domain/targets";
import { pick } from "@/i18n";
import { commonLabels } from "@/lib/form-labels";
import { portalPage } from "@/lib/page";
import { hasAny, isPillarAdmin, isStaff } from "@/lib/permissions";

const SIZE = 20;

export default async function StudentsPage({ searchParams }: PageProps<"/[lang]/portal/students">) {
  const { t, locale, user, p } = await portalPage(isStaff);
  const c = t.pillars;
  const L = c.students;
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).trim().slice(0, 80) : "");
  const uuid = (k: string) => (/^[0-9a-f-]{36}$/i.test(get(k)) ? get(k) : "");
  const page = Math.max(1, Number.parseInt(get("page") || "1", 10) || 1);
  const g = user.grants;
  const missingOptions = (["course", "hymn", "abinet", "department"] as const).filter((m) => (m === "department" ? g.main : hasAny(g[m])));
  const filter = {
    q: get("q"),
    status: sp.status === undefined ? "active" : ["active", "inactive", "graduated", "transferred_out"].includes(get("status")) ? get("status") : "",
    sectionId: uuid("sectionId"),
    hymnGroupId: uuid("hymnGroupId"),
    abinetLevelId: uuid("abinetLevelId"),
    departmentId: uuid("departmentId"),
    missing: missingOptions.find((m) => m === get("missing")),
  } satisfies StudentFilter;
  const [{ rows, total }, units] = await Promise.all([searchStudents(user, filter, page, SIZE), isPillarAdmin(user) ? managedUnits(user, ["section", "hymn", "abinet", "department"]) : []]);
  const of = (kind: Kind) => units.filter((u) => u.kind === kind).map((u) => ({ value: u.id, label: pick(locale, u.name, u.nameAm) }));
  const menus = [
    { name: "sectionId", label: c.kind.section, options: of("section") },
    { name: "hymnGroupId", label: c.kind.hymn, options: of("hymn") },
    { name: "abinetLevelId", label: c.kind.abinet, options: of("abinet") },
    { name: "departmentId", label: c.kind.department, options: of("department") },
  ] as const;
  const href = (n: number) => `${p("/students")}?${new URLSearchParams({ ...Object.fromEntries(Object.entries(filter).map(([k, v]) => [k, v ?? ""])), page: String(n) })}`;

  return (
    <>
      <PageHeader
        title={L.title}
        subtitle={isPillarAdmin(user) ? L.subtitle : L.mine}
        actions={
          canRegister(user) ? (
            <>
              <Button variant="outline" asChild>
                <Link href={p("/students/import")}>
                  <FileUp className="size-4" /> {L.import}
                </Link>
              </Button>
              <RegisterStudent L={L} C={commonLabels(t)} sections={of("section")} profileBase={p("/students")} />
            </>
          ) : null
        }
      />
      <Form action={p("/students")} className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <div className="relative col-span-2 min-w-56 flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={filter.q} placeholder={L.searchHint} aria-label={L.searchHint} className="pl-9" />
        </div>
        <SelectMenu name="status" defaultValue={filter.status} placeholder={t.common.all} options={Object.entries(L.status).map(([value, label]) => ({ value, label }))} className="sm:w-36" aria-label={t.common.status} />
        {menus.map((m) => (m.options.length ? <SelectMenu key={m.name} name={m.name} defaultValue={filter[m.name]} placeholder={m.label} options={m.options} className="sm:w-44" aria-label={m.label} /> : null))}
        {missingOptions.length ? (
          <SelectMenu name="missing" defaultValue={filter.missing ?? ""} placeholder={L.anyPlacement} options={missingOptions.map((m) => ({ value: m, label: L.missing[m] }))} className="sm:w-44" aria-label={L.anyPlacement} />
        ) : null}
        <Button type="submit" variant="secondary">
          {t.common.filter}
        </Button>
      </Form>
      <p className="mb-2 text-sm text-muted-foreground">{L.total.replace("{n}", String(total))}</p>
      {rows.length === 0 ? (
        <EmptyState title={L.empty} icon={<Users className="size-8" />} />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          {rows.map((s) => (
            <li key={s.id}>
              <Link href={p(`/students/${s.id}`)} className="flex min-h-14 items-center justify-between gap-3 px-5 py-2.5 hover:bg-muted/50">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{pick(locale, s.name, s.nameAm)}</span>
                  <span className="font-mono text-xs text-muted-foreground">{s.code}</span>
                </span>
                {s.status !== "active" ? <Pill>{L.status[s.status]}</Pill> : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={page} pageCount={Math.ceil(total / SIZE)} hrefFor={href} labels={{ previous: t.common.previous, next: t.common.next, page: t.common.page, of: t.common.of }} />
    </>
  );
}
