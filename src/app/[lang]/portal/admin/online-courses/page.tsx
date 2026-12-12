import Link from "next/link";
import { asc, count, desc, eq } from "drizzle-orm";
import { Eye, Plus, Video } from "lucide-react";
import { OnlineCourseFields } from "./fields";
import { FormDialog } from "@/components/portal/forms";
import { EmptyState, PageHeader, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { lp, pick } from "@/i18n";
import { portalPage } from "@/lib/page";
import { saveOnlineCourseAction } from "@/server/admin";

export default async function OnlineCoursesAdmin() {
  const { t, locale, p } = await portalPage(["admin"]);
  const courses = await db
    .select({ c: schema.onlineCourse, lessons: count(schema.onlineLesson.id) })
    .from(schema.onlineCourse)
    .leftJoin(schema.onlineLesson, eq(schema.onlineLesson.courseId, schema.onlineCourse.id))
    .groupBy(schema.onlineCourse.id)
    .orderBy(asc(schema.onlineCourse.sortOrder), desc(schema.onlineCourse.createdAt));
  return (
    <>
      <PageHeader
        title={t.online.title}
        subtitle={t.online.subtitle}
        actions={
          <FormDialog wide title={t.online.newCourse} action={saveOnlineCourseAction} submitLabel={t.common.create} trigger={<Button><Plus className="size-4" />{t.online.newCourse}</Button>}>
            <OnlineCourseFields t={t} />
          </FormDialog>
        }
      />
      {courses.length === 0 ? <EmptyState title={t.courses.empty} icon={<Video className="size-8" />} /> : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map(({ c, lessons }) => (
          <Link
            key={c.id}
            href={p(`/admin/online-courses/${c.id}`)}
            className="card-sacred group rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="flex items-start justify-between">
              <span className="grid size-11 place-items-center rounded-xl bg-primary text-gold">
                <Video className="size-5" />
              </span>
              <div className="flex gap-1">
                {c.published ? <Pill tone="green">{t.common.published}</Pill> : <Pill>{t.common.draft}</Pill>}
                {c.visibility === "members" ? <Pill tone="gold">{t.courses.membersOnly}</Pill> : null}
              </div>
            </div>
            <h3 className="mt-4 font-heading text-xl font-semibold">{pick(locale, c.titleEn, c.titleAm)}</h3>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{pick(locale, c.descriptionEn, c.descriptionAm)}</p>
            <p className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
              <span>
                {lessons} {t.home.lessons}
              </span>
              <span className="font-mono">{lp(locale, `/courses/${c.slug}`)}</span>
            </p>
          </Link>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        <Eye className="mr-1 inline size-4" />
        <Link href={lp(locale, "/courses")} className="underline">
          {lp(locale, "/courses")}
        </Link>
      </p>
    </>
  );
}
