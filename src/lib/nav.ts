import { lp, type Dictionary, type Locale } from "@/i18n";
import type { Actor } from "./permissions";

export type NavItem = { href: string; label: string; icon: string; exact?: boolean };
export type NavGroup = { label?: string; items: NavItem[] };

const some = (scope: "all" | string[]) => scope === "all" || scope.length > 0;

/**
 * Navigation follows the main role and the assigned areas: everyone only ever
 * sees links they may use. (The pages check again; this is only the menu.)
 */
export function navFor(user: Actor, locale: Locale, t: Dictionary): NavGroup[] {
  const s = t.portal.sidebar;
  const n = t.pillars.nav;
  const g = user.grants;
  const p = (path: string) => lp(locale, `/portal${path}`);
  const it = (path: string, label: string, icon: string, exact?: boolean): NavItem => ({ href: p(path), label, icon, exact });
  const anyPillar = some(g.course) || some(g.hymn) || some(g.abinet) || some(g.department);
  const works = anyPillar || g.teaches;
  const groups: NavGroup[] = [];

  if (user.role === "student") {
    groups.push({
      items: [
        it("/student", s.dashboard, "dashboard", true),
        it("/student/schedule", n.mySchedule, "calendar"),
        it("/student/courses", s.myCourses, "library"),
        it("/student/assignments", s.assignments, "assignment"),
        it("/student/quizzes", s.exams, "quiz"),
        it("/student/grades", s.myGrades, "award"),
        it("/student/attendance", s.attendance, "attendance"),
        { href: lp(locale, "/courses"), label: t.nav.courses, icon: "video" },
      ],
    });
  } else {
    const home = { admin: "/admin", teacher: "/teacher", media: "/media", staff: "/staff" }[user.role];
    groups.push({ items: [it(home, s.dashboard, "dashboard", true)] });
  }

  if (works) {
    groups.push({
      label: n.people,
      items: [
        ...(user.role !== "staff" && !g.main ? [it("/staff", n.myAreas, "layers")] : []),
        it("/students", n.students, "users"),
        it("/attendance", n.attendance, "attendance"),
        ...(g.teaches ? [it("/teacher/courses", s.myClasses, "library")] : []),
        ...(anyPillar ? [it("/awards", n.awards, "award")] : []),
        ...(g.main ? [it("/roles", n.roles, "shield"), it("/admin/users", s.users, "user")] : []),
      ],
    });
  }
  if (some(g.course)) {
    const full = g.course === "all";
    groups.push({
      label: t.pillars.pillar.course,
      items: [
        it("/admin/academic", s.academic, "layers"),
        it("/admin/enrollments", s.enrollments, "enroll"),
        it("/admin/courses", s.courses, "library"),
        ...(full ? [it("/admin/subjects", s.subjects, "book"), it("/admin/grading", s.grading, "scale")] : []),
        it("/promotion", n.promotion, "promotion"),
      ],
    });
  }
  const others = [
    ...(some(g.hymn) ? [it("/pillar/hymn", n.hymn, "music")] : []),
    ...(some(g.abinet) ? [it("/pillar/abinet", n.abinet, "abinet")] : []),
    ...(some(g.department) ? [it("/pillar/department", n.department, "service")] : []),
  ];
  if (others.length) groups.push({ label: n.pillars, items: others });

  const content = [
    ...(g.content || some(g.department) ? [it("/content", n.content, "heart")] : []),
    ...(g.main ? [it("/admin/online-courses", s.onlineCourses, "video")] : []),
    ...(g.main || user.role === "media" ? [it("/media/posts", s.blog, "pen"), it("/media/programs", s.programs, "program")] : []),
    ...(user.role === "media" ? [it("/media/categories", s.categories, "tags")] : []),
    ...(g.main ? [it("/admin/site", s.siteContent, "globe")] : []),
  ];
  if (content.length) groups.push({ label: s.siteContent, items: content });

  groups.push({
    ...(works ? { label: s.reports } : {}),
    items: [
      ...(works ? [it("/reports", n.reports, "chart")] : []),
      ...(some(g.course) ? [it("/admin/reports", s.reports, "chart")] : []),
      ...(g.main ? [it("/admin/audit", s.audit, "shield")] : []),
      it("/announcements", s.announcements, "megaphone"),
      ...(works || user.role === "student" ? [it("/library", n.library, "library")] : []),
      it("/profile", s.profile, "user"),
    ],
  });
  return groups;
}
