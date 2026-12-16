import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { Download, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { ActionForm, ConfirmAction, FormDialog, SubmitButton } from "@/components/portal/forms";
import { PageHeader, Panel, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { formatDateTime } from "@/i18n";
import { rosterForSection } from "@/lib/access";
import { assessmentState } from "@/lib/marks";
import { portalPage, requireTeachingCourse } from "@/lib/page";
import { isCourseAdmin, isTeacher } from "@/lib/permissions";
import { deleteAssignmentAction, gradeSubmissionAction, saveAssignmentAction } from "@/server/teacher";
import { AssignmentFields } from "../../_tabs/assignment-fields";

export default async function AssignmentDetail({ params }: PageProps<"/[lang]/portal/teacher/courses/[id]/assignments/[aid]">) {
  const { t, locale, user, p } = await portalPage((u) => isTeacher(u) || isCourseAdmin(u));
  const { id, aid } = await params;
  const course = await requireTeachingCourse(user, id);
  if (!/^[0-9a-f-]{36}$/i.test(aid)) notFound();
  const [a] = await db
    .select()
    .from(schema.assignment)
    .where(and(eq(schema.assignment.id, aid), eq(schema.assignment.courseId, id)));
  if (!a) notFound();
  const [roster, subs, assessments] = await Promise.all([
    rosterForSection(course.sectionId),
    db.select().from(schema.submission).where(eq(schema.submission.assignmentId, aid)),
    db.select({ id: schema.assessment.id, name: schema.assessment.name }).from(schema.assessment).where(eq(schema.assessment.courseId, id)),
  ]);
  const published = a.assessmentId ? (await assessmentState(a.assessmentId)).published : false;
  const sub = new Map(subs.map((s) => [s.studentId, s]));
  const back = p(`/teacher/courses/${id}?tab=assignments`);
  return (
    <>
      <PageHeader
        back={{ href: back, label: t.teacher.assignments }}
        title={a.title}
        subtitle={`${t.teacher.due}: ${a.dueAt ? formatDateTime(locale, a.dueAt) : "-"} · ${t.teacher.maxScore}: ${Number(a.maxScore)}`}
        actions={
          <>
            <FormDialog wide title={t.common.edit} action={saveAssignmentAction} submitLabel={t.common.save} trigger={<Button variant="outline"><Pencil className="size-4" />{t.common.edit}</Button>}>
              <AssignmentFields t={t} courseId={id} a={a} assessments={assessments} />
            </FormDialog>
            <ConfirmAction action={deleteAssignmentAction} fields={{ id: a.id }} title={t.common.confirmDelete} description={a.title} confirmLabel={t.common.delete} cancelLabel={t.common.cancel} trigger={<Button variant="outline" className="text-destructive"><Trash2 className="size-4" /></Button>} />
          </>
        }
      />
      {a.instructions || a.resourceUrl || a.attachmentPath ? (
        <Panel className="mb-6">
          <p className="whitespace-pre-line">{a.instructions}</p>
          <div className="mt-3 flex flex-wrap gap-3 text-sm">
            {a.resourceUrl ? (
              <a href={a.resourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary underline dark:text-gold">
                <ExternalLink className="size-4" /> {t.teacher.resourceUrl}
              </a>
            ) : null}
            {a.attachmentPath ? (
              <a href={`/api/files/${a.attachmentPath}`} target="_blank" className="inline-flex items-center gap-1 text-primary underline dark:text-gold">
                <Download className="size-4" /> {a.attachmentName}
              </a>
            ) : null}
          </div>
        </Panel>
      ) : null}
      <Panel title={`${t.teacher.submissions} (${subs.length}/${roster.length})`} bodyClassName="p-0">
        <ul className="divide-y divide-border">
          {roster.map((s) => {
            const x = sub.get(s.id);
            const late = x && a.dueAt && x.submittedAt > a.dueAt;
            return (
              <li key={s.id} className="grid gap-3 px-5 py-4 lg:grid-cols-[1fr_1.2fr]">
                <div>
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {s.name}
                    {!x ? <Pill>{t.teacher.notSubmitted}</Pill> : x.gradedAt ? <Pill tone="green">{t.teacher.graded}</Pill> : <Pill tone="gold">{t.teacher.submitted}</Pill>}
                    {late ? <Pill tone="red">{t.teacher.late}</Pill> : null}
                  </p>
                  {x ? (
                    <>
                      <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(locale, x.submittedAt)}</p>
                      {x.text ? <p className="mt-2 rounded-lg bg-muted/50 p-3 text-sm whitespace-pre-line">{x.text}</p> : null}
                      {x.filePath ? (
                        <a href={`/api/files/${x.filePath}`} target="_blank" className="mt-2 inline-flex items-center gap-1 text-sm text-primary underline dark:text-gold">
                          <Download className="size-4" /> {x.fileName}
                        </a>
                      ) : null}
                    </>
                  ) : null}
                </div>
                <ActionForm action={gradeSubmissionAction} className="flex flex-wrap items-start gap-2">
                  <input type="hidden" name="assignmentId" value={a.id} />
                  <input type="hidden" name="studentId" value={s.id} />
                  <input
                    name="score"
                    type="number"
                    min={0}
                    max={Number(a.maxScore)}
                    step="0.25"
                    defaultValue={x?.score ? Number(x.score) : ""}
                    placeholder={`/ ${Number(a.maxScore)}`}
                    aria-label={t.common.score}
                    className="h-9 w-24 rounded-md border border-input bg-transparent px-2 text-right tabular-nums"
                  />
                  <textarea
                    name="feedback"
                    defaultValue={x?.feedback ?? ""}
                    placeholder={t.teacher.feedback}
                    rows={1}
                    className="min-h-9 flex-1 rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                  />
                  {published ? (
                    <input name="reason" placeholder={t.pillars.weights.reason} aria-label={t.pillars.weights.reason} className="h-9 w-full rounded-md border border-gold/60 bg-transparent px-3 text-sm" />
                  ) : null}
                  <SubmitButton size="sm" variant="secondary">
                    {t.teacher.grade}
                  </SubmitButton>
                </ActionForm>
              </li>
            );
          })}
        </ul>
      </Panel>
    </>
  );
}
