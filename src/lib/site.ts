import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { and, asc, count, desc, eq, inArray, notLike } from "drizzle-orm";
import { db, schema } from "@/db";
import { isCurrent, untargeted } from "@/domain/audience";

export type SiteSettings = {
  nameEn: string;
  nameAm: string;
  taglineEn: string;
  taglineAm: string;
  heroVideo: string;
  aboutEn: string;
  aboutAm: string;
  missionEn: string;
  missionAm: string;
  address: string;
  addressAm: string;
  phone: string;
  email: string;
  facebook: string;
  youtube: string;
  telegram: string;
  tiktok: string;
  foundedYear: string;
  /** Church location for the footer map and search engines. */
  mapLat: string;
  mapLng: string;
  /** One service per line: "Day | Time | English title | Amharic title". */
  schedule: string;
  /** Promotion is suggested from these two marks (0 to 100). A person always decides. */
  promotionMinResult: number;
  promotionMinAttendance: number;
  /** Refuse timetable clashes instead of warning about them. */
  blockScheduleConflicts: boolean;
  /** Servants, history and gallery are open to visitors without a login. */
  showcasePublic: boolean;
};

export const DEFAULT_SETTINGS: SiteSettings = {
  nameEn: "Saris Abo Orthodox Tewahedo Church",
  nameAm: "ሳሪስ አቦ ኦርቶዶክስ ተዋሕዶ ቤተ ክርስቲያን",
  taglineEn: "Debre Genet Abune Gebre Menfes Kidus Church",
  taglineAm: "ደብረ ገነት አቡነ ገብረ መንፈስ ቅዱስ ቤተ ክርስቲያን",
  heroVideo: "VRoPpDB9JQg",
  aboutEn:
    "Our Sunday School serves the children, youth and families of the parish, teaching the faith, the Holy Scriptures, the liturgy and the precious heritage of the Ethiopian Orthodox Tewahedo Church.",
  aboutAm:
    "ሰንበት ትምህርት ቤታችን የደብሩን ሕፃናት፣ ወጣቶችና ቤተሰቦች በማገልገል ሃይማኖትን፣ ቅዱሳት መጻሕፍትን፣ ሥርዓተ ቅዳሴንና የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተ ክርስቲያንን ውድ ቅርስ ያስተምራል።",
  missionEn:
    "To raise a generation that knows, loves and lives the Orthodox faith, grounded in Scripture, nourished by the sacraments, and faithful to the tradition handed down by our fathers.",
  missionAm:
    "ኦርቶዶክሳዊ ሃይማኖትን የሚያውቅ፣ የሚወድና የሚኖር፣ በቅዱሳት መጻሕፍት የጸና፣ በምሥጢራት የሚመገብና ለአባቶች ትውፊት የታመነ ትውልድ ማፍራት።",
  address: "Saris Abo, Addis Ababa, Ethiopia",
  addressAm: "ሳሪስ አቦ፣ አዲስ አበባ፣ ኢትዮጵያ",
  phone: "",
  email: "",
  facebook: "https://www.facebook.com/SarisaboSeferachen/",
  youtube: "",
  telegram: "",
  tiktok: "",
  foundedYear: "",
  mapLat: "8.9451719",
  mapLng: "38.7707324",
  schedule: [
    "Sunday | 6:00 AM | Divine Liturgy (Kidase) | ቅዳሴ",
    "Sunday | 9:30 AM | Sunday School classes for all ages | የሰንበት ትምህርት ቤት ትምህርቶች",
    "Wednesday | 5:30 PM | Mezmur & Zema practice | የመዝሙርና የዜማ ልምምድ",
    "Friday | 5:30 PM | Bible study & youth fellowship | የመጽሐፍ ቅዱስ ጥናትና የወጣቶች ኅብረት",
    "Saturday | 2:00 PM | Ge'ez language class | የግእዝ ቋንቋ ትምህርት",
  ].join("\n"),
  promotionMinResult: 50,
  promotionMinAttendance: 70,
  blockScheduleConflicts: false,
  showcasePublic: true,
};

export const SITE_TAG = "site";

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("days");
  const rows = await db.select().from(schema.siteSetting);
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows) if (r.key in DEFAULT_SETTINGS) out[r.key] = r.value;
  return out as SiteSettings;
}

export async function getPrograms() {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("days");
  return db
    .select()
    .from(schema.program)
    .where(eq(schema.program.published, true))
    .orderBy(asc(schema.program.sortOrder), asc(schema.program.createdAt));
}

export async function getPublicAnnouncements(limit = 6) {
  "use cache";
  cacheTag(SITE_TAG, "announcements");
  cacheLife("hours");
  return db
    .select({
      id: schema.announcement.id,
      titleEn: schema.announcement.titleEn,
      titleAm: schema.announcement.titleAm,
      bodyEn: schema.announcement.bodyEn,
      bodyAm: schema.announcement.bodyAm,
      pinned: schema.announcement.pinned,
      eventDate: schema.announcement.eventDate,
      createdAt: schema.announcement.createdAt,
    })
    .from(schema.announcement)
    .where(and(eq(schema.announcement.audience, "public"), untargeted(schema.announcement), isCurrent))
    .orderBy(desc(schema.announcement.pinned), desc(schema.announcement.createdAt))
    .limit(limit);
}

export async function getPublishedOnlineCourses() {
  "use cache";
  cacheTag(SITE_TAG, "online-courses");
  cacheLife("hours");
  const courses = await db
    .select()
    .from(schema.onlineCourse)
    .where(eq(schema.onlineCourse.published, true))
    .orderBy(asc(schema.onlineCourse.sortOrder), desc(schema.onlineCourse.createdAt));
  if (courses.length === 0) return [];
  const lessons = await db
    .select({
      courseId: schema.onlineLesson.courseId,
      videoUrl: schema.onlineLesson.videoUrl,
      sortOrder: schema.onlineLesson.sortOrder,
    })
    .from(schema.onlineLesson)
    .where(inArray(schema.onlineLesson.courseId, courses.map((c) => c.id)))
    .orderBy(asc(schema.onlineLesson.sortOrder));
  return courses.map((c) => {
    const ls = lessons.filter((l) => l.courseId === c.id);
    return { ...c, lessonCount: ls.length, firstVideo: ls[0]?.videoUrl ?? null };
  });
}

export async function getOnlineCourseBySlug(slug: string) {
  "use cache";
  cacheTag(SITE_TAG, "online-courses");
  cacheLife("hours");
  const [course] = await db
    .select()
    .from(schema.onlineCourse)
    .where(and(eq(schema.onlineCourse.slug, slug), eq(schema.onlineCourse.published, true)))
    .limit(1);
  if (!course) return null;
  const lessons = await db
    .select()
    .from(schema.onlineLesson)
    .where(eq(schema.onlineLesson.courseId, course.id))
    .orderBy(asc(schema.onlineLesson.sortOrder));
  return { course, lessons };
}

export async function getHomeStats() {
  "use cache";
  cacheTag(SITE_TAG, "stats");
  cacheLife("hours");
  const rows = await db
    .select({ role: schema.user.role, n: count() })
    .from(schema.user)
    .where(notLike(schema.user.email, "%@demo.local")) // demo people are not real members
    .groupBy(schema.user.role);
  const [p] = await db.select({ n: count() }).from(schema.program).where(eq(schema.program.published, true));
  const by = Object.fromEntries(rows.map((r) => [r.role, r.n]));
  return { students: by.student ?? 0, teachers: by.teacher ?? 0, programs: p?.n ?? 0 };
}

export type ScheduleItem = { day: string; time: string; titleEn: string; titleAm: string };

export function parseSchedule(raw: string): ScheduleItem[] {
  return raw
    .split(/\r?\n/)
    .map((l) => l.split("|").map((x) => x.trim()))
    .filter((p) => p.length >= 3 && p[0] && p[2])
    .map(([day, time, titleEn, titleAm]) => ({ day, time: time ?? "", titleEn, titleAm: titleAm || titleEn }));
}

export function siteCoords(s: SiteSettings) {
  const lat = Number.parseFloat(s.mapLat);
  const lng = Number.parseFloat(s.mapLng);
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}
