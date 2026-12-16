"use client";
import { Search } from "lucide-react";
import { useState } from "react";
import { SelectMenu, type SelectOption } from "@/components/ui/select-menu";

export type ServantFacet = { id: string; text: string; standing: string; department: string; role: string; group: string };

/** Filters the server-rendered cards in place, so the whole list stays readable without JavaScript. */
export function ServantBrowser({ facets, cards, labels, standings, departments, roles, groups }: { facets: ServantFacet[]; cards: React.ReactNode[]; labels: { search: string; groups: string; standings: string; departments: string; roles: string; none: string }; standings: SelectOption[]; departments: SelectOption[]; roles: SelectOption[]; /** in the order of the page */ groups: SelectOption[] }) {
  const [q, setQ] = useState("");
  const [f, setF] = useState({ group: "", standing: "", department: "", role: "" });
  const needle = q.trim().toLowerCase();
  const shown = facets.map((x) => x.text.includes(needle) && (!f.group || x.group === f.group) && (!f.standing || x.standing === f.standing) && (!f.department || x.department === f.department) && (!f.role || x.role === f.role));
  const menu = (key: keyof typeof f, label: string, options: SelectOption[]) =>
    options.length > 1 ? <SelectMenu value={f[key]} onValueChange={(v) => setF((p) => ({ ...p, [key]: v }))} placeholder={label} options={options} aria-label={label} size="lg" className="sm:w-52" /> : null;
  return (
    <>
      <search className="mb-12 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <label className="relative flex-1 sm:min-w-64">
          <span className="sr-only">{labels.search}</span>
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={labels.search} className="h-11 w-full rounded-md border border-input bg-card pr-3 pl-9 outline-none focus-visible:border-gold focus-visible:ring-[3px] focus-visible:ring-gold/30" />
        </label>
        {menu("group", labels.groups, groups)}
        {menu("standing", labels.standings, standings)}
        {menu("department", labels.departments, departments)}
        {menu("role", labels.roles, roles)}
      </search>
      <div className="space-y-16 sm:space-y-20">
        {groups.map((g) => {
          const mine = facets.map((x, i) => i).filter((i) => facets[i].group === g.value);
          return (
            <section key={g.value} hidden={!mine.some((i) => shown[i])} aria-labelledby={`group-${g.value}`}>
              <h2 id={`group-${g.value}`} className="mb-8 flex items-center gap-5 font-heading text-3xl font-semibold sm:mb-10 sm:text-4xl">
                {g.label}
                <span className="h-px flex-1 bg-gradient-to-r from-gold to-transparent" aria-hidden />
              </h2>
              <ul className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
                {mine.map((i) => (
                  <li key={facets[i].id} hidden={!shown[i]}>{cards[i]}</li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <p role="status" className="mt-8 text-center text-muted-foreground">{shown.some(Boolean) ? "" : labels.none}</p>
    </>
  );
}
