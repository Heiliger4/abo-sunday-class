import Link from "next/link";
import { CalendarPlus, MapPin } from "lucide-react";
import { SelectField, TextField } from "@/components/portal/fields";
import { FormDialog, InlineAction } from "@/components/portal/forms";
import { PageHeader, Panel, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { addDays, agenda, type Occurrence } from "@/domain/schedule";
import { targetKey, workUnits } from "@/domain/targets";
import { addisToday, formatDate, pick, placeLabel } from "@/i18n";
import { portalPage } from "@/lib/page";
import { isStaff } from "@/lib/permissions";
import { addSessionAction, openSessionAction } from "@/server/pillars";

export default async function AttendanceHome() {
  const { t, locale, user, p } = await portalPage(isStaff);
  const c = t.pillars;
  const A = c.attendance;
  const today = addisToday();
  const units = await workUnits(user);
  const all = await agenda(units, addDays(today, -14), addDays(today, 7));
  const groups = [
    { title: A.today, rows: all.filter((o) => o.date === today), empty: A.nothingToday },
    { title: A.recent, rows: all.filter((o) => o.date < today).reverse(), empty: A.nothing },
    { title: A.week, rows: all.filter((o) => o.date > today), empty: A.nothing },
  ];

  const row = (o: Occurrence) => {
    const future = o.date > today;
    const label = o.recorded ? A.edit : A.take;
    return (
      <li key={`${o.sessionId ?? o.entryId}${o.date}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <span className="min-w-0">
          <span className="block font-medium">{pick(locale, o.unit.name, o.unit.nameAm)}</span>
          <span className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
            {o.date !== today ? <span>{formatDate(locale, o.date, { weekday: "short", day: "numeric", month: "short" })}</span> : null}
            {o.startTime ? <span className="tabular-nums">{o.startTime}{o.endTime ? `-${o.endTime}` : ""}</span> : null}
            {o.place ? <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {placeLabel(locale, o.place)}</span> : null}
          </span>
        </span>
        <span className="flex items-center gap-2">
          <Pill>{c.pillar[o.unit.pillar]}</Pill>
          {o.status === "cancelled" ? <Pill tone="red">{A.cancelled}</Pill> : o.recorded ? <Pill tone="green">{A.recorded.replace("{n}", String(o.recorded))}</Pill> : null}
          {o.sessionId ? (
            <Button size="sm" className="h-10 sm:h-9" variant={o.recorded || future || o.status === "cancelled" ? "outline" : "default"} asChild>
              <Link href={p(`/attendance/${o.sessionId}`)}>{future ? A.edit : label}</Link>
            </Button>
          ) : !future ? (
            <InlineAction action={openSessionAction} fields={{ entryId: o.entryId!, date: o.date }} variant="default" className="h-10 sm:h-9">{label}</InlineAction>
          ) : null}
        </span>
      </li>
    );
  };

  return (
    <>
      <PageHeader
        title={A.title}
        subtitle={A.subtitle}
        actions={
          units.length ? (
            <FormDialog title={A.extra} action={addSessionAction} submitLabel={t.common.create} trigger={<Button variant="outline"><CalendarPlus className="size-4" /> {A.extra}</Button>}>
              <SelectField label={c.unit} name="target" required options={units.map((u) => ({ value: targetKey(u), label: `${pick(locale, u.name, u.nameAm)} (${c.pillar[u.pillar]})` }))} />
              <TextField label={t.common.date} name="date" type="date" required defaultValue={today} />
              <div className="grid grid-cols-2 gap-3">
                <TextField label={c.units.from} name="startTime" type="time" />
                <TextField label={c.units.to} name="endTime" type="time" />
              </div>
              <TextField label={c.units.place} name="place" />
            </FormDialog>
          ) : null
        }
      />
      <div className="space-y-6">
        {groups.map((g) => (
          <Panel key={g.title} title={g.title} bodyClassName="py-1">
            {g.rows.length ? <ul className="divide-y divide-border">{g.rows.map(row)}</ul> : <p className="py-4 text-sm text-muted-foreground">{g.empty}</p>}
          </Panel>
        ))}
      </div>
    </>
  );
}
