import "server-only";
import { and, asc, count, desc, eq, inArray, isNull, max, ne, or, sql, type SQL } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db, schema } from "@/db";
import { audit } from "@/lib/audit";
import { ActionError, UserError } from "@/lib/errors";
import { canDraftContent, inScope, type Actor } from "@/lib/permissions";

/** Servants, history and gallery. A content module of its own: it never reads student records. */
export const SHOWCASE_TAG = "showcase";
export type ShowcaseKind = "servant" | "event" | "album" | "photo";
export const TABLES = { servant: schema.servantProfile, event: schema.historyEvent, album: schema.galleryAlbum, photo: schema.galleryPhoto } as const;
export const SHOWCASE_KINDS = Object.keys(TABLES) as ShowcaseKind[];

export type Servant = typeof schema.servantProfile.$inferSelect;
export type HistoryItem = typeof schema.historyEvent.$inferSelect;
export type Album = typeof schema.galleryAlbum.$inferSelect;
export type Photo = typeof schema.galleryPhoto.$inferSelect;

/* ─────────────────────────────── Public reads ─────────────────────────────── */

const PUBLISHED = "published" as const;
/** As arranged in the content desk: group by group (people without one last), then person by person. */
const servantOrder = [sql`${schema.servantGroup.sortOrder} asc nulls last`, asc(schema.servantGroup.createdAt), asc(schema.servantProfile.sortOrder), asc(schema.servantProfile.name)];
/** For short rows on other pages: featured people first. */
export const featuredFirst = <T extends { featured: boolean }>(xs: T[]) => [...xs.filter((x) => x.featured), ...xs.filter((x) => !x.featured)];
/** What the public may see of a servant: never the consent note, the linked account or who typed it in. */
const publicServant = {
  id: schema.servantProfile.id, name: schema.servantProfile.name, nameAm: schema.servantProfile.nameAm, photo: schema.servantProfile.photo,
  role: schema.servantProfile.role, roleAm: schema.servantProfile.roleAm, departmentId: schema.servantProfile.departmentId,
  standing: schema.servantProfile.standing, startYear: schema.servantProfile.startYear, endYear: schema.servantProfile.endYear,
  bioAm: schema.servantProfile.bioAm, bioEn: schema.servantProfile.bioEn, quoteAm: schema.servantProfile.quoteAm, quoteEn: schema.servantProfile.quoteEn,
  featured: schema.servantProfile.featured, isSample: schema.servantProfile.isSample,
  department: schema.serviceDepartment.name, departmentAm: schema.serviceDepartment.nameAm,
  groupId: schema.servantProfile.groupId, group: schema.servantGroup.name, groupAm: schema.servantGroup.nameAm,
};

export async function publishedServants() {
  "use cache";
  cacheTag(SHOWCASE_TAG);
  cacheLife("hours");
  return db
    .select(publicServant)
    .from(schema.servantProfile)
    .leftJoin(schema.serviceDepartment, eq(schema.serviceDepartment.id, schema.servantProfile.departmentId))
    .leftJoin(schema.servantGroup, eq(schema.servantGroup.id, schema.servantProfile.groupId))
    .where(eq(schema.servantProfile.status, PUBLISHED))
    .orderBy(...servantOrder);
}
export async function publishedGroups() {
  "use cache";
  cacheTag(SHOWCASE_TAG);
  cacheLife("hours");
  return db.select({ id: schema.servantGroup.id, name: schema.servantGroup.name, nameAm: schema.servantGroup.nameAm }).from(schema.servantGroup).orderBy(asc(schema.servantGroup.sortOrder), asc(schema.servantGroup.createdAt));
}
export type PublicServant = Awaited<ReturnType<typeof publishedServants>>[number];

const photoOrder = [asc(schema.galleryPhoto.sortOrder), asc(schema.galleryPhoto.createdAt)];
/** A photo is public only while its own status says so and its album is public too. */
const photoIsPublic = and(eq(schema.galleryPhoto.status, PUBLISHED), eq(schema.galleryAlbum.status, PUBLISHED));
const publicPhoto = {
  id: schema.galleryPhoto.id, image: schema.galleryPhoto.image, width: schema.galleryPhoto.width, height: schema.galleryPhoto.height,
  captionAm: schema.galleryPhoto.captionAm, captionEn: schema.galleryPhoto.captionEn, altAm: schema.galleryPhoto.altAm, altEn: schema.galleryPhoto.altEn,
  isSample: schema.galleryPhoto.isSample, albumId: schema.galleryPhoto.albumId, eventId: schema.galleryPhoto.historyEventId, servantId: schema.galleryPhoto.servantId,
  featured: schema.galleryPhoto.featured,
};
export type PublicPhoto = Pick<Photo, "id" | "image" | "width" | "height" | "captionAm" | "captionEn" | "altAm" | "altEn" | "isSample">;

export async function publishedPhotos() {
  "use cache";
  cacheTag(SHOWCASE_TAG);
  cacheLife("hours");
  return db
    .select(publicPhoto)
    .from(schema.galleryPhoto)
    .innerJoin(schema.galleryAlbum, eq(schema.galleryAlbum.id, schema.galleryPhoto.albumId))
    .where(photoIsPublic)
    .orderBy(...photoOrder);
}

export async function publishedHistory() {
  "use cache";
  cacheTag(SHOWCASE_TAG);
  cacheLife("hours");
  const h = schema.historyEvent;
  return db
    .select({ id: h.id, titleAm: h.titleAm, titleEn: h.titleEn, dateLabel: h.dateLabel, dateLabelEn: h.dateLabelEn, year: h.year, descriptionAm: h.descriptionAm, descriptionEn: h.descriptionEn, category: h.category, photo: h.photo, featured: h.featured, isSample: h.isSample })
    .from(h)
    .where(eq(h.status, PUBLISHED))
    .orderBy(asc(h.year), asc(h.sortOrder));
}
export type PublicEvent = Awaited<ReturnType<typeof publishedHistory>>[number];

/** Published albums with their first photo and number of photos. Empty albums are left out. */
export async function publishedAlbums() {
  const [albums, photos] = await Promise.all([albumRows(), publishedPhotos()]);
  return albums.flatMap((a) => {
    const mine = photos.filter((p) => p.albumId === a.id);
    return mine.length ? [{ ...a, cover: mine.find((p) => p.featured) ?? mine[0], count: mine.length }] : [];
  });
}
async function albumRows() {
  "use cache";
  cacheTag(SHOWCASE_TAG);
  cacheLife("hours");
  const a = schema.galleryAlbum;
  return db
    .select({ id: a.id, titleAm: a.titleAm, titleEn: a.titleEn, descriptionAm: a.descriptionAm, descriptionEn: a.descriptionEn, eventDate: a.eventDate, category: a.category, featured: a.featured, isSample: a.isSample })
    .from(a)
    .where(eq(a.status, PUBLISHED))
    .orderBy(desc(a.featured), asc(a.sortOrder), desc(a.eventDate));
}
export type PublicAlbum = Awaited<ReturnType<typeof publishedAlbums>>[number];

/** Which of the three pages have something to show. Links to empty pages are left out until they do. */
export async function showcaseFilled() {
  const [s, h, g] = await Promise.all([publishedServants(), publishedHistory(), publishedAlbums()]);
  return { servants: s.length > 0, history: h.length > 0, gallery: g.length > 0 };
}

/** Is this image file on a public page right now? Asked on every request, so unpublishing works at once. */
export async function imageIsPublic(key: string) {
  const full = key.replace(/-s\.webp$/, ".webp");
  const [a, b, c] = await Promise.all([
    db.select({ x: sql`1` }).from(schema.servantProfile).where(and(eq(schema.servantProfile.photo, full), eq(schema.servantProfile.status, PUBLISHED))).limit(1),
    db.select({ x: sql`1` }).from(schema.historyEvent).where(and(eq(schema.historyEvent.photo, full), eq(schema.historyEvent.status, PUBLISHED))).limit(1),
    db.select({ x: sql`1` }).from(schema.galleryPhoto).innerJoin(schema.galleryAlbum, eq(schema.galleryAlbum.id, schema.galleryPhoto.albumId)).where(and(eq(schema.galleryPhoto.image, full), photoIsPublic)).limit(1),
  ]);
  return a.length + b.length + c.length > 0;
}

/** The groups in the church's order. */
export const servantGroups = () => db.select().from(schema.servantGroup).orderBy(asc(schema.servantGroup.sortOrder), asc(schema.servantGroup.createdAt));

export async function saveServantGroup(actor: Actor, id: string | null, v: { name: string; nameAm: string | null; sortOrder: number }) {
  if (!actor.grants.content) throw new ActionError("forbidden");
  const g = schema.servantGroup;
  await db.transaction(async (tx) => {
    const [row] = id ? await tx.update(g).set(v).where(eq(g.id, id)).returning({ id: g.id }) : await tx.insert(g).values(v).returning({ id: g.id });
    await audit({ actorId: actor.id, action: id ? "servant_group.update" : "servant_group.create", entity: "servant_group", entityId: row?.id, after: v }, tx);
  });
}

/** Moves a group one place earlier or later on the page, and numbers them all 1, 2, 3 … again. */
export async function moveServantGroup(actor: Actor, id: string, by: -1 | 1) {
  if (!actor.grants.content) throw new ActionError("forbidden");
  const g = schema.servantGroup;
  await db.transaction(async (tx) => {
    const ids = (await tx.select({ id: g.id }).from(g).orderBy(asc(g.sortOrder), asc(g.createdAt)).for("update")).map((x) => x.id);
    const from = ids.indexOf(id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    for (const [i, x] of ids.entries()) await tx.update(g).set({ sortOrder: i + 1 }).where(eq(g.id, x));
    await audit({ actorId: actor.id, action: "servant_group.move", entity: "servant_group", entityId: id, after: { place: to + 1 } }, tx);
  });
}

/** Moves a servant one place earlier or later among the people of the same group. */
export async function moveServant(actor: Actor, id: string, by: -1 | 1) {
  if (!actor.grants.content) throw new ActionError("forbidden");
  const s = schema.servantProfile;
  await db.transaction(async (tx) => {
    const [me] = await tx.select({ groupId: s.groupId }).from(s).where(eq(s.id, id));
    if (!me) throw new ActionError("not_found");
    const ids = (
      await tx.select({ id: s.id }).from(s).where(and(me.groupId ? eq(s.groupId, me.groupId) : isNull(s.groupId), ne(s.status, "archived"))).orderBy(asc(s.sortOrder), asc(s.name)).for("update")
    ).map((x) => x.id);
    const from = ids.indexOf(id);
    const to = from + by;
    if (from < 0 || to < 0 || to >= ids.length) return;
    [ids[from], ids[to]] = [ids[to], ids[from]];
    for (const [i, x] of ids.entries()) await tx.update(s).set({ sortOrder: i + 1 }).where(eq(s.id, x));
    await audit({ actorId: actor.id, action: "servant.move", entity: "showcase_servant", entityId: id, after: { place: to + 1 } }, tx);
  });
}

/** Its servants stay; they are shown under "Other servants" until they get a new group. */
export async function deleteServantGroup(actor: Actor, id: string) {
  if (!actor.grants.main) throw new ActionError("forbidden");
  await db.transaction(async (tx) => {
    const [row] = await tx.delete(schema.servantGroup).where(eq(schema.servantGroup.id, id)).returning();
    await audit({ actorId: actor.id, action: "servant_group.delete", entity: "servant_group", entityId: id, before: row }, tx);
  });
}

/* ─────────────────────────────── Managing ─────────────────────────────── */

/** Content admins work on everything; a department admin only on servants and albums of their own department. */
export function mayDraft(actor: Actor, kind: ShowcaseKind, departmentId: string | null) {
  if (actor.grants.content) return true;
  return kind !== "event" && !!departmentId && inScope(actor.grants.department, departmentId);
}

export async function loadItem(actor: Actor, kind: ShowcaseKind, id: string) {
  if (!canDraftContent(actor) || !/^[0-9a-f-]{36}$/i.test(id)) throw new ActionError("forbidden");
  const table = TABLES[kind] as typeof schema.servantProfile;
  const [row] = await db.select().from(table).where(eq(table.id, id));
  if (!row) throw new ActionError("not_found");
  let dep: string | null = "departmentId" in row ? row.departmentId : null;
  if (kind === "photo") {
    const [a] = await db.select({ d: schema.galleryAlbum.departmentId }).from(schema.galleryAlbum).where(eq(schema.galleryAlbum.id, (row as unknown as Photo).albumId));
    dep = a?.d ?? null;
  }
  if (!mayDraft(actor, kind, dep)) throw new ActionError("forbidden");
  return row as unknown as { servant: Servant; event: HistoryItem; album: Album; photo: Photo }[typeof kind];
}

type Values = Record<string, unknown>;

/**
 * Saves a draft. Only the main admin may change something that is already public;
 * when anyone else edits a published item it goes back to draft for a new approval.
 */
export async function saveItem(actor: Actor, kind: ShowcaseKind, id: string | null, values: Values) {
  const table = TABLES[kind] as typeof schema.servantProfile;
  const before = id ? await loadItem(actor, kind, id) : null;
  if (kind !== "photo" && !mayDraft(actor, kind, (values.departmentId as string | null) ?? null)) throw new ActionError("forbidden");
  if (kind === "photo" && !before) await loadItem(actor, "album", String(values.albumId));
  const unpublish = before?.status === "published" && (!actor.grants.main || consentGone(kind, { ...before, ...values }));
  return db.transaction(async (tx) => {
    const set = { ...values, ...(unpublish ? { status: "draft" as const } : {}) } as typeof table.$inferInsert;
    const [row] = id
      ? await tx.update(table).set(set).where(eq(table.id, id)).returning({ id: table.id })
      : await tx.insert(table).values({ ...set, status: "draft", createdBy: actor.id }).returning({ id: table.id });
    await audit({ actorId: actor.id, action: `${kind}.${id ? "update" : "create"}${unpublish ? ".unpublished" : ""}`, entity: `showcase_${kind}`, entityId: row.id, before, after: values }, tx);
    return { id: row.id, unpublished: unpublish };
  });
}

function consentGone(kind: ShowcaseKind, v: Values) {
  if (kind === "servant") return !v.consent;
  if (kind === "photo") return !v.consent || (!!v.showsMinor && !v.guardianConsent);
  return false;
}

export type Missing = "consent" | "guardianConsent" | "photo" | "amharic" | "english" | "photos";
/** What is still missing. The first two block publishing, and so do an album without photos and an item without any text. */
export function missingFor(kind: ShowcaseKind, v: Values, photoCount = 0): { missing: Missing[]; blocking: Missing[] } {
  const missing: Missing[] = [];
  const texts = { servant: ["bioAm", "bioEn"], event: ["descriptionAm", "descriptionEn"], album: ["titleAm", "titleEn"], photo: ["captionAm", "captionEn"] }[kind];
  if ((kind === "servant" || kind === "photo") && !v.consent) missing.push("consent");
  if (kind === "photo" && v.showsMinor && !v.guardianConsent) missing.push("guardianConsent");
  if ((kind === "servant" || kind === "event") && !v.photo) missing.push("photo");
  if (!v[texts[0]]) missing.push("amharic");
  if (!v[texts[1]]) missing.push("english");
  if (kind === "album" && photoCount === 0) missing.push("photos");
  const noText = missing.includes("amharic") && missing.includes("english");
  return { missing, blocking: missing.filter((m) => m === "consent" || m === "guardianConsent" || m === "photos" || (noText && (m === "amharic" || m === "english"))) };
}

/** Publishing is the main admin's decision. Taking something down, anyone who looks after it may do, at once. */
export async function setItemStatus(actor: Actor, kind: ShowcaseKind, id: string, status: "draft" | "published" | "archived") {
  const row = await loadItem(actor, kind, id);
  if (status === "published") {
    if (!actor.grants.main) throw new UserError("publishMainOnly");
    const photos = kind === "album" ? await consentedPhotos(id) : 0;
    if (missingFor(kind, row, photos).blocking.length) throw new UserError(kind === "album" ? "albumNeedsPhotos" : consentGone(kind, row) ? "consentNeeded" : "textNeeded");
  }
  const table = TABLES[kind] as typeof schema.servantProfile;
  await db.transaction(async (tx) => {
    await tx.update(table).set({ status }).where(eq(table.id, id));
    // Photos follow their album, as far as their own consent allows.
    if (kind === "album" && status === "published") {
      const p = schema.galleryPhoto;
      await tx.update(p).set({ status: "published" }).where(and(eq(p.albumId, id), eq(p.status, "draft"), eq(p.consent, true), or(eq(p.showsMinor, false), eq(p.guardianConsent, true))));
    }
    await audit({ actorId: actor.id, action: `${kind}.${status === "draft" ? "unpublish" : status === "published" ? "publish" : "archive"}`, entity: `showcase_${kind}`, entityId: id, before: { status: row.status }, after: { status } }, tx);
  });
}

async function consentedPhotos(albumId: string) {
  const p = schema.galleryPhoto;
  const [{ n }] = await db.select({ n: count() }).from(p).where(and(eq(p.albumId, albumId), sql`${p.status} <> 'archived'`, eq(p.consent, true), or(eq(p.showsMinor, false), eq(p.guardianConsent, true))));
  return n;
}

export async function nextPhotoOrder(albumId: string) {
  const [{ n }] = await db.select({ n: max(schema.galleryPhoto.sortOrder) }).from(schema.galleryPhoto).where(eq(schema.galleryPhoto.albumId, albumId));
  return (n ?? 0) + 1;
}

/** Everything this person may work on, for the content desk and the inventory report. */
export async function contentInventory(actor: Actor) {
  if (!canDraftContent(actor)) throw new ActionError("forbidden");
  const deps = actor.grants.department;
  const mine = (col: typeof schema.servantProfile.departmentId | typeof schema.galleryAlbum.departmentId): SQL | undefined =>
    actor.grants.content ? undefined : deps === "all" ? undefined : deps.length ? inArray(col as typeof schema.servantProfile.departmentId, deps) : sql`false`;
  const [servants, events, albums, photos] = await Promise.all([
    db.select().from(schema.servantProfile).where(mine(schema.servantProfile.departmentId)).orderBy(asc(schema.servantProfile.sortOrder), asc(schema.servantProfile.name)),
    actor.grants.content ? db.select().from(schema.historyEvent).orderBy(asc(schema.historyEvent.year), asc(schema.historyEvent.sortOrder)) : [],
    db.select().from(schema.galleryAlbum).where(mine(schema.galleryAlbum.departmentId)).orderBy(asc(schema.galleryAlbum.sortOrder), desc(schema.galleryAlbum.createdAt)),
    db
      .select({ p: schema.galleryPhoto })
      .from(schema.galleryPhoto)
      .innerJoin(schema.galleryAlbum, eq(schema.galleryAlbum.id, schema.galleryPhoto.albumId))
      .where(mine(schema.galleryAlbum.departmentId))
      .orderBy(...photoOrder),
  ]);
  return { servants, events, albums, photos: photos.map((x) => x.p) };
}
