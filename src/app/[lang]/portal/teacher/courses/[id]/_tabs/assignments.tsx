import Link from "next/link";
import { count, desc, eq, inArray } from "drizzle-orm";
import { CalendarClock, ChevronRight, Plus } from "lucide-react";
import { FormDialog } from "@/components/portal/forms";
import { EmptyState, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { formatDateTime } from "@/i18n";
import { rosterForSection, type CourseInfo } from "@/lib/access";
import { saveAssignmentAction } from "@/server/teacher";
import { AssignmentFields } from "./assignment-fields";
import type { Ctx } from "./types";

export async function AssignmentsTab({ ctx: { t, locale, p, now }, course }: { ctx: Ctx; course: CourseInfo }) {
  const [assignments, roster, assessments] = await Promise.all([
    db.select().from(schema.assignment).where(eq(schema.assignment.courseId, course.id)).orderBy(desc(schema.assignment.createdAt)),
    rosterForSection(course.sectionId),
    db.select({ id: schema.assessment.id, name: schema.assessment.name }).from(schema.assessment).where(eq(schema.assessment.courseId, course.id)),
  ]);
  const counts = assignments.length
    ? await db
        .select({ id: schema.submission.assignmentId, n: count() })
        .from(schema.submission)
        .where(inArray(schema.submission.assignmentId, assignments.map((a) => a.id)))
        .groupBy(schema.submission.assignmentId)
    : [];
  const by = new Map(counts.map((c) => [c.id, c.n]));
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <FormDialog wide title={t.teacher.newAssignment} action={saveAssignmentAction} submitLabel={t.common.create} pendingLabel={t.common.saving} trigger={<Button><Plus className="size-4" />{t.teacher.newAssignment}</Button>}>
          <AssignmentFields t={t} courseId={course.id} assessments={assessments} />
        </FormDialog>
      </div>
      {assignments.length === 0 ? <EmptyState title={t.portal.empty.assignments} /> : null}
      <div className="grid gap-3">
        {assignments.map((a) => {
          const n = by.get(a.id) ?? 0;
          const pct = roster.length ? Math.round((n / roster.length) * 100) : 0;
          const past = a.dueAt && a.dueAt.getTime() < now;
          return (
            <Link
              key={a.id}
              href={p(`/teacher/courses/${course.id}/assignments/${a.id}`)}
              className="card-sacred group flex flex-wrap items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="min-w-0 flex-1">
                <p className="font-heading text-lg font-semibold">{a.title}</p>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarClock className="size-3.5" /> {a.dueAt ? formatDateTime(locale, a.dueAt) : "-"}
                  {past ? <Pill tone="red">{t.student.overdue}</Pill> : null}
                  {!a.published ? <Pill>{t.common.draft}</Pill> : null}
                </p>
              </div>
              <div className="w-40">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">{t.teacher.submissions}</span>
                  <span className="font-medium tabular-nums">
                    {n}/{roster.length}
                  </span>
                </div>
                <div className="mt-1 h-2 rounded-[4px] bg-muted">
                  <div className="h-full rounded-[4px] bg-primary" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <ChevronRight className="size-5 text-muted-foreground transition group-hover:translate-x-1" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
