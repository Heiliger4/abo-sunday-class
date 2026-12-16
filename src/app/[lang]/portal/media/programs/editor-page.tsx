import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { PageHeader } from "@/components/portal/ui";
import { db, schema } from "@/db";
import { formatDate, lp } from "@/i18n";
import { portalPage } from "@/lib/page";
import { addisToday } from "@/lib/programs";
import { saveProgramAction } from "@/server/media";
import { ProgramForm } from "./program-form";

export async function ProgramEditorPage({ id }: { id?: string }) {
  const { t, locale, p, now } = await portalPage(["admin", "media"]);
  let values: Parameters<typeof ProgramForm>[0]["values"] = { date: addisToday(now) };
  if (id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
    const [row] = await db.select().from(schema.dayProgram).where(eq(schema.dayProgram.id, id));
    if (!row) notFound();
    values = row;
  }
  return (
    <>
      <PageHeader
        title={id ? t.programs.editProgram : t.programs.newProgram}
        subtitle={values.date ? formatDate(locale, values.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : undefined}
        back={{ href: p("/media/programs"), label: t.programs.title }}
        actions={
          id && values.published ? (
            <a href={lp(locale, `/schedule#p-${id}`)} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline dark:text-gold">
              {t.programs.viewPublic} ↗
            </a>
          ) : null
        }
      />
      <ProgramForm
        action={saveProgramAction}
        values={values}
        editHref={p("/media/programs/")}
        labels={{ ...t.programs, title: t.blog.titleLabel, save: t.common.save, english: t.common.english, amharic: t.common.amharic }}
      />
    </>
  );
}
