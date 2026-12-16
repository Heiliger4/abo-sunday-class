import type { Metadata } from "next";
import { PageHero } from "@/components/site/page-hero";
import { ServantBrowser } from "@/components/site/servant-browser";
import { ServantCard, ShowcaseGate } from "@/components/site/showcase";
import { publishedGroups, publishedServants } from "@/domain/showcase";
import { getDictionary, pick } from "@/i18n";
import { getLocale } from "@/lib/i18n-server";
import { pageSeo } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const L = getDictionary(locale).pillars.showcase;
  // While every entry is still an example, search engines should not pick the names up.
  const examplesOnly = (await publishedServants()).every((s) => s.isSample);
  return { ...pageSeo({ locale, path: "/servants", title: L.servants, description: L.servantsIntro }), ...(examplesOnly ? { robots: { index: false } } : {}) };
}

export default async function ServantsPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const L = t.pillars.showcase;
  const [servants, groups] = await Promise.all([publishedServants(), publishedGroups()]);
  // Groups in the church's order; people without one come last.
  const sections = [...groups.map((g) => ({ value: g.id, label: pick(locale, g.name, g.nameAm) })), { value: "other", label: L.otherServants }].filter((g) => servants.some((s) => (s.groupId ?? "other") === g.value));
  const unique = (xs: { value: string; label: string }[]) => [...new Map(xs.map((x) => [x.value, x])).values()].sort((a, b) => a.label.localeCompare(b.label));
  return (
    <ShowcaseGate locale={locale}>
      <PageHero eyebrow={L.servantsEyebrow} title={L.servants} subtitle={L.servantsIntro} />
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        {servants.length === 0 ? (
          <p className="py-16 text-center text-lg text-muted-foreground">{L.emptyServants}</p>
        ) : (
          <ServantBrowser
            facets={servants.map((s) => ({ id: s.id, text: `${s.name} ${s.nameAm ?? ""}`.toLowerCase(), standing: s.standing, department: s.departmentId ?? "", role: s.role, group: s.groupId ?? "other" }))}
            groups={sections}
            cards={servants.map((s) => <ServantCard key={s.id} s={s} locale={locale} t={t} />)}
            labels={{ search: L.searchServant, groups: L.allGroups, standings: L.allStandings, departments: L.allDepartments, roles: L.allRoles, none: L.noServants }}
            standings={unique(servants.map((s) => ({ value: s.standing, label: L.standing[s.standing] })))}
            departments={unique(servants.flatMap((s) => (s.departmentId ? [{ value: s.departmentId, label: pick(locale, s.department, s.departmentAm) }] : [])))}
            roles={unique(servants.map((s) => ({ value: s.role, label: pick(locale, s.role, s.roleAm) })))}
          />
        )}
      </section>
    </ShowcaseGate>
  );
}
