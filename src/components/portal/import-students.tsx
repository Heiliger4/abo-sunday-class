"use client";
import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { ActionForm, SubmitButton } from "@/components/portal/forms";
import { Pill } from "@/components/portal/ui";
import { Textarea } from "@/components/ui/textarea";
import type { Dictionary } from "@/i18n";
import { checkImportAction, runImportAction } from "@/server/pillars";

const FIELDS = ["name", "nameAm", "birthDate", "gender", "phone", "guardianName", "guardianRelation", "guardianPhone"] as const;
/** Headers people are likely to use, in both languages. */
const ALIASES: Record<string, (typeof FIELDS)[number]> = {
  name: "name", fullname: "name", ስም: "name", ሙሉስም: "name",
  nameam: "nameAm", nameamharic: "nameAm", amharicname: "nameAm", ስምበአማርኛ: "nameAm",
  birthdate: "birthDate", dateofbirth: "birthDate", dob: "birthDate", የትውልድቀን: "birthDate",
  gender: "gender", sex: "gender", ጾታ: "gender",
  phone: "phone", ስልክ: "phone",
  guardianname: "guardianName", guardian: "guardianName", parent: "guardianName", አሳዳጊ: "guardianName", የአሳዳጊስም: "guardianName",
  guardianrelation: "guardianRelation", relation: "guardianRelation", ዝምድና: "guardianRelation",
  guardianphone: "guardianPhone", parentphone: "guardianPhone", የአሳዳጊስልክ: "guardianPhone",
};

/** CSV, semicolon CSV or cells pasted from Excel (tabs), with quoted values. */
function parseTable(text: string): Record<string, string>[] {
  const first = text.split(/\r?\n/, 1)[0] ?? "";
  const sep = first.includes("\t") ? "\t" : first.includes(";") && !first.includes(",") ? ";" : ",";
  const rows: string[][] = [[]];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === "") quoted = true;
    else if (ch === sep) { rows.at(-1)!.push(cell.trim()); cell = ""; }
    else if (ch === "\n") { rows.at(-1)!.push(cell.trim()); cell = ""; rows.push([]); }
    else if (ch !== "\r" && ch !== "﻿") cell += ch;
  }
  rows.at(-1)!.push(cell.trim());
  const [head, ...body] = rows;
  const keys = head.map((h) => ALIASES[h.toLowerCase().replace(/[\s_.'()-]/g, "")]);
  return body.filter((r) => r.some(Boolean)).map((r) => Object.fromEntries(keys.flatMap((k, i) => (k && r[i] ? [[k, r[i]]] : []))));
}

type Row = { raw: Record<string, string>; state: "ready" | "duplicate" | "problem"; detail: string };
type Login = { name: string; code: string; username: string; password: string };

export function ImportStudents({ L, S, saving }: { L: Dictionary["pillars"]["import"]; S: Dictionary["pillars"]["students"]; saving: string }) {
  const [text, setText] = useState("");
  const [rows, setRows] = useState<Row[] | null>(null);
  const [on, setOn] = useState<Set<number>>(new Set());
  const [logins, setLogins] = useState<Login[] | null>(null);
  const parsed = useMemo(() => parseTable(text), [text]);

  if (logins) {
    const cell = (v: string) => `"${(/^[=+\-@]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
    const csv = "﻿" + [[S.title, S.login, S.password], ...logins.map((l) => [l.name, l.username, l.password])].map((r) => r.map(cell).join(",")).join("\r\n");
    return (
      <div className="space-y-4">
        <p className="rounded-lg border border-gold bg-gold/10 p-4 font-medium">{L.keep}</p>
        <a
          href={`data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`}
          download="student-logins.csv"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground"
        >
          <Download className="size-4" /> {L.download}
        </a>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <tbody>
              {logins.map((l) => (
                <tr key={l.code} className="border-b last:border-0">
                  <td className="px-3 py-2 font-medium">{l.name}</td>
                  <td className="px-3 py-2 font-mono">{l.username}</td>
                  <td className="px-3 py-2 font-mono">{l.password}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
  if (rows) {
    const chosen = rows.filter((_, i) => on.has(i)).map((r) => r.raw);
    return (
      <ActionForm action={runImportAction} onSuccess={(s) => setLogins(s.data?.logins as Login[])} className="space-y-4">
        <input type="hidden" name="rows" value={JSON.stringify(chosen)} />
        <ul className="divide-y divide-border rounded-lg border">
          {rows.map((r, i) => (
            <li key={i} className="flex items-center gap-3 px-4 py-2.5 text-sm">
              <input
                type="checkbox"
                disabled={r.state === "problem"}
                checked={on.has(i)}
                aria-label={`${L.include}: ${r.raw.name ?? ""}`}
                onChange={() => setOn((prev) => { const n = new Set(prev); if (!n.delete(i)) n.add(i); return n; })}
                className="size-4 accent-[var(--primary)]"
              />
              <span className="min-w-0 flex-1">
                <span className="font-medium">{r.raw.name ?? "-"}</span> <span className="text-muted-foreground">{[r.raw.nameAm, r.raw.birthDate].filter(Boolean).join(" · ")}</span>
                {r.detail ? <span className="block text-xs text-muted-foreground">{r.detail}</span> : null}
              </span>
              <Pill tone={r.state === "ready" ? "green" : r.state === "problem" ? "red" : "gold"}>{L[r.state]}</Pill>
            </li>
          ))}
        </ul>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setRows(null)} className="rounded-md border px-4 py-2 text-sm hover:bg-muted">{L.paste}</button>
          {chosen.length ? <SubmitButton pendingLabel={saving}>{L.run.replace("{n}", String(chosen.length))}</SubmitButton> : null}
        </div>
      </ActionForm>
    );
  }
  return (
    <ActionForm
      action={checkImportAction}
      silent
      onSuccess={(s) => {
        const r = s.data?.result as Row[];
        setRows(r);
        setOn(new Set(r.flatMap((x, i) => (x.state === "ready" ? [i] : []))));
      }}
      className="space-y-4"
    >
      <p className="text-sm text-muted-foreground">{L.columns}</p>
      <code className="block overflow-x-auto rounded-md bg-muted p-3 text-xs">{FIELDS.join(",")}</code>
      <label className="block text-sm font-medium">
        {L.file}
        <input
          type="file"
          accept=".csv,.txt,.tsv,text/csv"
          className="mt-1.5 block w-full text-sm file:mr-3 file:rounded-md file:border file:bg-card file:px-3 file:py-2"
          onChange={(e) => void e.target.files?.[0]?.text().then(setText)}
        />
      </label>
      <label className="block text-sm font-medium">
        {L.paste}
        <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={10} className="mt-1.5 font-mono text-xs" />
      </label>
      <input type="hidden" name="rows" value={JSON.stringify(parsed)} />
      <div className="flex items-center justify-end gap-3">
        <span className="text-sm text-muted-foreground">{parsed.length > 200 ? L.tooMany : parsed.length ? S.total.replace("{n}", String(parsed.length)) : L.empty}</span>
        {parsed.length && parsed.length <= 200 ? <SubmitButton pendingLabel={saving}>{L.check}</SubmitButton> : null}
      </div>
    </ActionForm>
  );
}
