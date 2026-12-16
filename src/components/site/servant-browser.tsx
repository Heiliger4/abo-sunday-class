"use client";
import { Search } from "lucide-react";
import { useState } from "react";
import { SelectMenu, type SelectOption } from "@/components/ui/select-menu";

export type ServantFacet = { id: string; text: string; standing: string; department: string; role: string };

/** Filters the server-rendered cards in place, so the whole list stays readable without JavaScript. */
export function ServantBrowser({ facets, cards, labels, standings, departments, roles }: { facets: ServantFacet[]; cards: React.ReactNode[]; labels: { search: string; standings: string; departments: string; roles: string; none: string }; standings: SelectOption[]; departments: SelectOption[]; roles: SelectOption[] }) {
  const [q, setQ] = useState("");
  const [f, setF] = useState({ standing: "", department: "", role: "" });
  const needle = q.trim().toLowerCase();
  const shown = facets.map((x) => x.text.includes(needle) && (!f.standing || x.standing === f.standing) && (!f.department || x.department === f.department) && (!f.role || x.role === f.role));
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
        {menu("standing", labels.standings, standings)}
        {menu("department", labels.departments, departments)}
        {menu("role", labels.roles, roles)}
      </search>
      <ul className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
        {cards.map((c, i) => (
          <li key={facets[i].id} hidden={!shown[i]}>{c}</li>
        ))}
      </ul>
      <p role="status" className="text-center text-muted-foreground">{shown.some(Boolean) ? "" : labels.none}</p>
    </>
  );
}
