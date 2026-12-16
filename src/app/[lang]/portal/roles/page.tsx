import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { GraduationCap, ShieldCheck, UserMinus } from "lucide-react";
import { SelectField, TextField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog } from "@/components/portal/forms";
import { RoleFields } from "@/components/portal/role-form";
import { EmptyState, PageHeader, Panel, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { listTeachers } from "@/domain/people";
import { addisToday, formatDate, pick } from "@/i18n";
import { portalPage } from "@/lib/page";
import { isMain } from "@/lib/permissions";
import { assignAdminAction, endAdminAction, teacherProfileAction } from "@/server/pillars";

export default async function RolesPage() {
  const { t, locale } = await portalPage(isMain);
  const c = t.pillars;
  const L = c.roles;
  const a = schema.adminAssignment;
  const [rows, people, teachers, levels, hymns, abinets, deps] = await Promise.all([
    db
      .select({
        a, name: schema.user.name, nameAm: schema.user.nameAm, username: schema.user.username,
        scope: sql<string | null>`coalesce(${schema.level.name}, ${schema.hymnGroup.name}, ${schema.abinetLevel.name}, ${schema.serviceDepartment.name})`,
        scopeAm: sql<string | null>`coalesce(${schema.level.nameAm}, ${schema.hymnGroup.nameAm}, ${schema.abinetLevel.nameAm}, ${schema.serviceDepartment.nameAm})`,
      })
      .from(a)
      .innerJoin(schema.user, eq(schema.user.id, a.userId))
      .leftJoin(schema.level, eq(schema.level.id, a.levelId))
      .leftJoin(schema.hymnGroup, eq(schema.hymnGroup.id, a.hymnGroupId))
      .leftJoin(schema.abinetLevel, eq(schema.abinetLevel.id, a.abinetLevelId))
      .leftJoin(schema.serviceDepartment, eq(schema.serviceDepartment.id, a.departmentId))
      .orderBy(asc(a.role), desc(a.createdAt)),
    db.select({ id: schema.user.id, name: schema.user.name, nameAm: schema.user.nameAm, username: schema.user.username, role: schema.user.role }).from(schema.user).where(and(ne(schema.user.role, "admin"), sql`coalesce(${schema.user.banned}, false) = false`)).orderBy(sql`${schema.user.role} = 'student'`, asc(schema.user.name)),
    listTeachers(),
    db.select().from(schema.level).orderBy(asc(schema.level.sortOrder)),
    db.select().from(schema.hymnGroup).where(eq(schema.hymnGroup.status, "active")).orderBy(asc(schema.hymnGroup.sortOrder)),
    db.select().from(schema.abinetLevel).where(eq(schema.abinetLevel.status, "active")).orderBy(asc(schema.abinetLevel.sortOrder)),
    db.select().from(schema.serviceDepartment).where(eq(schema.serviceDepartment.status, "active")).orderBy(asc(schema.serviceDepartment.sortOrder)),
  ]);
  const options = (xs: { id: string; name: string; nameAm: string | null }[]) => xs.map((x) => ({ value: x.id, label: pick(locale, x.name, x.nameAm) }));
  const person = (x: (typeof people)[number]) => ({ value: x.id, label: `${pick(locale, x.name, x.nameAm)} (${t.roles[x.role as "staff"]}, @${x.username})` });
  const teaching = new Set(teachers.map((x) => x.id));
  const active = rows.filter((r) => r.a.status === "active");
  const ended = rows.filter((r) => r.a.status === "ended");
  const scopeText = (r: (typeof rows)[number]) => (r.a.role === "content" ? "" : r.scope ? pick(locale, r.scope, r.scopeAm) : L.scopeAll);

  return (
    <>
      <PageHeader
        title={L.title}
        subtitle={L.subtitle}
        actions={
          people.length ? (
            <FormDialog title={L.assign} action={assignAdminAction} submitLabel={t.common.save} trigger={<Button><ShieldCheck className="size-4" /> {L.assign}</Button>}>
              <RoleFields L={L} people={people.map(person)} scopes={{ course: options(levels), hymn: options(hymns), abinet: options(abinets), department: options(deps) }} today={addisToday()} />
            </FormDialog>
          ) : null
        }
      />
      {active.length === 0 ? <EmptyState title={L.none} /> : null}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {active.map((r) => (
          <div key={r.a.id} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="min-w-0">
              <p className="truncate font-medium">{pick(locale, r.name, r.nameAm)} <span className="text-xs text-muted-foreground">@{r.username}</span></p>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                <Pill tone="primary">{L.roles[r.a.role]}</Pill> {scopeText(r)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{formatDate(locale, r.a.startDate)}{r.a.endDate ? ` - ${formatDate(locale, r.a.endDate)}` : ""}</p>
            </div>
            <ConfirmAction action={endAdminAction} fields={{ id: r.a.id }} title={`${L.end}: ${r.name}`} description={L.endBody} confirmLabel={L.end} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="icon" aria-label={`${L.end}: ${r.name}`}><UserMinus className="size-4 text-destructive" /></Button>} />
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{L.mainNote}</p>
      {ended.length ? (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer font-medium">{L.ended} ({ended.length})</summary>
          <ul className="mt-2 space-y-1">
            {ended.map((r) => (
              <li key={r.a.id} className="text-muted-foreground">{pick(locale, r.name, r.nameAm)}: {L.roles[r.a.role]} {scopeText(r)} ({formatDate(locale, r.a.startDate)} - {formatDate(locale, r.a.endDate)})</li>
            ))}
          </ul>
        </details>
      ) : null}

      <Panel
        className="mt-8"
        title={L.teachers}
        hint={L.teachersHint}
        actions={
          <FormDialog title={L.makeTeacher} action={teacherProfileAction} submitLabel={t.common.save} trigger={<Button variant="outline"><GraduationCap className="size-4" /> {L.makeTeacher}</Button>}>
            <input type="hidden" name="active" value="true" />
            <SelectField label={L.person} name="userId" required options={people.filter((x) => !teaching.has(x.id)).map(person)} />
            <TextField label={L.specialties} name="specialties" />
          </FormDialog>
        }
      >
        <ul className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
          {teachers.map((x) => (
            <li key={x.id} className="flex items-center justify-between border-b border-border py-2 text-sm">
              {pick(locale, x.name, x.nameAm)}
              <ConfirmAction action={teacherProfileAction} fields={{ userId: x.id, active: "false" }} title={`${L.stopTeaching}: ${x.name}`} description={c.units.endTeacherBody} confirmLabel={L.stopTeaching} cancelLabel={t.common.cancel} trigger={<Button variant="ghost" size="sm">{L.stopTeaching}</Button>} />
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
