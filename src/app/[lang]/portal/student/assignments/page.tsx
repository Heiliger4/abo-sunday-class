import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";
import { EmptyState, PageHeader, Pill } from "@/components/portal/ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime, pick } from "@/i18n";
import { portalPage } from "@/lib/page";
import { studentOverview } from "@/lib/student-data";

export default async function StudentAssignments() {
  const { t, locale, user, p, now } = await portalPage(["student"]);
  const { assignments, subBy, courses } = await studentOverview(user.id);
  const course = new Map(courses.map((c) => [c.id, c]));
  // Open work first (soonest due), then everything already submitted.
  const rows = [...assignments].sort((a, b) => {
    const sa = subBy.has(a.id) ? 1 : 0;
    const sb = subBy.has(b.id) ? 1 : 0;
    if (sa !== sb) return sa - sb;
    return (a.dueAt?.getTime() ?? Infinity) - (b.dueAt?.getTime() ?? Infinity);
  });
  return (
    <>
      <PageHeader title={t.teacher.assignments} />
      {rows.length === 0 ? (
        <EmptyState title={t.portal.empty.assignments} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t.common.title}</TableHead>
                <TableHead className="hidden sm:table-cell">{t.portal.stats.courses}</TableHead>
                <TableHead>{t.teacher.due}</TableHead>
                <TableHead className="text-right">{t.common.status}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((a) => {
                const s = subBy.get(a.id);
                const c = course.get(a.courseId);
                const overdue = !s && a.dueAt && a.dueAt.getTime() < now;
                return (
                  <TableRow key={a.id}>
                    <TableCell>
                      <Link href={p(`/student/assignments/${a.id}`)} className="font-medium hover:text-primary hover:underline dark:hover:text-gold">
                        {a.title}
                      </Link>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">{pick(locale, c?.subjectName, c?.subjectNameAm)}</TableCell>
                    <TableCell className="text-sm whitespace-nowrap text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-3.5" />
                        {a.dueAt ? formatDateTime(locale, a.dueAt) : "-"}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {s?.gradedAt ? (
                        <Pill tone="green">{Number(s.score)}/{Number(a.maxScore)}</Pill>
                      ) : s ? (
                        <Pill tone="primary"><CheckCircle2 className="size-3" />{t.teacher.submitted}</Pill>
                      ) : overdue ? (
                        <Pill tone="red">{t.student.overdue}</Pill>
                      ) : (
                        <Pill tone="gold">{t.teacher.notSubmitted}</Pill>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
