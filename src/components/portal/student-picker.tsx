"use client";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";

export function StudentPicker({
  students,
  searchLabel,
  name = "studentIds[]",
}: {
  students: { id: string; name: string; username: string | null; note?: string | null }[];
  searchLabel: string;
  name?: string;
}) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? students.filter((x) => x.name.toLowerCase().includes(s) || x.username?.includes(s)) : students;
  }, [q, students]);
  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={searchLabel} className="pl-9" />
      </div>
      <div className="max-h-72 space-y-1 overflow-y-auto rounded-lg border p-2">
        {list.map((s) => (
          <label key={s.id} className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 hover:bg-muted">
            <input
              type="checkbox"
              name={name}
              value={s.id}
              checked={picked.has(s.id)}
              onChange={(e) =>
                setPicked((prev) => {
                  const n = new Set(prev);
                  if (e.target.checked) n.add(s.id);
                  else n.delete(s.id);
                  return n;
                })
              }
              className="size-4 accent-[var(--primary)]"
            />
            <span className="flex-1 text-sm">
              {s.name} <span className="text-xs text-muted-foreground">@{s.username}</span>
            </span>
            {s.note ? <span className="text-xs text-muted-foreground">{s.note}</span> : null}
          </label>
        ))}
        {list.length === 0 ? <p className="p-3 text-center text-sm text-muted-foreground">-</p> : null}
      </div>
      <p className="text-xs text-muted-foreground">{picked.size} ✓</p>
    </div>
  );
}
