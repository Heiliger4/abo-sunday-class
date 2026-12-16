import Form from "next/form";
import Link from "next/link";
import { and, asc, eq, isNull } from "drizzle-orm";
import { Plus, UserMinus } from "lucide-react";
import { SelectMenu } from "@/components/ui/select-menu";
import { ConfirmAction, FormDialog } from "@/components/portal/forms";
import { StudentPicker } from "@/components/portal/student-picker";
import { EmptyState, PageHeader, Panel, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { candidateStudents } from "@/domain/people";
import { pick } from "@/i18n";
import { rosterForSection } from "@/lib/access";
import { portalPage } from "@/lib/page";
import { inScope, isCourseAdmin } from "@/lib/permissions";
import { enrollAction, unenrollAction } from "@/server/admin";

export default async function EnrollmentsPage({ searchParams }: PageProps<"/[lang]/portal/admin/enrollments">) {
  const { t, locale, user, p } = await portalPage(isCourseAdmin);
  const sp = await searchParams;
  const all = await db
    .select({ id: schema.section.id, name: schema.section.name, level: schema.level.name, levelAm: schema.level.nameAm, capacity: schema.section.capacity, yearId: schema.section.academicYearId, levelId: schema.section.levelId })
    .from(schema.section)
    .innerJoin(schema.level, eq(schema.level.id, schema.section.levelId))
    .innerJoin(schema.academicYear, eq(schema.academicYear.id, schema.section.academicYearId))
    .where(and(eq(schema.academicYear.isCurrent, true), isNull(schema.section.archivedAt)))
    .orderBy(asc(schema.level.sortOrder), asc(schema.section.name));
  const sections = all.filter((s) => inScope(user.grants.course, s.levelId));
  const sectionId = typeof sp.section === "string" && sections.some((s) => s.id === sp.section) ? sp.section : sections[0]?.id;
  const section = sections.find((s) => s.id === sectionId);
  const label = (s: (typeof sections)[number]) => `${pick(locale, s.level, s.levelAm)} · ${s.name}`;

  const roster = sectionId ? await rosterForSection(sectionId) : [];
  // Only students without a class this year: everyone else is moved with a transfer, so the old place stays on record.
  const candidates = section ? (await candidateStudents(user, "section", section.id, section.yearId)).map((c) => ({ id: c.id, name: pick(locale, c.name, c.nameAm), nameAm: c.nameAm, username: c.username })) : [];

  return (
    <>
      <PageHeader title={t.academic.enrollments} />
      {sections.length === 0 ? (
        <EmptyState title={t.portal.empty.noCurrentYear} />
      ) : (
        <>
          <Form action={p("/admin/enrollments")} className="mb-5 flex gap-2">
            <SelectMenu name="section" defaultValue={sectionId} options={sections.map((s) => ({ value: s.id, label: label(s) }))} submitOnChange className="max-w-sm" aria-label={t.academic.selectSection} />
            <Button type="submit" variant="secondary">
              {t.common.open}
            </Button>
          </Form>
          {section ? (
            <Panel
              title={
                <span className="flex items-center gap-2">
                  {label(section)}
                  <Pill tone="primary">
                    {roster.length}
                    {section.capacity ? ` / ${section.capacity}` : ""}
                  </Pill>
                </span>
              }
              actions={
                <>
                <Button variant="outline" asChild><Link href={p(`/units/section/${section.id}`)}>{t.pillars.units.timetable}, {t.pillars.units.teachers}</Link></Button>
                <FormDialog
                  title={`${t.academic.enroll} · ${label(section)}`}
                  action={enrollAction}
                  submitLabel={t.academic.enroll}
                  trigger={<Button><Plus className="size-4" />{t.academic.enroll}</Button>}
                >
                  <input type="hidden" name="sectionId" value={section.id} />
                  <StudentPicker students={candidates} searchLabel={t.common.search} />
                </FormDialog>
                </>
              }
              bodyClassName="p-0"
            >
              {roster.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">{t.common.noResults}</p>
              ) : (
                <ul className="divide-y divide-border">
                  {roster.map((s, i) => (
                    <li key={s.id} className="flex items-center justify-between px-5 py-2.5">
                      <span className="flex items-center gap-3">
                        <span className="w-6 text-right text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                        <span>
                          <Link href={p(`/students/${s.id}`)} className="font-medium hover:text-primary">{pick(locale, s.name, s.nameAm)}</Link> <span className="text-xs text-muted-foreground">@{s.username}</span>
                        </span>
                      </span>
                      <ConfirmAction
                        action={unenrollAction}
                        fields={{ id: s.enrollmentId }}
                        title={`${t.academic.remove}: ${s.name}`}
                        description={t.pillars.profile360.leaveConfirm}
                        confirmLabel={t.academic.remove}
                        cancelLabel={t.common.cancel}
                        trigger={<Button variant="ghost" size="icon" aria-label={t.academic.remove}><UserMinus className="size-4 text-destructive" /></Button>}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          ) : null}
        </>
      )}
    </>
  );
}
