import Link from "next/link";
import { ArrowDown, ArrowUp, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { TextField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog, InlineAction } from "@/components/portal/forms";
import { EmptyState, PageHeader, Panel, Pill } from "@/components/portal/ui";
import { ShowcaseImage } from "@/components/site/showcase-image";
import { Button } from "@/components/ui/button";
import { contentInventory, missingFor, servantGroups, type ShowcaseKind } from "@/domain/showcase";
import { pick, type Dictionary } from "@/i18n";
import { portalPage } from "@/lib/page";
import { canDraftContent } from "@/lib/permissions";
import { deleteServantGroupAction, moveServantAction, moveServantGroupAction, saveServantGroupAction } from "@/server/showcase";

type Row = { id: string; title: string; sub: string; image: string | null; status: "draft" | "published" | "archived"; featured: boolean; sample: boolean; missing: string[] };

export default async function ContentPage() {
  const { t, locale, user, p } = await portalPage(canDraftContent);
  const L = t.pillars.showcase;
  const [{ servants, events, albums, photos }, servantGroupRows] = await Promise.all([contentInventory(user), servantGroups()]);
  const groupName = new Map(servantGroupRows.map((g) => [g.id, pick(locale, g.name, g.nameAm)]));
  const missing = (kind: ShowcaseKind, v: Record<string, unknown>, n = 0) => missingFor(kind, v, n).missing.map((m) => L.missing[m]);
  const groups: { kind: ShowcaseKind; title: string; add: string; rows: Row[] }[] = [
    {
      kind: "servant", title: L.servants, add: L.newServant,
      rows: servants.map((s) => ({ id: s.id, title: pick(locale, s.name, s.nameAm), sub: pick(locale, s.role, s.roleAm), image: s.photo, status: s.status, featured: s.featured, sample: s.isSample, missing: missing("servant", s) })),
    },
    ...(user.grants.content
      ? [{
          kind: "event" as const, title: L.history, add: L.newEvent,
          rows: events.map((e) => ({ id: e.id, title: pick(locale, e.titleEn ?? e.titleAm, e.titleAm), sub: locale === "en" ? (e.dateLabelEn ?? e.dateLabel) : e.dateLabel, image: e.photo, status: e.status, featured: e.featured, sample: e.isSample, missing: missing("event", e) })),
        }]
      : []),
    {
      kind: "album", title: L.gallery, add: L.newAlbum,
      rows: albums.map((a) => {
        const mine = photos.filter((x) => x.albumId === a.id && x.status !== "archived");
        return { id: a.id, title: pick(locale, a.titleEn ?? a.titleAm, a.titleAm), sub: L.photos.replace("{n}", String(mine.length)), image: mine[0]?.image ?? null, status: a.status, featured: a.featured, sample: a.isSample, missing: missing("album", a, mine.filter((x) => x.consent && (!x.showsMinor || x.guardianConsent)).length) };
      }),
    },
  ];
  // The servants are listed as the website shows them: group by group.
  const servantSections = [...servantGroupRows.map((g) => ({ key: g.id, name: groupName.get(g.id)! })), { key: "other", name: L.otherServants }].map((x) => ({
    ...x,
    ids: new Set(servants.filter((s) => (s.groupId ?? "other") === x.key).map((s) => s.id)),
  }));
  return (
    <>
      <PageHeader title={L.desk} subtitle={L.deskHint} />
      {user.grants.content ? (
        <Panel
          className="mb-8"
          title={L.groups}
          hint={L.groupsHint}
          actions={
            <FormDialog title={L.newGroup} action={saveServantGroupAction} submitLabel={t.common.create} trigger={<Button size="sm" variant="outline"><Plus className="size-4" /> {L.newGroup}</Button>}>
              <GroupFields t={t} order={servantGroupRows.length + 1} />
            </FormDialog>
          }
        >
          <ol className="divide-y divide-border">
            {servantGroupRows.map((g, i) => {
              const name = groupName.get(g.id)!;
              return (
                <li key={g.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                  <span className="w-6 text-right text-sm text-muted-foreground tabular-nums">{i + 1}</span>
                  <span className="min-w-0 flex-1 font-medium">
                    {name} <span className="font-normal text-muted-foreground tabular-nums">({servants.filter((s) => s.groupId === g.id && s.status !== "archived").length})</span>
                  </span>
                  <span className="flex items-center">
                    {/* The first cannot go earlier, the last cannot go later; the gap keeps the rows aligned. */}
                    {i > 0 ? <InlineAction action={moveServantGroupAction} fields={{ id: g.id, by: "-1" }} variant="ghost" size="icon" title={L.moveUp}><ArrowUp className="size-4" /><span className="sr-only">{`${L.moveUp}: ${name}`}</span></InlineAction> : <span className="size-8" />}
                    {i < servantGroupRows.length - 1 ? <InlineAction action={moveServantGroupAction} fields={{ id: g.id, by: "1" }} variant="ghost" size="icon" title={L.moveDown}><ArrowDown className="size-4" /><span className="sr-only">{`${L.moveDown}: ${name}`}</span></InlineAction> : <span className="size-8" />}
                    <FormDialog title={`${t.common.edit}: ${name}`} action={saveServantGroupAction} submitLabel={t.common.save} trigger={<Button variant="ghost" size="icon" aria-label={`${t.common.edit}: ${name}`}><Pencil className="size-4" /></Button>}>
                      <GroupFields t={t} v={g} order={g.sortOrder} />
                    </FormDialog>
                    {user.grants.main ? (
                      <ConfirmAction action={deleteServantGroupAction} fields={{ id: g.id }} title={`${t.common.delete}: ${name}`} description={L.deleteGroupBody} confirmLabel={t.common.delete} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="icon" aria-label={`${t.common.delete}: ${name}`}><Trash2 className="size-4 text-destructive" /></Button>} />
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ol>
        </Panel>
      ) : null}
      <div className="space-y-8">
        {groups.map((g) => (
          <Panel key={g.kind} title={g.title} bodyClassName="p-0" actions={<Button size="sm" asChild><Link href={p(`/content/${g.kind}/new`)}><Plus className="size-4" /> {g.add}</Link></Button>}>
            {g.rows.length === 0 ? <div className="p-5"><EmptyState title={L.nothingYet} /></div> : null}
            {g.kind === "servant"
              ? servantSections.map((sec) => {
                  const mine = g.rows.filter((r) => r.status !== "archived" && sec.ids.has(r.id));
                  return mine.length ? (
                    <section key={sec.key}>
                      <h3 className="border-y border-border bg-muted/50 px-5 py-2 font-semibold first:border-t-0">{sec.name}</h3>
                      <ul className="divide-y divide-border">
                        {mine.map((r, i) => (
                          <li key={r.id} className="flex items-center">
                            <ItemLink r={r} href={p(`/content/servant/${r.id}`)} t={t} />
                            {user.grants.content ? (
                              <span className="flex shrink-0 items-center pr-2 sm:pr-3">
                                {i > 0 ? <InlineAction action={moveServantAction} fields={{ id: r.id, by: "-1" }} variant="ghost" size="icon" title={L.moveUp}><ArrowUp className="size-4" /><span className="sr-only">{`${L.moveUp}: ${r.title}`}</span></InlineAction> : <span className="size-8" />}
                                {i < mine.length - 1 ? <InlineAction action={moveServantAction} fields={{ id: r.id, by: "1" }} variant="ghost" size="icon" title={L.moveDown}><ArrowDown className="size-4" /><span className="sr-only">{`${L.moveDown}: ${r.title}`}</span></InlineAction> : <span className="size-8" />}
                              </span>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    </section>
                  ) : null;
                })
              : null}
            <ul className="divide-y divide-border">
              {(g.kind === "servant" ? g.rows.filter((r) => r.status === "archived") : [...g.rows].sort((a, b) => Number(a.status === "archived") - Number(b.status === "archived"))).map((r) => (
                <li key={r.id}>
                  <ItemLink r={r} href={p(`/content/${g.kind}/${r.id}`)} t={t} />
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </>
  );
}

function GroupFields({ t, v, order }: { t: Dictionary; v?: { id: string; name: string; nameAm: string | null; sortOrder: number }; order: number }) {
  return (
    <>
      <input type="hidden" name="id" value={v?.id ?? ""} />
      <TextField label={`${t.common.name} (${t.common.amharic})`} name="nameAm" lang="am" defaultValue={v?.nameAm ?? ""} />
      <TextField label={`${t.common.name} (${t.common.english})`} name="name" required defaultValue={v?.name} />
      <input type="hidden" name="sortOrder" value={order} />
    </>
  );
}

function ItemLink({ r, href, t }: { r: Row; href: string; t: Dictionary }) {
  const L = t.pillars.showcase;
  return (
    <Link href={href} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5 hover:bg-muted/50">
      {r.image ? <ShowcaseImage src={r.image} alt="" className="size-12 shrink-0 rounded-md" /> : <span className="size-12 shrink-0 rounded-md bg-muted max-sm:hidden" />}
      <span className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 font-medium"><span className="min-w-0 sm:truncate">{r.title}</span> {r.featured ? <Star className="size-3.5 shrink-0 fill-gold text-gold" aria-label={L.featured} /> : null}</span>
        <span className="block truncate text-sm text-muted-foreground">{r.sub}</span>
        {r.missing.length ? <span className="block text-xs text-muted-foreground">{t.pillars.reports.missing}: {r.missing.join(", ")}</span> : null}
      </span>
      <span className="flex gap-1">
        {r.sample ? <Pill>{L.sample}</Pill> : null}
        <Pill tone={r.status === "published" ? "green" : r.status === "draft" ? "gold" : "muted"}>{L.status[r.status]}</Pill>
      </span>
      </span>
    </Link>
  );
}
