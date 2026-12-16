import type { MetadataRoute } from "next";
import { lp } from "@/i18n";
import { SITE_URL } from "@/lib/seo";
import { publishedAlbums, publishedServants, showcaseFilled } from "@/domain/showcase";
import { getPublishedOnlineCourses, getSiteSettings } from "@/lib/site";
import { getPublishedSlugs } from "@/lib/blog";

const abs = (p: string) => `${SITE_URL}${p === "/" ? "/" : p}`;

function entry(path: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"], lastModified?: Date) {
  const languages = { en: abs(lp("en", path)), am: abs(lp("am", path)) };
  return (["en", "am"] as const).map((l) => ({
    url: abs(lp(l, path)),
    priority: l === "en" ? priority : priority - 0.1,
    changeFrequency,
    ...(lastModified ? { lastModified } : {}),
    alternates: { languages },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, posts, servants, albums, { showcasePublic }, has] = await Promise.all([getPublishedOnlineCourses(), getPublishedSlugs(), publishedServants(), publishedAlbums(), getSiteSettings(), showcaseFilled()]);
  const showcase = showcasePublic
    ? [
        ...(servants.some((s) => !s.isSample) ? entry("/servants", 0.7, "monthly") : []),
        ...(has.history ? entry("/history", 0.7, "monthly") : []),
        ...(has.gallery ? entry("/gallery", 0.6, "weekly") : []),
        // Sample entries are placeholders, not something to be found in a search.
        ...servants.filter((s) => !s.isSample).flatMap((s) => entry(`/servants/${s.id}`, 0.5, "monthly")),
        ...albums.filter((a) => !a.isSample).flatMap((a) => entry(`/gallery/${a.id}`, 0.5, "monthly")),
      ]
    : [];
  return [
    ...entry("/", 1, "weekly"),
    ...entry("/about", 0.9, "monthly"),
    ...entry("/courses", 0.8, "weekly"),
    ...entry("/announcements", 0.7, "daily"),
    ...entry("/blog", 0.8, "daily"),
    ...entry("/schedule", 0.7, "daily"),
    ...entry("/calendar", 0.9, "weekly"),
    ...entry("/memorial/mesfin-ayalew", 0.5, "yearly"),
    ...showcase,
    ...posts.flatMap((p) => entry(`/blog/${p.slug}`, 0.6, "monthly", p.updatedAt)),
    ...courses
      .filter((c) => c.visibility === "public")
      .flatMap((c) => entry(`/courses/${c.slug}`, 0.7, "monthly", c.createdAt)),
  ];
}
