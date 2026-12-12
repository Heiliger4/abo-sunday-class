import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { CheckCircle2, Download, ExternalLink, Paperclip } from "lucide-react";
import { TextAreaField } from "@/components/portal/fields";
import { ActionForm, SubmitButton } from "@/components/portal/forms";
import { PageHeader, Panel, Pill } from "@/components/portal/ui";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { db, schema } from "@/db";
import { formatDateTime, pick } from "@/i18n";
import { portalPage, requireEnrolledCourse } from "@/lib/page";
import { submitAssignmentAction } from "@/server/student";

export default async function StudentAssignment({ params }: PageProps<"/[lang]/portal/student/assignments/[id]">) {
  const { t, locale, user, p, now } = await portalPage(["student"]);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [a] = await db
    .select()
    .from(schema.assignment)
    .where(and(eq(schema.assignment.id, id), eq(schema.assignment.published, true)));
  if (!a) notFound();
  const course = await requireEnrolledCourse(user, a.courseId);
  const [s] = await db
    .select()
    .from(schema.submission)
    .where(and(eq(schema.submission.assignmentId, id), eq(schema.submission.studentId, user.id)));
  const overdue = a.dueAt && a.dueAt.getTime() < now;
  const late = s && a.dueAt && s.submittedAt.getTime() > a.dueAt.getTime();

  return (
    <>
      <PageHeader
        back={{ href: p(`/student/courses/${course.id}`), label: pick(locale, course.subjectName, course.subjectNameAm) }}
        title={a.title}
        subtitle={`${t.teacher.due}: ${a.dueAt ? formatDateTime(locale, a.dueAt) : "-"} · ${t.teacher.maxScore}: ${Number(a.maxScore)}`}
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Panel title={t.teacher.instructions}>
          <p className="whitespace-pre-line leading-relaxed">{a.instructions || "-"}</p>
          {a.resourceUrl || a.attachmentPath ? (
            <div className="mt-4 flex flex-wrap gap-3 text-sm">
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
          ) : null}
        </Panel>

        <div className="space-y-6">
          {s?.gradedAt ? (
            <Panel title={t.student.yourScore} className="border-gold/40">
              <p className="font-heading text-5xl font-semibold text-gold-gradient">
                {Number(s.score)}
                <span className="text-2xl text-muted-foreground">/{Number(a.maxScore)}</span>
              </p>
              {s.feedback ? (
                <div className="mt-4 rounded-xl bg-muted/60 p-4">
                  <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{t.teacher.feedback}</p>
                  <p className="mt-1 whitespace-pre-line">{s.feedback}</p>
                </div>
              ) : null}
            </Panel>
          ) : null}

          <Panel
            title={s ? t.teacher.submitted : t.student.submitWork}
            actions={s ? <Pill tone={late ? "gold" : "green"}><CheckCircle2 className="size-3" />{late ? t.teacher.late : t.teacher.submitted}</Pill> : overdue ? <Pill tone="red">{t.student.overdue}</Pill> : null}
          >
            {s ? (
              <p className="mb-4 text-sm text-muted-foreground">
                {t.student.submittedOn}: {formatDateTime(locale, s.submittedAt)}
                {s.fileName ? (
                  <a href={`/api/files/${s.filePath}`} target="_blank" className="mt-2 flex items-center gap-1 text-primary underline dark:text-gold">
                    <Paperclip className="size-4" /> {s.fileName}
                  </a>
                ) : null}
              </p>
            ) : null}
            {s?.gradedAt ? (
              s.text ? <p className="rounded-xl bg-muted/60 p-4 whitespace-pre-line">{s.text}</p> : null
            ) : (
              <ActionForm action={submitAssignmentAction} className="space-y-4">
                <input type="hidden" name="assignmentId" value={a.id} />
                <TextAreaField label={t.student.yourAnswer} name="text" rows={8} defaultValue={s?.text ?? ""} maxLength={20000} />
                <div className="space-y-2">
                  <Label htmlFor="file">
                    {t.student.uploadFile} <span className="text-muted-foreground">({t.common.optional})</span>
                  </Label>
                  <Input id="file" name="file" type="file" className="cursor-pointer" />
                </div>
                <SubmitButton pendingLabel={t.common.saving} className="w-full">
                  {s ? t.student.resubmit : t.common.submit}
                </SubmitButton>
              </ActionForm>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
