import { pick } from "@/i18n";
import { CourseCard } from "@/components/portal/course-card";
import { EmptyState, PageHeader, Pill } from "@/components/portal/ui";
import { coursesForStudent } from "@/lib/access";
import { portalPage } from "@/lib/page";

export default async function StudentCourses() {
  const { t, locale, user, p } = await portalPage(["student"]);
  const courses = await coursesForStudent(user.id);
  return (
    <>
      <PageHeader title={t.student.myCourses} />
      {courses.length === 0 ? <EmptyState title={t.portal.empty.studentCourses} /> : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {courses.map((c, i) => (
          <CourseCard key={c.id} c={c} index={i} locale={locale} href={p(`/student/courses/${c.id}`)} meta={c.teacherName ? <Pill>{t.student.teacher}: {pick(locale, c.teacherName, c.teacherNameAm)}</Pill> : null} />
        ))}
      </div>
    </>
  );
}
