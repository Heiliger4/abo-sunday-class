import { EmptyState } from "@/components/portal/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { rosterForSection, type CourseInfo } from "@/lib/access";
import type { Ctx } from "./types";

export async function RosterTab({ ctx: { t }, course }: { ctx: Ctx; course: CourseInfo }) {
  const roster = await rosterForSection(course.sectionId);
  if (!roster.length) return <EmptyState title={t.common.noResults} />;
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="w-12">#</TableHead>
            <TableHead>{t.common.name}</TableHead>
            <TableHead>{t.users.username}</TableHead>
            <TableHead>{t.users.phone}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {roster.map((s, i) => (
            <TableRow key={s.id}>
              <TableCell className="text-muted-foreground tabular-nums">{i + 1}</TableCell>
              <TableCell>
                <span className="font-medium">{s.name}</span>
                {s.nameAm ? <span className="block text-xs text-muted-foreground">{s.nameAm}</span> : null}
              </TableCell>
              <TableCell className="font-mono text-sm">@{s.username}</TableCell>
              <TableCell className="text-sm">{s.phone ?? "-"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
