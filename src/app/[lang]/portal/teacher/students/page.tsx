import { EmptyState, PageHeader, Panel, Pill } from "@/components/portal/ui";
import { pick } from "@/i18n";
import { rosterForSection, sectionsForTeacher } from "@/lib/access";
import { portalPage } from "@/lib/page";
import { isCourseAdmin, isTeacher } from "@/lib/permissions";

export default async function TeacherStudents() {
  const { t, locale, user } = await portalPage((u) => isTeacher(u) || isCourseAdmin(u));
  const sections = await sectionsForTeacher(user);
  const rosters = await Promise.all(sections.map((s) => rosterForSection(s.id)));
  return (
    <>
      <PageHeader title={t.portal.sidebar.students} />
      {sections.length === 0 ? <EmptyState title={t.portal.empty.courses} /> : null}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {sections.map((s, i) => (
          <Panel
            key={s.id}
            title={`${pick(locale, s.levelName, s.levelNameAm)} · ${s.name}`}
            actions={<Pill tone="primary">{rosters[i].length}</Pill>}
            bodyClassName="p-0"
          >
            <ul className="max-h-96 divide-y divide-border overflow-y-auto">
              {rosters[i].map((st, j) => (
                <li key={st.id} className="flex items-center gap-3 px-5 py-2 text-sm">
                  <span className="w-6 text-right text-xs text-muted-foreground">{j + 1}</span>
                  <span className="flex-1 font-medium">{pick(locale, st.name, st.nameAm)}</span>
                  <span className="text-xs text-muted-foreground">{st.phone ?? ""}</span>
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </>
  );
}
