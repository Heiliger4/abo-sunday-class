import type { Metadata } from "next";
import { pageSeo } from "@/lib/seo";
import { PageHero } from "@/components/site/page-hero";
import { CourseCard } from "@/components/site/cards";
import { getDictionary } from "@/i18n";
import { getLocale } from "@/lib/i18n-server";
import { getPublishedOnlineCourses } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return pageSeo({ locale, path: "/courses", title: t.courses.title, description: t.courses.subtitle });
}

export default async function CoursesPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const courses = await getPublishedOnlineCourses();
  return (
    <>
      <PageHero eyebrow={t.home.coursesEyebrow} title={t.courses.title} subtitle={t.courses.subtitle} />
      <section className="bg-parchment py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {courses.length === 0 ? (
            <p className="py-20 text-center text-muted-foreground">{t.courses.empty}</p>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((c, i) => (
                <CourseCard key={c.id} c={c} locale={locale} t={t} index={i} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
