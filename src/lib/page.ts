import "server-only";
import { forbidden, notFound } from "next/navigation";
import { lp } from "@/i18n";
import { canTeach, getCourse, isEnrolled, type CourseInfo } from "./access";
import { getDict } from "./i18n-server";
import { requireUser, type CurrentUser, type Gate } from "./session";

/** Common context for portal pages: locale, dictionary, verified user and a portal href helper. */
export async function portalPage(gate?: Gate) {
  const { locale, t } = await getDict();
  const user = await requireUser(locale, gate);
  const p = (path: string) => lp(locale, `/portal${path}`);
  // Read after the session (request-time data), so it is allowed under Cache Components.
  const now = Date.now();
  return { locale, t, user, p, now };
}

/** For pages: the course if the user teaches it (or is admin), else 404/403. */
export async function requireTeachingCourse(user: CurrentUser, courseId: string): Promise<CourseInfo> {
  const c = await getCourse(courseId);
  if (!c) notFound();
  if (canTeach(user, c)) return c;
  forbidden();
}

/** For pages: the course if the student is actively enrolled in its class, else 404/403. */
export async function requireEnrolledCourse(user: CurrentUser, courseId: string): Promise<CourseInfo> {
  if (!/^[0-9a-f-]{36}$/i.test(courseId)) notFound();
  const c = await getCourse(courseId);
  if (!c) notFound();
  if (await isEnrolled(user.id, c.sectionId)) return c;
  forbidden();
}
