import { lp, type Dictionary, type Locale } from "@/i18n";
import type { Role } from "./auth";

export type NavItem = { href: string; label: string; icon: string; exact?: boolean };
export type NavGroup = { label?: string; items: NavItem[] };

/** Navigation is role-aware: each role only ever sees links it is allowed to use. */
export function navFor(role: Role, locale: Locale, t: Dictionary): NavGroup[] {
  const s = t.portal.sidebar;
  const p = (path: string) => lp(locale, `/portal${path}`);
  const common: NavItem[] = [
    { href: p("/announcements"), label: s.announcements, icon: "megaphone" },
    { href: p("/profile"), label: s.profile, icon: "user" },
  ];
  if (role === "admin") {
    return [
      { items: [{ href: p("/admin"), label: s.dashboard, icon: "dashboard", exact: true }] },
      {
        label: s.academic,
        items: [
          { href: p("/admin/users"), label: s.users, icon: "users" },
          { href: p("/admin/academic"), label: s.academic, icon: "layers" },
          { href: p("/admin/subjects"), label: s.subjects, icon: "book" },
          { href: p("/admin/courses"), label: s.courses, icon: "library" },
          { href: p("/admin/enrollments"), label: s.enrollments, icon: "enroll" },
          { href: p("/admin/grading"), label: s.grading, icon: "scale" },
        ],
      },
      {
        label: s.siteContent,
        items: [
          { href: p("/admin/online-courses"), label: s.onlineCourses, icon: "video" },
          { href: p("/media/posts"), label: s.blog, icon: "pen" },
          { href: p("/media/programs"), label: s.programs, icon: "program" },
          { href: p("/admin/site"), label: s.siteContent, icon: "globe" },
          ...common.slice(0, 1),
        ],
      },
      {
        label: s.reports,
        items: [
          { href: p("/admin/reports"), label: s.reports, icon: "chart" },
          { href: p("/admin/audit"), label: s.audit, icon: "shield" },
          common[1],
        ],
      },
    ];
  }
  if (role === "media") {
    return [
      { items: [{ href: p("/media"), label: s.dashboard, icon: "dashboard", exact: true }] },
      {
        label: s.media,
        items: [
          { href: p("/media/posts"), label: s.blog, icon: "pen" },
          { href: p("/media/categories"), label: s.categories, icon: "tags" },
          { href: p("/media/programs"), label: s.programs, icon: "program" },
          common[0],
        ],
      },
      { items: [common[1]] },
    ];
  }
  if (role === "teacher") {
    return [
      {
        items: [
          { href: p("/teacher"), label: s.dashboard, icon: "dashboard", exact: true },
          { href: p("/teacher/courses"), label: s.myClasses, icon: "library" },
          { href: p("/teacher/students"), label: s.students, icon: "users" },
          { href: p("/teacher/attendance"), label: s.attendance, icon: "attendance" },
          ...common,
        ],
      },
    ];
  }
  return [
    {
      items: [
        { href: p("/student"), label: s.dashboard, icon: "dashboard", exact: true },
        { href: p("/student/courses"), label: s.myCourses, icon: "library" },
        { href: p("/student/assignments"), label: s.assignments, icon: "assignment" },
        { href: p("/student/quizzes"), label: s.exams, icon: "quiz" },
        { href: p("/student/grades"), label: s.myGrades, icon: "award" },
        { href: p("/student/attendance"), label: s.attendance, icon: "attendance" },
        { href: lp(locale, "/courses"), label: t.nav.courses, icon: "video" },
        ...common,
      ],
    },
  ];
}
