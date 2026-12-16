import { Pill } from "@/components/portal/ui";
import type { Occurrence } from "@/domain/schedule";
import { formatDate, pick, type Dictionary, type Locale, placeLabel } from "@/i18n";

/** Sessions of all pillars in time order, grouped by day. */
export function AgendaList({ items, locale, t }: { items: Occurrence[]; locale: Locale; t: Dictionary }) {
  const days = [...new Set(items.map((o) => o.date))];
  const c = t.pillars;
  return (
    <ol className="space-y-4">
      {days.map((d) => (
        <li key={d}>
          <p className="mb-1.5 text-sm font-semibold text-primary dark:text-gold">{formatDate(locale, d, { weekday: "long", day: "numeric", month: "long" })}</p>
          <ul className="divide-y divide-border rounded-lg border border-border bg-card">
            {items.filter((o) => o.date === d).map((o) => (
              <li key={`${o.sessionId ?? o.entryId}`} className="flex items-center gap-3 px-4 py-2.5">
                <span className="w-24 shrink-0 text-sm font-medium tabular-nums">{o.startTime}{o.endTime ? `-${o.endTime}` : ""}</span>
                <span className={o.status === "cancelled" ? "min-w-0 flex-1 line-through opacity-60" : "min-w-0 flex-1"}>
                  <span className="block font-medium">{pick(locale, o.unit.name, o.unit.nameAm)}</span>
                  {o.place ? <span className="block text-sm text-muted-foreground">{placeLabel(locale, o.place)}</span> : null}
                </span>
                {o.status === "cancelled" ? <Pill tone="red">{c.attendance.cancelled}</Pill> : <Pill>{c.pillar[o.unit.pillar]}</Pill>}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}
