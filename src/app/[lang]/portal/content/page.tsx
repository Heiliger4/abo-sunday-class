import Link from "next/link";
import { Pencil, Plus, Star, Trash2 } from "lucide-react";
import { TextField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog } from "@/components/portal/forms";
import { EmptyState, PageHeader, Panel, Pill } from "@/components/portal/ui";
import { ShowcaseImage } from "@/components/site/showcase-image";
import { Button } from "@/components/ui/button";
import { contentInventory, missingFor, servantGroups, type ShowcaseKind } from "@/domain/showcase";
import { pick, type Dictionary } from "@/i18n";
import { portalPage } from "@/lib/page";
import { canDraftContent } from "@/lib/permissions";
import { deleteServantGroupAction, saveServantGroupAction } from "@/server/showcase";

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
      rows: servants.map((s) => ({ id: s.id, title: pick(locale, s.name, s.nameAm), sub: [s.groupId ? groupName.get(s.groupId) : null, pick(locale, s.role, s.roleAm)].filter(Boolean).join(" · "), image: s.photo, status: s.status, featured: s.featured, sample: s.isSample, missing: missing("servant", s) })),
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
  return (
    <>
      <PageHeader title={L.desk} subtitle={L.deskHint} />
      {user.grants.content ? (
        <Panel
          className="mb-8"
          title={L.groups}
          actions={
            <FormDialog title={L.newGroup} action={saveServantGroupAction} submitLabel={t.common.create} trigger={<Button size="sm" variant="outline"><Plus className="size-4" /> {L.newGroup}</Button>}>
              <GroupFields t={t} order={servantGroupRows.length + 1} />
            </FormDialog>
          }
        >
          <ul className="flex flex-wrap gap-2">
            {servantGroupRows.map((g) => (
              <li key={g.id} className="flex items-center gap-1 rounded-md border border-border bg-card pl-3 text-sm font-medium">
                {groupName.get(g.id)} <span className="text-muted-foreground tabular-nums">({servants.filter((s) => s.groupId === g.id && s.status !== "archived").length})</span>
                <FormDialog title={`${t.common.edit}: ${groupName.get(g.id)}`} action={saveServantGroupAction} submitLabel={t.common.save} trigger={<Button variant="ghost" size="icon" aria-label={`${t.common.edit}: ${g.name}`}><Pencil className="size-3.5" /></Button>}>
                  <GroupFields t={t} v={g} />
                </FormDialog>
                {user.grants.main ? (
                  <ConfirmAction action={deleteServantGroupAction} fields={{ id: g.id }} title={`${t.common.delete}: ${groupName.get(g.id)}`} description={L.deleteGroupBody} confirmLabel={t.common.delete} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="icon" aria-label={`${t.common.delete}: ${g.name}`}><Trash2 className="size-3.5 text-destructive" /></Button>} />
                ) : null}
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
      <div className="space-y-8">
        {groups.map((g) => (
          <Panel key={g.kind} title={g.title} bodyClassName="p-0" actions={<Button size="sm" asChild><Link href={p(`/content/${g.kind}/new`)}><Plus className="size-4" /> {g.add}</Link></Button>}>
            {g.rows.length === 0 ? <div className="p-5"><EmptyState title={L.nothingYet} /></div> : null}
            <ul className="divide-y divide-border">
              {[...g.rows].sort((a, b) => Number(a.status === "archived") - Number(b.status === "archived")).map((r) => (
                <li key={r.id}>
                  <Link href={p(`/content/${g.kind}/${r.id}`)} className="flex items-center gap-4 px-5 py-3 hover:bg-muted/50">
                    {r.image ? <ShowcaseImage src={r.image} alt="" className="size-12 shrink-0 rounded-md" /> : <span className="size-12 shrink-0 rounded-md bg-muted" />}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 truncate font-medium">{r.title} {r.featured ? <Star className="size-3.5 fill-gold text-gold" aria-label={L.featured} /> : null}</span>
                      <span className="block truncate text-sm text-muted-foreground">{r.sub}</span>
                      {r.missing.length ? <span className="block text-xs text-muted-foreground">{t.pillars.reports.missing}: {r.missing.join(", ")}</span> : null}
                    </span>
                    {r.sample ? <Pill>{L.sample}</Pill> : null}
                    <Pill tone={r.status === "published" ? "green" : r.status === "draft" ? "gold" : "muted"}>{L.status[r.status]}</Pill>
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </>
  );
}

function GroupFields({ t, v, order }: { t: Dictionary; v?: { id: string; name: string; nameAm: string | null; sortOrder: number }; order?: number }) {
  return (
    <>
      <input type="hidden" name="id" value={v?.id ?? ""} />
      <TextField label={`${t.common.name} (${t.common.amharic})`} name="nameAm" lang="am" defaultValue={v?.nameAm ?? ""} />
      <TextField label={`${t.common.name} (${t.common.english})`} name="name" required defaultValue={v?.name} />
      <TextField label={t.pillars.showcase.sortOrder} name="sortOrder" type="number" min={0} max={999} defaultValue={v?.sortOrder ?? order} />
    </>
  );
}
