import { AgendaList } from "@/components/portal/agenda-list";
import { EmptyState, PageHeader } from "@/components/portal/ui";
import { addDays, agenda, studentUnits } from "@/domain/schedule";
import { addisToday } from "@/i18n";
import { portalPage } from "@/lib/page";

export default async function StudentSchedule() {
  const { t, locale, user } = await portalPage(["student"]);
  const today = addisToday();
  const items = await agenda(await studentUnits(user.id), today, addDays(today, 28));
  return (
    <>
      <PageHeader title={t.pillars.nav.mySchedule} />
      {items.length ? <AgendaList items={items} locale={locale} t={t} /> : <EmptyState title={t.pillars.home.nothingUpcoming} />}
    </>
  );
}
