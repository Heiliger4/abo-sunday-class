import Form from "next/form";
import { and, asc, eq, inArray, notInArray } from "drizzle-orm";
import { Plus, UserMinus } from "lucide-react";
import { selectClass } from "@/components/portal/fields";
import { ConfirmAction, FormDialog } from "@/components/portal/forms";
import { StudentPicker } from "@/components/portal/student-picker";
import { EmptyState, PageHeader, Panel, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { pick } from "@/i18n";
import { rosterForSection } from "@/lib/access";
import { portalPage } from "@/lib/page";
import { enrollAction, unenrollAction } from "@/server/admin";

export default async function EnrollmentsPage({ searchParams }: PageProps<"/[lang]/portal/admin/enrollments">) {
  const { t, locale, p } = await portalPage(["admin"]);
  const sp = await searchParams;
  const sections = await db
    .select({ id: schema.section.id, name: schema.section.name, level: schema.level.name, levelAm: schema.level.nameAm, capacity: schema.section.capacity, yearId: schema.section.academicYearId })
    .from(schema.section)
    .innerJoin(schema.level, eq(schema.level.id, schema.section.levelId))
    .innerJoin(schema.academicYear, eq(schema.academicYear.id, schema.section.academicYearId))
    .where(eq(schema.academicYear.isCurrent, true))
    .orderBy(asc(schema.level.sortOrder), asc(schema.section.name));
  const sectionId = typeof sp.section === "string" && sections.some((s) => s.id === sp.section) ? sp.section : sections[0]?.id;
  const section = sections.find((s) => s.id === sectionId);
  const label = (s: (typeof sections)[number]) => `${pick(locale, s.level, s.levelAm)} · ${s.name}`;

  const roster = sectionId ? await rosterForSection(sectionId) : [];
  // Students not yet in any class this year are listed first.
  const yearSectionIds = sections.map((s) => s.id);
  const [unplaced, others] = sectionId
    ? await Promise.all([
        db
          .select({ id: schema.user.id, name: schema.user.name, username: schema.user.username })
          .from(schema.user)
          .where(
            and(
              eq(schema.user.role, "student"),
              eq(schema.user.banned, false),
              notInArray(
                schema.user.id,
                db
                  .select({ id: schema.enrollment.studentId })
                  .from(schema.enrollment)
                  .where(and(eq(schema.enrollment.status, "active"), inArray(schema.enrollment.sectionId, yearSectionIds))),
              ),
            ),
          )
          .orderBy(asc(schema.user.name)),
        db
          .select({ id: schema.user.id, name: schema.user.name, username: schema.user.username })
          .from(schema.user)
          .where(
            and(
              eq(schema.user.role, "student"),
              notInArray(schema.user.id, db.select({ id: schema.enrollment.studentId }).from(schema.enrollment).where(eq(schema.enrollment.sectionId, sectionId))),
            ),
          )
          .orderBy(asc(schema.user.name)),
      ])
    : [[], []];
  const unplacedIds = new Set(unplaced.map((u) => u.id));
  const candidates = [
    ...unplaced.map((u) => ({ ...u, note: "★" })),
    ...others.filter((o) => !unplacedIds.has(o.id)).map((o) => ({ ...o, note: null })),
  ];

  return (
    <>
      <PageHeader title={t.academic.enrollments} />
      {sections.length === 0 ? (
        <EmptyState title={t.portal.empty.noCurrentYear} />
      ) : (
        <>
          <Form action={p("/admin/enrollments")} className="mb-5 flex gap-2">
            <select name="section" defaultValue={sectionId} className={`${selectClass} max-w-sm`} aria-label={t.academic.selectSection}>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {label(s)}
                </option>
              ))}
            </select>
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
                <FormDialog
                  title={`${t.academic.enroll} · ${label(section)}`}
                  action={enrollAction}
                  submitLabel={t.academic.enroll}
                  trigger={<Button><Plus className="size-4" />{t.academic.enroll}</Button>}
                >
                  <input type="hidden" name="sectionId" value={section.id} />
                  <StudentPicker students={candidates} searchLabel={t.common.search} />
                </FormDialog>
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
                          <span className="font-medium">{s.name}</span> <span className="text-xs text-muted-foreground">@{s.username}</span>
                        </span>
                      </span>
                      <ConfirmAction
                        action={unenrollAction}
                        fields={{ id: s.enrollmentId }}
                        title={t.academic.remove}
                        description={s.name}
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
