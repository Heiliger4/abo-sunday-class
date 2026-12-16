import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, count, eq } from "drizzle-orm";
import { Archive, ArchiveRestore, Pencil, Plus } from "lucide-react";
import { ConfirmAction, FormDialog, InlineAction } from "@/components/portal/forms";
import { EmptyState, PageHeader, Pill } from "@/components/portal/ui";
import { UnitFields } from "@/components/portal/unit-fields";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { pick } from "@/i18n";
import { portalPage } from "@/lib/page";
import { hasAny, inScope, type Actor } from "@/lib/permissions";
import { archiveUnitAction, saveUnitAction } from "@/server/pillars";

const PILLAR = ["hymn", "abinet", "department"] as const;
type P3 = (typeof PILLAR)[number];
const gate = (u: Actor) => PILLAR.some((x) => hasAny(u.grants[x]));

/** The groups of one pillar: hymn groups, Abinet levels or departments. */
export default async function PillarPage({ params, searchParams }: PageProps<"/[lang]/portal/pillar/[pillar]">) {
  const { t, locale, user, p } = await portalPage(gate);
  const pillar = (await params).pillar as P3;
  if (!PILLAR.includes(pillar) || !hasAny(user.grants[pillar])) notFound();
  const archivedToo = (await searchParams).archived === "1";
  const c = t.pillars;
  const U = c.units;
  const scope = user.grants[pillar];
  const [rows, counts] = await {
    hymn: () =>
      Promise.all([
        db.select().from(schema.hymnGroup).orderBy(asc(schema.hymnGroup.sortOrder), asc(schema.hymnGroup.name)),
        db.select({ id: schema.hymnMembership.hymnGroupId, n: count() }).from(schema.hymnMembership).where(eq(schema.hymnMembership.status, "active")).groupBy(schema.hymnMembership.hymnGroupId),
      ]),
    abinet: () =>
      Promise.all([
        db.select().from(schema.abinetLevel).orderBy(asc(schema.abinetLevel.sortOrder), asc(schema.abinetLevel.name)),
        db.select({ id: schema.abinetPlacement.abinetLevelId, n: count() }).from(schema.abinetPlacement).where(eq(schema.abinetPlacement.status, "active")).groupBy(schema.abinetPlacement.abinetLevelId),
      ]),
    department: () =>
      Promise.all([
        db.select().from(schema.serviceDepartment).orderBy(asc(schema.serviceDepartment.sortOrder), asc(schema.serviceDepartment.name)),
        db.select({ id: schema.departmentMembership.departmentId, n: count() }).from(schema.departmentMembership).where(eq(schema.departmentMembership.status, "active")).groupBy(schema.departmentMembership.departmentId),
      ]),
  }[pillar]();
  const n = new Map(counts.map((x) => [x.id, x.n]));
  const mine = rows.filter((r) => inScope(scope, r.id));
  const shown = mine.filter((r) => archivedToo || r.status === "active");
  const canAdd = pillar === "department" ? user.grants.main : scope === "all";
  const canArchive = pillar !== "department" || user.grants.main;
  const newLabel = { hymn: U.newHymn, abinet: U.newAbinet, department: U.newDepartment }[pillar];

  return (
    <>
      <PageHeader
        title={c.nav[pillar]}
        actions={
          canAdd ? (
            <FormDialog title={newLabel} action={saveUnitAction} submitLabel={t.common.create} trigger={<Button><Plus className="size-4" /> {newLabel}</Button>}>
              <UnitFields t={t} kind={pillar} order={rows.length + 1} />
            </FormDialog>
          ) : null
        }
      />
      {shown.length === 0 ? <EmptyState title={U.noUnits[pillar]} /> : null}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((r) => (
          <article key={r.id} className="card-sacred flex flex-col rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-heading text-xl font-semibold">{pick(locale, r.name, r.nameAm)}</h2>
                {"category" in r ? <p className="text-sm text-muted-foreground">{U.categories[r.category as "youth"]}</p> : null}
              </div>
              {r.status === "archived" ? <Pill>{U.archived}</Pill> : <Pill tone="primary">{n.get(r.id) ?? 0} {U.students}</Pill>}
            </div>
            {r.description || r.descriptionAm ? <p className="mt-2 text-sm text-muted-foreground">{pick(locale, r.description ?? r.descriptionAm, r.descriptionAm)}</p> : null}
            <div className="mt-auto flex items-center justify-between pt-4">
              <Button variant="secondary" size="sm" asChild>
                <Link href={p(`/units/${pillar}/${r.id}`)}>{U.open}</Link>
              </Button>
              <span className="flex">
                <FormDialog title={`${t.common.edit}: ${r.name}`} action={saveUnitAction} submitLabel={t.common.save} trigger={<Button variant="ghost" size="icon" aria-label={t.common.edit}><Pencil className="size-4" /></Button>}>
                  <UnitFields t={t} kind={pillar} v={r} />
                </FormDialog>
                {!canArchive ? null : r.status === "active" ? (
                  <ConfirmAction
                    action={archiveUnitAction}
                    fields={{ target: `${pillar}:${r.id}`, archived: "true" }}
                    title={`${U.archive}: ${pick(locale, r.name, r.nameAm)}`}
                    description={U.archiveBody}
                    confirmLabel={U.archive}
                    cancelLabel={t.common.cancel}
                    trigger={<Button variant="ghost" size="icon" aria-label={U.archive}><Archive className="size-4" /></Button>}
                  />
                ) : (
                  <InlineAction action={archiveUnitAction} fields={{ target: `${pillar}:${r.id}`, archived: "false" }} variant="ghost">
                    <ArchiveRestore className="size-4" /> {U.restore}
                  </InlineAction>
                )}
              </span>
            </div>
          </article>
        ))}
      </div>
      {mine.some((r) => r.status === "archived") && !archivedToo ? (
        <Link href={`${p(`/pillar/${pillar}`)}?archived=1`} className="mt-6 inline-block text-sm text-muted-foreground underline">
          {U.showArchived}
        </Link>
      ) : null}
    </>
  );
}
