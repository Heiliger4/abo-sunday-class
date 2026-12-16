import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { AgendaList } from "@/components/portal/agenda-list";
import { EmptyState, PageHeader, Panel, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { agenda } from "@/domain/schedule";
import { unitMembers, workUnits } from "@/domain/targets";
import { addisToday, pick } from "@/i18n";
import { portalPage } from "@/lib/page";
import { PILLARS } from "@/lib/permissions";
import { displayName } from "@/lib/session";

/** Home for people whose work is in one or more areas. */
export default async function StaffHome() {
  const { t, locale, user, p } = await portalPage();
  const c = t.pillars;
  const units = await workUnits(user);
  const today = addisToday();
  const [sessions, sizes] = await Promise.all([agenda(units, today, today), Promise.all(units.map(async (u) => (await unitMembers(u)).length))]);
  return (
    <>
      <PageHeader title={`${t.portal.welcome}, ${displayName(locale, user).split(" ")[0]}`} subtitle={c.staff.title} />
      {units.length === 0 ? (
        <EmptyState title={c.staff.noAreas} />
      ) : (
        <div className="space-y-6">
          <Panel title={c.staff.todays} actions={<Button asChild><Link href={p("/attendance")}><CalendarCheck className="size-4" /> {c.attendance.take}</Link></Button>}>
            {sessions.length ? <AgendaList items={sessions} locale={locale} t={t} /> : <p className="text-sm text-muted-foreground">{c.attendance.nothingToday}</p>}
          </Panel>
          {PILLARS.filter((x) => units.some((u) => u.pillar === x)).map((x) => (
            <Panel key={x} title={c.pillar[x]}>
              <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {units.map((u, i) =>
                  u.pillar === x ? (
                    <li key={u.id}>
                      <Link href={p(`/units/${u.kind}/${u.id}`)} className="flex min-h-12 items-center justify-between gap-2 rounded-lg border border-border px-4 py-2 font-medium hover:border-gold hover:bg-muted/50">
                        <span className="truncate">{pick(locale, u.name, u.nameAm)}</span> <Pill tone="primary">{sizes[i]}</Pill>
                      </Link>
                    </li>
                  ) : null,
                )}
              </ul>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}
