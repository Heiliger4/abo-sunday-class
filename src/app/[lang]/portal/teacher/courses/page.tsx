import { pick } from "@/i18n";
import { and, count, eq, inArray } from "drizzle-orm";
import { CourseCard } from "@/components/portal/course-card";
import { EmptyState, PageHeader, Pill } from "@/components/portal/ui";
import { db, schema } from "@/db";
import { coursesForTeacher } from "@/lib/access";
import { portalPage } from "@/lib/page";
import { isCourseAdmin, isTeacher } from "@/lib/permissions";

export default async function TeacherCourses() {
  const { t, locale, user, p } = await portalPage((u) => isTeacher(u) || isCourseAdmin(u));
  const courses = await coursesForTeacher(user);
  const sectionIds = [...new Set(courses.map((c) => c.sectionId))];
  const counts = sectionIds.length
    ? await db
        .select({ s: schema.enrollment.sectionId, n: count() })
        .from(schema.enrollment)
        .where(and(inArray(schema.enrollment.sectionId, sectionIds), eq(schema.enrollment.status, "active")))
        .groupBy(schema.enrollment.sectionId)
    : [];
  const by = new Map(counts.map((c) => [c.s, c.n]));
  return (
    <>
      <PageHeader title={t.portal.sidebar.myClasses} />
      {courses.length === 0 ? <EmptyState title={t.portal.empty.courses} /> : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {courses.map((c, i) => (
          <CourseCard
            key={c.id}
            c={c}
            index={i}
            locale={locale}
            href={p(`/teacher/courses/${c.id}`)}
            meta={
              <>
                <Pill tone="primary">
                  {by.get(c.sectionId) ?? 0} {t.portal.stats.students}
                </Pill>
                {c.teacherName && c.teacherId !== user.id ? <Pill>{pick(locale, c.teacherName, c.teacherNameAm)}</Pill> : null}
              </>
            }
          />
        ))}
      </div>
    </>
  );
}
