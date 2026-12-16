import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { PageHeader } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { pick } from "@/i18n";
import { portalPage, requireTeachingCourse } from "@/lib/page";
import { isCourseAdmin, isTeacher } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { AssignmentsTab } from "./_tabs/assignments";
import { GradebookTab } from "./_tabs/gradebook";
import { MaterialsTab } from "./_tabs/materials";
import { QuizzesTab } from "./_tabs/quizzes";
import { RosterTab } from "./_tabs/roster";

const TABS = ["materials", "assignments", "quizzes", "gradebook", "roster"] as const;

export default async function CourseWorkspace({ params, searchParams }: PageProps<"/[lang]/portal/teacher/courses/[id]">) {
  const ctx = await portalPage((u) => isTeacher(u) || isCourseAdmin(u));
  const { t, locale, user, p } = ctx;
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const course = await requireTeachingCourse(user, id);
  const tab = TABS.includes(sp.tab as (typeof TABS)[number]) ? (sp.tab as (typeof TABS)[number]) : "materials";
  const base = p(`/teacher/courses/${id}`);
  const labels: Record<(typeof TABS)[number], string> = {
    materials: t.teacher.materials,
    assignments: t.teacher.assignments,
    quizzes: t.teacher.quizzes,
    gradebook: t.teacher.gradebook,
    roster: t.teacher.roster,
  };
  return (
    <>
      <PageHeader
        back={{ href: p(isCourseAdmin(user) ? "/admin/courses" : "/teacher/courses"), label: t.portal.sidebar.myClasses }}
        title={pick(locale, course.subjectName, course.subjectNameAm)}
        subtitle={`${pick(locale, course.levelName, course.levelNameAm)} · ${course.sectionName} · ${course.yearName}${course.teacherName ? ` · ${pick(locale, course.teacherName, course.teacherNameAm)}` : ""}`}
        actions={
          <Button asChild variant="outline">
            <Link href={p(`/units/section/${course.sectionId}`)}>
              <CalendarCheck className="size-4" /> {t.pillars.nav.attendance}
            </Link>
          </Button>
        }
      />
      <nav className="mb-6 flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 shadow-sm" aria-label="Course sections">
        {TABS.map((k) => (
          <Link
            key={k}
            href={`${base}?tab=${k}`}
            scroll={false}
            className={cn(
              "rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap transition-all",
              tab === k ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
            aria-current={tab === k ? "page" : undefined}
          >
            {labels[k]}
          </Link>
        ))}
      </nav>
      <div key={tab} className="animate-in fade-in slide-in-from-bottom-1 duration-300">
        {tab === "materials" ? <MaterialsTab ctx={ctx} course={course} /> : null}
        {tab === "assignments" ? <AssignmentsTab ctx={ctx} course={course} /> : null}
        {tab === "quizzes" ? <QuizzesTab ctx={ctx} course={course} /> : null}
        {tab === "gradebook" ? <GradebookTab ctx={ctx} course={course} termParam={typeof sp.term === "string" ? sp.term : undefined} /> : null}
        {tab === "roster" ? <RosterTab ctx={ctx} course={course} /> : null}
      </div>
    </>
  );
}
