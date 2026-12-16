import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { ServantStory, ShowcaseGate } from "@/components/site/showcase";
import { publishedPhotos, publishedServants } from "@/domain/showcase";
import { getDictionary, lp, pick } from "@/i18n";
import { getLocale } from "@/lib/i18n-server";
import { pageSeo } from "@/lib/seo";

type Props = PageProps<"/[lang]/servants/[id]">;
const find = async (id: string) => (await publishedServants()).find((s) => s.id === id);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const locale = await getLocale();
  const s = await find(id);
  if (!s) return { title: getDictionary(locale).notFound.title, robots: { index: false } };
  return { ...(s.isSample ? { robots: { index: false } } : {}), ...pageSeo({ locale, path: `/servants/${id}`, title: pick(locale, s.name, s.nameAm), description: (pick(locale, s.bioEn, s.bioAm) || pick(locale, s.role, s.roleAm)).slice(0, 300) }) };
}

export default async function ServantPage({ params }: Props) {
  const locale = await getLocale();
  return (
    <ShowcaseGate locale={locale}>
      <div className="mx-auto min-h-[70vh] max-w-6xl px-4 pt-32 pb-24 sm:px-6 lg:px-8">
        <Suspense>
          <Story params={params} />
        </Suspense>
      </div>
    </ShowcaseGate>
  );
}

async function Story({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const locale = await getLocale();
  const t = getDictionary(locale);
  const [s, photos] = await Promise.all([find(id), publishedPhotos()]);
  if (!s) notFound();
  return (
    <>
      <Link href={lp(locale, "/servants")} className="mb-8 inline-flex items-center gap-2 text-sm font-medium hover:text-primary"><ArrowLeft className="size-4" /> {t.pillars.showcase.servants}</Link>
      <ServantStory s={s} photos={photos.filter((p) => p.servantId === id)} locale={locale} t={t} />
    </>
  );
}
