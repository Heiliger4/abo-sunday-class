import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { and, eq, inArray } from "drizzle-orm";
import { ArrowLeft, Lock } from "lucide-react";
import { LessonPlayer } from "@/components/site/lesson-player";
import { PageHero } from "@/components/site/page-hero";
import { Skeleton } from "@/components/ui/skeleton";
import { db, schema } from "@/db";
import { getDictionary, lp, pick } from "@/i18n";
import { getLocale } from "@/lib/i18n-server";
import { getCurrentUser } from "@/lib/session";
import { getOnlineCourseBySlug } from "@/lib/site";
import { jsonLd, pageSeo, SITE_URL } from "@/lib/seo";
import { parseYouTubeId, ytThumb } from "@/lib/youtube";
import { toggleLessonComplete } from "./actions";

function courseImage(course: { coverUrl: string | null }, lessons: { videoUrl: string }[]) {
  if (course.coverUrl) return course.coverUrl;
  const id = lessons.map((l) => parseYouTubeId(l.videoUrl)).find(Boolean);
  return id ? ytThumb(id, "hq") : null;
}

export async function generateMetadata({ params }: PageProps<"/[lang]/courses/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const locale = await getLocale();
  const data = await getOnlineCourseBySlug(decodeURIComponent(slug));
  if (!data) return { title: getDictionary(locale).notFound.title, robots: { index: false } };
  const { course, lessons } = data;
  const img = courseImage(course, lessons);
  const meta = pageSeo({
    locale,
    path: `/courses/${course.slug}`,
    title: pick(locale, course.titleEn, course.titleAm),
    description: pick(locale, course.descriptionEn, course.descriptionAm).slice(0, 300),
    images: img ? [{ url: img, width: 480, height: 360, alt: course.titleEn }] : undefined,
    type: "article",
  });
  return course.visibility === "members" ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export default function CoursePage({ params }: PageProps<"/[lang]/courses/[slug]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 pt-36 pb-24">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="mt-8 aspect-video w-full rounded-3xl" />
        </div>
      }
    >
      <CourseContent params={params} />
    </Suspense>
  );
}

async function CourseContent({ params }: { params: PageProps<"/[lang]/courses/[slug]">["params"] }) {
  const { slug } = await params;
  const locale = await getLocale();
  const t = getDictionary(locale);
  const data = await getOnlineCourseBySlug(decodeURIComponent(slug));
  if (!data) notFound();
  const { course, lessons } = data;
  const user = await getCurrentUser();
  const locked = course.visibility === "members" && !user;

  let completed: string[] = [];
  if (user && lessons.length) {
    const rows = await db
      .select({ lessonId: schema.lessonProgress.lessonId })
      .from(schema.lessonProgress)
      .where(
        and(
          eq(schema.lessonProgress.userId, user.id),
          inArray(schema.lessonProgress.lessonId, lessons.map((l) => l.id)),
        ),
      );
    completed = rows.map((r) => r.lessonId);
  }

  const url = `${SITE_URL}${lp(locale, `/courses/${course.slug}`)}`;
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Course",
        "@id": `${url}#course`,
        name: pick(locale, course.titleEn, course.titleAm),
        description: pick(locale, course.descriptionEn, course.descriptionAm),
        url,
        inLanguage: locale,
        isAccessibleForFree: true,
        ...(courseImage(course, lessons) ? { image: courseImage(course, lessons) } : {}),
        provider: { "@type": "EducationalOrganization", "@id": `${SITE_URL}/#sundayschool`, name: "Saris Abo Orthodox Tewahedo Church", url: SITE_URL },
        ...(course.instructor ? { instructor: { "@type": "Person", name: course.instructor } } : {}),
        hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", courseWorkload: `PT${Math.max(1, lessons.length) * 15}M` },
        offers: { "@type": "Offer", price: 0, priceCurrency: "ETB", category: "Free" },
        hasPart: lessons.map((l, i) => ({ "@type": "LearningResource", position: i + 1, name: pick(locale, l.titleEn, l.titleAm) })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: t.nav.home, item: `${SITE_URL}${lp(locale, "/")}` },
          { "@type": "ListItem", position: 2, name: t.courses.title, item: `${SITE_URL}${lp(locale, "/courses")}` },
          { "@type": "ListItem", position: 3, name: pick(locale, course.titleEn, course.titleAm), item: url },
        ],
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ld)} />
      <PageHero
        eyebrow={course.instructor ? `${t.courses.instructor}: ${course.instructor}` : t.courses.title}
        title={pick(locale, course.titleEn, course.titleAm)}
        subtitle={pick(locale, course.descriptionEn, course.descriptionAm)}
      />
      <section className="bg-parchment py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href={lp(locale, "/courses")}
            className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> {t.courses.allCourses}
          </Link>
          {locked ? (
            <div className="mx-auto max-w-lg rounded-3xl border border-gold/40 bg-card p-10 text-center shadow-lg">
              <Lock className="mx-auto size-10 text-gold" />
              <p className="mt-4 font-heading text-2xl">{t.courses.signInToWatch}</p>
              <Link
                href={`${lp(locale, "/sign-in")}?next=${encodeURIComponent(lp(locale, `/courses/${course.slug}`))}`}
                className="mt-6 inline-flex rounded-md bg-primary px-6 py-3 font-semibold text-primary-foreground"
              >
                {t.nav.signIn}
              </Link>
            </div>
          ) : (
            <LessonPlayer
              lessons={lessons.map((l) => ({
                id: l.id,
                title: pick(locale, l.titleEn, l.titleAm),
                summary: pick(locale, l.summaryEn, l.summaryAm) || null,
                videoId: parseYouTubeId(l.videoUrl),
                duration: l.durationLabel,
              }))}
              completed={completed}
              canTrack={Boolean(user)}
              toggleAction={toggleLessonComplete}
              labels={{
                lesson: t.courses.lesson,
                markComplete: t.courses.markComplete,
                completed: t.courses.completed,
                progress: t.courses.progress,
                play: t.courses.loadVideo,
              }}
            />
          )}
        </div>
      </section>
    </>
  );
}
