import { and, desc, eq, inArray, isNull, or, type SQL } from "drizzle-orm";
import { CalendarDays, Megaphone, Pin, Plus, Trash2 } from "lucide-react";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog } from "@/components/portal/forms";
import { EmptyState, PageHeader, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { formatDate, formatDateTime, pick } from "@/i18n";
import { coursesForStudent, coursesForTeacher } from "@/lib/access";
import { portalPage } from "@/lib/page";
import { deleteAnnouncementAction, saveAnnouncementAction } from "@/server/common";

export default async function AnnouncementsPortal() {
  const { t, locale, user } = await portalPage();
  const isMedia = user.role === "media";
  const courses = user.role === "student" ? await coursesForStudent(user.id) : isMedia ? [] : await coursesForTeacher(user);
  const courseIds = courses.map((c) => c.id);
  const courseName = new Map(courses.map((c) => [c.id, `${pick(locale, c.subjectName, c.subjectNameAm)} · ${c.sectionName}`]));

  // Who sees what: everyone sees public + all; role-targeted; course posts only for that course's people.
  const audiences: ("public" | "all" | "teachers" | "students")[] =
    user.role === "admin"
      ? ["public", "all", "teachers", "students"]
      : user.role === "teacher"
        ? ["public", "all", "teachers"]
        : isMedia
          ? ["public", "all"]
          : ["public", "all", "students"];
  const conds: SQL[] = [and(inArray(schema.announcement.audience, audiences), isNull(schema.announcement.courseId))!];
  if (user.role === "admin") conds.push(eq(schema.announcement.audience, "students"));
  if (courseIds.length) conds.push(inArray(schema.announcement.courseId, courseIds));
  const rows = await db
    .select({ a: schema.announcement, author: schema.user.name })
    .from(schema.announcement)
    .leftJoin(schema.user, eq(schema.user.id, schema.announcement.authorId))
    .where(or(...conds))
    .orderBy(desc(schema.announcement.pinned), desc(schema.announcement.createdAt))
    .limit(100);

  const audienceLabel = {
    public: t.teacher.audiencePublic,
    all: t.teacher.audienceAll,
    teachers: t.teacher.audienceTeachers,
    students: t.teacher.audienceStudents,
  };
  const canPost = user.role === "admin" || isMedia || (user.role === "teacher" && courses.length > 0);
  const canManage = (a: { authorId: string | null; courseId: string | null; audience: string }) =>
    user.role === "admin" || a.authorId === user.id || (isMedia && !a.courseId && (a.audience === "public" || a.audience === "all"));

  return (
    <>
      <PageHeader
        title={t.nav.announcements}
        actions={
          canPost ? (
            <FormDialog
              wide
              title={t.teacher.newAnnouncement}
              action={saveAnnouncementAction}
              submitLabel={t.common.create}
              trigger={<Button><Plus className="size-4" />{t.teacher.newAnnouncement}</Button>}
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <TextField label={`${t.common.title} (EN)`} name="titleEn" required />
                <TextField label={`${t.common.title} (አማ)`} name="titleAm" />
                <TextAreaField label={`${t.teacher.body} (EN)`} name="bodyEn" rows={4} />
                <TextAreaField label={`${t.teacher.body} (አማ)`} name="bodyAm" rows={4} />
                {user.role === "admin" || isMedia ? (
                  <SelectField
                    label={t.teacher.audience}
                    name="audience"
                    defaultValue="public"
                    options={Object.entries(audienceLabel)
                      .filter(([value]) => !isMedia || value === "public" || value === "all")
                      .map(([value, label]) => ({ value, label }))}
                  />
                ) : null}
                {isMedia ? null : <SelectField
                  label={t.academic.course}
                  name="courseId"
                  required={user.role === "teacher"}
                  placeholder={user.role === "admin" ? t.common.all : undefined}
                  options={courses.map((c) => ({ value: c.id, label: courseName.get(c.id)! }))}
                />}
                <TextField label={t.teacher.eventDate} name="eventDate" type="date" />
              </div>
              {user.role === "admin" || isMedia ? <CheckboxField label={t.teacher.pinned} name="pinned" /> : null}
            </FormDialog>
          ) : null
        }
      />
      {rows.length === 0 ? <EmptyState title={t.home.noAnnouncements} icon={<Megaphone className="size-8" />} /> : null}
      <div className="space-y-4">
        {rows.map(({ a, author }, i) => (
          <article
            key={a.id}
            className="card-sacred rounded-2xl border border-border bg-card p-5 shadow-sm animate-in fade-in slide-in-from-bottom-2 fill-mode-both"
            style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 font-heading text-xl font-semibold">
                  {a.pinned ? <Pin className="size-4 text-gold" /> : null}
                  {pick(locale, a.titleEn, a.titleAm)}
                </h2>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {author ?? "-"} · {formatDateTime(locale, a.createdAt)}
                  <Pill tone={a.audience === "public" ? "gold" : "muted"}>
                    {a.courseId ? courseName.get(a.courseId) ?? t.academic.course : audienceLabel[a.audience]}
                  </Pill>
                </p>
              </div>
              {canManage(a) ? (
                <ConfirmAction
                  action={deleteAnnouncementAction}
                  fields={{ id: a.id }}
                  title={t.common.confirmDelete}
                  description={a.titleEn}
                  confirmLabel={t.common.delete}
                  cancelLabel={t.common.cancel}
                  trigger={<Button variant="ghost" size="icon" aria-label={t.common.delete}><Trash2 className="size-4 text-destructive" /></Button>}
                />
              ) : null}
            </div>
            <p className="mt-3 leading-relaxed whitespace-pre-line">{pick(locale, a.bodyEn, a.bodyAm)}</p>
            {a.eventDate ? (
              <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary dark:text-gold">
                <CalendarDays className="size-4" /> {formatDate(locale, a.eventDate)}
              </p>
            ) : null}
          </article>
        ))}
      </div>
    </>
  );
}
