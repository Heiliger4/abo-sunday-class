import Form from "next/form";
import { and, asc, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { KeyRound, Pencil, Plus, Power, Search } from "lucide-react";
import { selectClass, SelectField, TextField } from "@/components/portal/fields";
import { ConfirmAction, FormDialog } from "@/components/portal/forms";
import { PasswordField } from "@/components/portal/password-field";
import { EmptyState, PageHeader, Pagination, Pill } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { db, schema } from "@/db";
import { formatDate, pick } from "@/i18n";
import { portalPage } from "@/lib/page";
import {
  createUserAction,
  resetPasswordAction,
  setUserActiveAction,
  updateUserAction,
} from "@/server/admin";

const PAGE_SIZE = 20;

export default async function UsersPage({ searchParams }: PageProps<"/[lang]/portal/admin/users">) {
  const { t, locale, user: me, p } = await portalPage(["admin"]);
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const role = typeof sp.role === "string" && ["admin", "teacher", "student", "media"].includes(sp.role) ? sp.role : "";
  const status = sp.status === "inactive" ? "inactive" : sp.status === "active" ? "active" : "";
  const sort = sp.sort === "new" ? "new" : "name";
  const page = Math.max(1, Number.parseInt(String(sp.page ?? "1"), 10) || 1);

  const conds: SQL[] = [];
  if (q) {
    const like = `%${q.replace(/[%_]/g, "\\$&")}%`;
    conds.push(or(ilike(schema.user.name, like), ilike(schema.user.username, like), ilike(schema.user.nameAm, like))!);
  }
  if (role) conds.push(eq(schema.user.role, role));
  if (status) conds.push(eq(schema.user.banned, status === "inactive"));
  const where = conds.length ? and(...conds) : undefined;

  const [rows, [{ n: total }], sections] = await Promise.all([
    db
      .select()
      .from(schema.user)
      .where(where)
      .orderBy(sort === "new" ? desc(schema.user.createdAt) : asc(schema.user.name))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(schema.user).where(where),
    db
      .select({ id: schema.section.id, name: schema.section.name, level: schema.level.name, levelAm: schema.level.nameAm })
      .from(schema.section)
      .innerJoin(schema.level, eq(schema.level.id, schema.section.levelId))
      .innerJoin(schema.academicYear, eq(schema.academicYear.id, schema.section.academicYearId))
      .where(eq(schema.academicYear.isCurrent, true))
      .orderBy(asc(schema.level.sortOrder), asc(schema.section.name)),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const roleOptions = (["student", "teacher", "media", "admin"] as const).map((r) => ({ value: r, label: t.roles[r] }));
  const qs = (over: Record<string, string | number>) => {
    const u = new URLSearchParams({ ...(q && { q }), ...(role && { role }), ...(status && { status }), ...(sort !== "name" && { sort }) });
    for (const [k, v] of Object.entries(over)) u.set(k, String(v));
    return `${p("/admin/users")}?${u}`;
  };

  return (
    <>
      <PageHeader
        title={t.users.title}
        subtitle={t.users.subtitle}
        actions={
          <FormDialog
            title={t.users.newUser}
            action={createUserAction}
            submitLabel={t.common.create}
            pendingLabel={t.common.saving}
            trigger={
              <Button>
                <Plus className="size-4" /> {t.users.newUser}
              </Button>
            }
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label={t.users.fullName} name="name" required autoComplete="off" />
              <TextField label={t.users.fullNameAm} name="nameAm" lang="am" autoComplete="off" />
              <TextField
                label={t.users.username}
                name="username"
                required
                pattern="[a-zA-Z0-9._\-]{3,32}"
                autoCapitalize="none"
                autoComplete="off"
                hint="a-z 0-9 . _ -"
              />
              <SelectField label={t.users.role} name="role" options={roleOptions} defaultValue="student" />
              <TextField label={t.users.phone} name="phone" type="tel" />
              <TextField label={t.users.email} name="email" type="email" />
            </div>
            <PasswordField name="password" label={t.users.initialPassword} generateLabel={t.users.generate} />
            <SelectField
              label={`${t.users.assignSection} (${t.roles.student})`}
              name="sectionId"
              placeholder={t.common.none}
              options={sections.map((s) => ({ value: s.id, label: `${pick(locale, s.level, s.levelAm)} · ${s.name}` }))}
            />
          </FormDialog>
        }
      />

      <Form action={p("/admin/users")} className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder={t.common.search} className="pl-9" />
        </div>
        <select name="role" defaultValue={role} className={`${selectClass} w-40`} aria-label={t.users.role}>
          <option value="">{t.common.all}</option>
          {roleOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={status} className={`${selectClass} w-36`} aria-label={t.common.status}>
          <option value="">{t.common.all}</option>
          <option value="active">{t.common.active}</option>
          <option value="inactive">{t.users.deactivated}</option>
        </select>
        <select name="sort" defaultValue={sort} className={`${selectClass} w-36`} aria-label="Sort">
          <option value="name">A → Z</option>
          <option value="new">{t.users.lastLogin} ↓</option>
        </select>
        <Button type="submit" variant="secondary">
          {t.common.filter}
        </Button>
      </Form>

      {rows.length === 0 ? (
        <EmptyState title={t.common.noResults} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>{t.common.name}</TableHead>
                <TableHead>{t.users.username}</TableHead>
                <TableHead>{t.users.role}</TableHead>
                <TableHead>{t.common.status}</TableHead>
                <TableHead className="hidden md:table-cell">{t.users.lastLogin}</TableHead>
                <TableHead className="text-right">{t.common.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((u) => (
                <TableRow key={u.id} className="transition-colors">
                  <TableCell>
                    <div className="font-medium">{u.name}</div>
                    {u.nameAm ? <div className="text-xs text-muted-foreground">{u.nameAm}</div> : null}
                  </TableCell>
                  <TableCell className="font-mono text-sm">{u.username}</TableCell>
                  <TableCell>
                    <Pill tone={u.role === "admin" ? "primary" : u.role === "teacher" ? "gold" : u.role === "media" ? "green" : "muted"}>
                      {t.roles[u.role as "admin"]}
                    </Pill>
                  </TableCell>
                  <TableCell>
                    {u.banned ? <Pill tone="red">{t.users.deactivated}</Pill> : <Pill tone="green">{t.common.active}</Pill>}
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground md:table-cell">{formatDate(locale, u.createdAt)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <FormDialog
                        title={`${t.common.edit}: ${u.name}`}
                        action={updateUserAction}
                        submitLabel={t.common.save}
                        trigger={
                          <Button variant="ghost" size="icon" aria-label={t.common.edit} title={t.common.edit}>
                            <Pencil className="size-4" />
                          </Button>
                        }
                      >
                        <input type="hidden" name="userId" value={u.id} />
                        <TextField label={t.users.fullName} name="name" defaultValue={u.name} required />
                        <TextField label={t.users.fullNameAm} name="nameAm" defaultValue={u.nameAm ?? ""} />
                        <TextField label={t.users.phone} name="phone" defaultValue={u.phone ?? ""} />
                        <SelectField label={t.users.role} name="role" options={roleOptions} defaultValue={u.role} disabled={u.id === me.id} />
                        {u.id === me.id ? <input type="hidden" name="role" value={u.role} /> : null}
                      </FormDialog>
                      {u.id !== me.id ? (
                        <>
                          <FormDialog
                            title={`${t.users.resetPassword}: ${u.username}`}
                            action={resetPasswordAction}
                            submitLabel={t.users.resetPassword}
                            trigger={
                              <Button variant="ghost" size="icon" aria-label={t.users.resetPassword} title={t.users.resetPassword}>
                                <KeyRound className="size-4" />
                              </Button>
                            }
                          >
                            <input type="hidden" name="userId" value={u.id} />
                            <PasswordField name="password" label={t.users.newPassword} generateLabel={t.users.generate} />
                          </FormDialog>
                          <ConfirmAction
                            action={setUserActiveAction}
                            fields={{ userId: u.id, active: u.banned ? "true" : "false" }}
                            title={u.banned ? t.users.activate : t.users.deactivate}
                            description={`${u.name} (@${u.username})`}
                            confirmLabel={u.banned ? t.users.activate : t.users.deactivate}
                            cancelLabel={t.common.cancel}
                            destructive={!u.banned}
                            trigger={
                              <Button
                                variant="ghost"
                                size="icon"
                                aria-label={u.banned ? t.users.activate : t.users.deactivate}
                                title={u.banned ? t.users.activate : t.users.deactivate}
                                className={u.banned ? "text-liturgical-green" : "text-destructive"}
                              >
                                <Power className="size-4" />
                              </Button>
                            }
                          />
                        </>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <Pagination
        page={page}
        pageCount={pageCount}
        hrefFor={(n) => qs({ page: n })}
        labels={{ previous: t.common.previous, next: t.common.next, page: t.common.page, of: t.common.of }}
      />
    </>
  );
}
