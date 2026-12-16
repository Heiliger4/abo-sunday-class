import Link from "next/link";
import { Plus, Star } from "lucide-react";
import { EmptyState, PageHeader, Panel, Pill } from "@/components/portal/ui";
import { ShowcaseImage } from "@/components/site/showcase-image";
import { Button } from "@/components/ui/button";
import { contentInventory, missingFor, type ShowcaseKind } from "@/domain/showcase";
import { pick } from "@/i18n";
import { portalPage } from "@/lib/page";
import { canDraftContent } from "@/lib/permissions";

type Row = { id: string; title: string; sub: string; image: string | null; status: "draft" | "published" | "archived"; featured: boolean; sample: boolean; missing: string[] };

export default async function ContentPage() {
  const { t, locale, user, p } = await portalPage(canDraftContent);
  const L = t.pillars.showcase;
  const { servants, events, albums, photos } = await contentInventory(user);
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
  return (
    <>
      <PageHeader title={L.desk} subtitle={L.deskHint} />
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
