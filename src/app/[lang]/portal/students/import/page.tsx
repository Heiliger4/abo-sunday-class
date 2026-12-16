import { ImportStudents } from "@/components/portal/import-students";
import { PageHeader, Panel } from "@/components/portal/ui";
import { canRegister } from "@/domain/people";
import { portalPage } from "@/lib/page";

export default async function ImportPage() {
  const { t, p } = await portalPage(canRegister);
  const L = t.pillars.import;
  return (
    <>
      <PageHeader title={L.title} subtitle={L.subtitle} back={{ href: p("/students"), label: t.pillars.students.title }} />
      <Panel>
        <ImportStudents L={L} S={t.pillars.students} saving={t.common.saving} />
      </Panel>
    </>
  );
}
