import { and, desc, eq, inArray, or, sql, type SQL } from "drizzle-orm";
import { CalendarDays, Megaphone, Pin, Plus, Trash2 } from "lucide-react";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog } from "@/components/portal/forms";
import { EmptyState, PageHeader, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { audienceOptions, forStaff, forStudent, isCurrent, studentNotices, untargeted } from "@/domain/audience";
import { addisToday, formatDate, formatDateTime, pick } from "@/i18n";
import { coursesForStudent, coursesForTeacher } from "@/lib/access";
import { portalPage } from "@/lib/page";
import { isStaff } from "@/lib/permissions";
import { deleteAnnouncementAction, saveAnnouncementAction } from "@/server/common";

export default async function AnnouncementsPortal() {
  const { t, locale, user } = await portalPage();
  const c = t.pillars;
  const isMedia = user.role === "media";
  const main = user.grants.main;
  const staff = isStaff(user);
  const a = schema.announcement;
  const [options, courses] = await Promise.all([staff ? audienceOptions(user) : [], staff ? coursesForTeacher(user) : []]);
  const courseName = new Map(courses.map((x) => [x.id, `${pick(locale, x.subjectName, x.subjectNameAm)} · ${x.sectionName}`]));
  const targetName = new Map(options.map((o) => [o.value.split(":")[1], pick(locale, o.name, o.nameAm)]));
  const audienceLabel = { public: t.teacher.audiencePublic, all: t.teacher.audienceAll, teachers: t.teacher.audienceTeachers, students: t.teacher.audienceStudents };

  // Students see what is meant for them and current. Staff see their own areas, including what is scheduled or over.
  let rows: Awaited<ReturnType<typeof studentNotices>>;
  if (user.role === "student" && !staff) rows = await studentNotices(user.id, (await coursesForStudent(user.id)).map((x) => x.id));
  else {
    const general = main ? (["public", "all", "teachers", "students"] as const) : isMedia ? (["public", "all"] as const) : (["public", "all", "teachers"] as const);
    const conds: (SQL | undefined)[] = [
      and(untargeted(a), inArray(a.audience, [...general]), main || isMedia ? undefined : isCurrent),
      main ? sql`true` : undefined,
      eq(a.authorId, user.id),
      staff ? await forStaff(a, user) : undefined,
      courses.length ? inArray(a.courseId, courses.map((x) => x.id)) : undefined,
    ];
    if (user.role === "student") conds.push(and(isCurrent, or(await forStudent(a, user.id), and(untargeted(a), eq(a.audience, "students")))));
    rows = await db.select({ a, author: schema.user.name, authorAm: schema.user.nameAm }).from(a).leftJoin(schema.user, eq(schema.user.id, a.authorId)).where(or(...conds)).orderBy(desc(a.pinned), desc(a.createdAt)).limit(100);
  }
  const targets = [
    ...Object.entries(audienceLabel).filter(([v]) => main || (isMedia && (v === "public" || v === "all"))).map(([value, label]) => ({ value, label })),
    ...options.map((o) => ({ value: o.value, label: `${pick(locale, o.name, o.nameAm)}${o.kind === "level" ? "" : ` (${c.kind[o.kind]})`}` })),
    ...courses.map((x) => ({ value: `course:${x.id}`, label: `${courseName.get(x.id)} (${t.academic.course})` })),
  ];
  const canManage = (x: { authorId: string | null; courseId: string | null; audience: string }) =>
    main || x.authorId === user.id || (isMedia && !x.courseId && (x.audience === "public" || x.audience === "all"));
  const today = addisToday();
  const labelOf = (x: (typeof rows)[number]["a"]) => {
    const id = x.courseId ?? x.levelId ?? x.sectionId ?? x.hymnGroupId ?? x.abinetLevelId ?? x.departmentId;
    return id ? (courseName.get(id) ?? targetName.get(id) ?? c.notice.target) : audienceLabel[x.audience];
  };

  return (
    <>
      <PageHeader
        title={t.nav.announcements}
        actions={
          targets.length ? (
            <FormDialog
              wide
              title={t.teacher.newAnnouncement}
              action={saveAnnouncementAction}
              submitLabel={t.common.create}
              trigger={<Button><Plus className="size-4" />{t.teacher.newAnnouncement}</Button>}
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <TextField label={`${t.common.title} (${t.common.english})`} name="titleEn" />
                <TextField label={`${t.common.title} (${t.common.amharic})`} name="titleAm" />
                <TextAreaField label={`${t.teacher.body} (${t.common.english})`} name="bodyEn" rows={4} />
                <TextAreaField label={`${t.teacher.body} (${t.common.amharic})`} name="bodyAm" rows={4} />
                <SelectField label={c.notice.target} name="target" options={targets} required className="sm:col-span-2" />
                <TextField label={t.teacher.eventDate} name="eventDate" type="date" />
                <TextField label={c.notice.publishOn} name="publishOn" type="date" />
                <TextField label={c.notice.expiresOn} name="expiresOn" type="date" />
              </div>
              {main || isMedia ? <CheckboxField label={t.teacher.pinned} name="pinned" /> : null}
            </FormDialog>
          ) : null
        }
      />
      {rows.length === 0 ? <EmptyState title={t.home.noAnnouncements} icon={<Megaphone className="size-8" />} /> : null}
      <div className="space-y-4">
        {rows.map(({ a, author, authorAm }, i) => (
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
                  {author ? pick(locale, author, authorAm) : "-"} · {formatDateTime(locale, a.createdAt)}
                  <Pill tone={a.audience === "public" ? "gold" : "muted"}>
                    {labelOf(a)}
                  </Pill>
                  {a.expiresOn && a.expiresOn < today ? <Pill>{c.notice.expired}</Pill> : a.publishOn && a.publishOn > today ? <Pill tone="primary">{c.notice.scheduled}: {formatDate(locale, a.publishOn)}</Pill> : null}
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
