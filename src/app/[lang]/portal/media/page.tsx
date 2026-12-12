import Link from "next/link";
import { and, count, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { CalendarDays, FilePen, ListOrdered, Megaphone, NotebookPen, Plus } from "lucide-react";
import { EmptyState, PageHeader, Panel, Pill, StatCard } from "@/components/portal/ui";
import { Button } from "@/components/ui/button";
import { db, schema } from "@/db";
import { formatDate, formatDateTime, pick } from "@/i18n";
import { portalPage } from "@/lib/page";
import { addisToday } from "@/lib/programs";
import { displayName } from "@/lib/session";

export default async function MediaDashboard() {
  const { t, locale, user, p, now } = await portalPage(["media", "admin"]);
  const today = addisToday(now);
  const [[pub], [drafts], [programs], [ann], recent, nextPrograms] = await Promise.all([
    db.select({ n: count() }).from(schema.blogPost).where(and(eq(schema.blogPost.status, "published"), sql`${schema.blogPost.publishedAt} <= now()`)),
    db.select({ n: count() }).from(schema.blogPost).where(eq(schema.blogPost.status, "draft")),
    db.select({ n: count() }).from(schema.dayProgram).where(gte(schema.dayProgram.date, today)),
    db.select({ n: count() }).from(schema.announcement).where(inArray(schema.announcement.audience, ["public", "all"])),
    db.select().from(schema.blogPost).orderBy(desc(schema.blogPost.updatedAt)).limit(6),
    db.select().from(schema.dayProgram).where(gte(schema.dayProgram.date, today)).orderBy(schema.dayProgram.date).limit(5),
  ]);
  return (
    <>
      <PageHeader
        title={`${t.portal.welcome}, ${displayName(locale, user).split(" ")[0]}`}
        subtitle={t.portal.greeting}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href={p("/media/posts/new")}><Plus className="size-4" /> {t.blog.newPost}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={p("/media/programs/new")}><ListOrdered className="size-4" /> {t.programs.newProgram}</Link>
            </Button>
          </div>
        }
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard index={0} label={t.blog.statusPublished} value={pub.n} icon={<NotebookPen className="size-5" />} />
        <StatCard index={1} label={t.blog.statusDraft} value={drafts.n} icon={<FilePen className="size-5" />} tone="gold" />
        <StatCard index={2} label={t.programs.upcoming} value={programs.n} icon={<CalendarDays className="size-5" />} tone="green" />
        <StatCard index={3} label={t.nav.announcements} value={ann.n} icon={<Megaphone className="size-5" />} tone="blue" />
      </div>
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title={t.blog.posts} actions={<Link href={p("/media/posts")} className="text-sm text-primary hover:underline dark:text-gold">{t.common.viewAll}</Link>}>
          {recent.length === 0 ? (
            <EmptyState title={t.blog.noPosts} />
          ) : (
            <ul className="divide-y divide-border">
              {recent.map((r) => (
                <li key={r.id}>
                  <Link href={p(`/media/posts/${r.id}`)} className="flex items-center justify-between gap-3 py-2.5 hover:text-primary">
                    <span className="truncate font-medium">{pick(locale, r.titleEn, r.titleAm)}</span>
                    <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                      {formatDateTime(locale, r.updatedAt)}
                      {r.status === "published" ? <Pill tone="green">{t.blog.statusPublished}</Pill> : <Pill>{t.blog.statusDraft}</Pill>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={t.programs.upcoming} actions={<Link href={p("/media/programs")} className="text-sm text-primary hover:underline dark:text-gold">{t.common.viewAll}</Link>}>
          {nextPrograms.length === 0 ? (
            <EmptyState title={t.programs.empty} />
          ) : (
            <ul className="divide-y divide-border">
              {nextPrograms.map((r) => (
                <li key={r.id}>
                  <Link href={p(`/media/programs/${r.id}`)} className="flex items-center justify-between gap-3 py-2.5 hover:text-primary">
                    <span className="truncate font-medium">{pick(locale, r.titleEn, r.titleAm)}</span>
                    <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                      {formatDate(locale, r.date, { weekday: "short", day: "numeric", month: "short" })}
                      {r.published ? <Pill tone="green">{t.common.published}</Pill> : <Pill>{t.common.draft}</Pill>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
