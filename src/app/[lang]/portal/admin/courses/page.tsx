import Link from "next/link";
import { and, asc, eq, isNull } from "drizzle-orm";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { SelectField, TextAreaField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog } from "@/components/portal/forms";
import { EmptyState, PageHeader, Panel, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { listTeachers } from "@/domain/people";
import { pick } from "@/i18n";
import { coursesForTeacher } from "@/lib/access";
import { portalPage } from "@/lib/page";
import { inScope, isCourseAdmin } from "@/lib/permissions";
import { deleteCourseAction, saveCourseAction } from "@/server/admin";

export default async function AdminCoursesPage() {
  const { t, locale, user, p } = await portalPage(isCourseAdmin);
  const [courses, sections, subjects, teachers] = await Promise.all([
    coursesForTeacher(user),
    db
      .select({ id: schema.section.id, name: schema.section.name, level: schema.level.name, levelAm: schema.level.nameAm, levelId: schema.section.levelId })
      .from(schema.section)
      .innerJoin(schema.level, eq(schema.level.id, schema.section.levelId))
      .innerJoin(schema.academicYear, eq(schema.academicYear.id, schema.section.academicYearId))
      .where(and(eq(schema.academicYear.isCurrent, true), isNull(schema.section.archivedAt)))
      .orderBy(asc(schema.level.sortOrder), asc(schema.section.name)),
    db.select().from(schema.subject).orderBy(asc(schema.subject.code)),
    listTeachers(),
  ]);
  const sectionOpts = sections.filter((s) => inScope(user.grants.course, s.levelId)).map((s) => ({ value: s.id, label: `${pick(locale, s.level, s.levelAm)} · ${s.name}` }));
  const subjectOpts = subjects.map((s) => ({ value: s.id, label: `${s.code} · ${pick(locale, s.name, s.nameAm)}` }));
  const teacherOpts = teachers.map((x) => ({ value: x.id, label: pick(locale, x.name, x.nameAm) }));
  const form = (c?: (typeof courses)[number]) => (
    <>
      {c ? <input type="hidden" name="id" value={c.id} /> : null}
      <SelectField label={t.academic.section} name="sectionId" options={sectionOpts} defaultValue={c?.sectionId} required />
      <SelectField label={t.academic.subject} name="subjectId" options={subjectOpts} defaultValue={c?.subjectId} required />
      <SelectField label={t.academic.teacher} name="teacherId" options={teacherOpts} placeholder={t.academic.unassigned} defaultValue={c?.teacherId ?? ""} />
      <TextAreaField label={t.common.description} name="description" defaultValue={c?.description ?? ""} rows={3} />
    </>
  );
  const groups = new Map<string, typeof courses>();
  for (const c of courses) {
    const k = `${pick(locale, c.levelName, c.levelNameAm)} · ${c.sectionName}`;
    groups.set(k, [...(groups.get(k) ?? []), c]);
  }
  return (
    <>
      <PageHeader
        title={t.academic.courses}
        actions={
          sections.length && subjects.length ? (
            <FormDialog title={t.academic.newCourse} action={saveCourseAction} submitLabel={t.common.create} trigger={<Button><Plus className="size-4" />{t.academic.newCourse}</Button>}>
              {form()}
            </FormDialog>
          ) : null
        }
      />
      {courses.length === 0 ? <EmptyState title={t.common.noResults} /> : null}
      <div className="space-y-5">
        {[...groups.entries()].map(([g, list]) => (
          <Panel key={g} title={g} bodyClassName="p-0">
            <ul className="divide-y divide-border">
              {list.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="rounded-md bg-primary/10 px-2 py-1 font-mono text-xs font-semibold text-primary dark:text-gold">{c.subjectCode}</span>
                    <div>
                      <p className="font-medium">{pick(locale, c.subjectName, c.subjectNameAm)}</p>
                      <p className="text-xs text-muted-foreground">{c.teacherName ? pick(locale, c.teacherName, c.teacherNameAm) : <Pill tone="red">{t.academic.unassigned}</Pill>}</p>
                    </div>
                  </div>
                  <div className="flex items-center">
                    <Button asChild variant="ghost" size="sm">
                      <Link href={p(`/teacher/courses/${c.id}`)}>
                        <ExternalLink className="size-4" /> {t.common.open}
                      </Link>
                    </Button>
                    <FormDialog title={c.subjectName} action={saveCourseAction} submitLabel={t.common.save} trigger={<Button variant="ghost" size="icon" aria-label={t.common.edit}><Pencil className="size-4" /></Button>}>
                      {form(c)}
                    </FormDialog>
                    <ConfirmAction action={deleteCourseAction} fields={{ id: c.id }} title={t.common.confirmDelete} description={c.subjectName} confirmLabel={t.common.delete} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="icon" aria-label={t.common.delete}><Trash2 className="size-4 text-destructive" /></Button>} />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </>
  );
}
