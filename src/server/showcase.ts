"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { deleteServantGroup, loadItem, moveServant, moveServantGroup, missingFor, nextPhotoOrder, saveItem, saveServantGroup, setItemStatus, SHOWCASE_TAG, type ShowcaseKind } from "@/domain/showcase";
import { lp } from "@/i18n";
import { defineAction, UserError, zs } from "@/lib/actions";
import { getActionLocale } from "@/lib/i18n-server";
import { canDraftContent } from "@/lib/permissions";
import { saveShowcaseImage, UploadError } from "@/lib/storage";

const DRAFT = { roles: canDraftContent };
const optId = z.union([z.literal(""), zs.id]).optional().transform((v) => v || null);
const common = { id: optId, sortOrder: z.coerce.number().int().min(0).max(9999).default(0), featured: zs.bool };
const year = zs.optNum(1, 2200);

async function upload(file: File, badPhoto: string) {
  try {
    return await saveShowcaseImage(file);
  } catch (e) {
    if (e instanceof UploadError) throw new UserError(badPhoto);
    throw e;
  }
}

/** After the first save the editor opens on the new item, with its preview. */
async function finish(kind: ShowcaseKind, isNew: boolean, r: { id: string; unpublished: boolean }, sentBack: string) {
  updateTag(SHOWCASE_TAG);
  if (isNew) redirect(lp(await getActionLocale(), `/portal/content/${kind}/${r.id}`));
  return r.unpublished ? { message: sentBack } : undefined;
}

export const saveServantAction = defineAction(
  {
    ...DRAFT,
    schema: z.object({
      ...common,
      name: zs.text(160), nameAm: zs.optText(160), role: zs.text(160), roleAm: zs.optText(160), groupId: optId, departmentId: optId,
      standing: z.enum(["current", "former", "memorial"]), startYear: year, endYear: year,
      bioAm: zs.optText(8000), bioEn: zs.optText(8000), quoteAm: zs.optText(600), quoteEn: zs.optText(600),
      consent: zs.bool, consentNote: zs.optText(500), photo: zs.file, removePhoto: zs.bool,
    }),
  },
  async ({ id, photo, removePhoto, ...v }, { user, t }) => {
    if (id) await loadItem(user, "servant", id); // permission first, before storing a file
    const image = photo ? (await upload(photo, t.pillars.showcase.badPhoto)).key : removePhoto ? null : undefined;
    // New words are no longer the sample text.
    const r = await saveItem(user, "servant", id, { ...v, ...(image !== undefined ? { photo: image } : {}), isSample: false });
    return finish("servant", !id, r, t.pillars.showcase.sentBack);
  },
);

export const saveServantGroupAction = defineAction({ ...DRAFT, schema: z.object({ id: optId, name: zs.text(120), nameAm: zs.optText(120), sortOrder: common.sortOrder }) }, async ({ id, ...v }, { user }) => {
  await saveServantGroup(user, id, v);
  updateTag(SHOWCASE_TAG);
});

export const moveServantGroupAction = defineAction({ ...DRAFT, schema: z.object({ id: zs.id, by: z.enum(["-1", "1"]) }) }, async ({ id, by }, { user }) => {
  await moveServantGroup(user, id, by === "1" ? 1 : -1);
  updateTag(SHOWCASE_TAG);
});

export const moveServantAction = defineAction({ ...DRAFT, schema: z.object({ id: zs.id, by: z.enum(["-1", "1"]) }) }, async ({ id, by }, { user }) => {
  await moveServant(user, id, by === "1" ? 1 : -1);
  updateTag(SHOWCASE_TAG);
});

export const deleteServantGroupAction = defineAction({ ...DRAFT, schema: z.object({ id: zs.id }) }, async ({ id }, { user }) => {
  await deleteServantGroup(user, id);
  updateTag(SHOWCASE_TAG);
});

export const saveEventAction = defineAction(
  {
    ...DRAFT,
    schema: z.object({
      ...common,
      titleAm: zs.optText(200), titleEn: zs.optText(200), dateLabel: zs.text(80), dateLabelEn: zs.optText(80), year: z.coerce.number().int().min(1).max(2200),
      descriptionAm: zs.optText(8000), descriptionEn: zs.optText(8000), category: z.enum(["founding", "milestone", "building", "program", "feast", "other"]),
      photo: zs.file, removePhoto: zs.bool,
    }),
  },
  async ({ id, photo, removePhoto, ...v }, { user, t }) => {
    if (!user.grants.content) throw new UserError(t.common.forbidden);
    if (!v.titleAm && !v.titleEn) throw new UserError(t.common.required);
    const image = photo ? (await upload(photo, t.pillars.showcase.badPhoto)).key : removePhoto ? null : undefined;
    const r = await saveItem(user, "event", id, { ...v, ...(image !== undefined ? { photo: image } : {}), isSample: false });
    return finish("event", !id, r, t.pillars.showcase.sentBack);
  },
);

export const saveAlbumAction = defineAction(
  {
    ...DRAFT,
    schema: z.object({
      ...common,
      titleAm: zs.optText(200), titleEn: zs.optText(200), descriptionAm: zs.optText(4000), descriptionEn: zs.optText(4000), eventDate: zs.optDate,
      category: z.enum(["service", "feast", "class", "hymn", "abinet", "department", "historical", "other"]), departmentId: optId,
    }),
  },
  async ({ id, ...v }, { user, t }) => {
    if (!v.titleAm && !v.titleEn) throw new UserError(t.common.required);
    const r = await saveItem(user, "album", id, { ...v, isSample: false });
    return finish("album", !id, r, t.pillars.showcase.sentBack);
  },
);

/** One photo per call: the browser sends a batch one after another, so a slow connection loses at most one. */
export const addPhotoAction = defineAction({ ...DRAFT, schema: z.object({ albumId: zs.id, photo: zs.file }) }, async ({ albumId, photo }, { user, t }) => {
  if (!photo) throw new UserError(t.pillars.showcase.badPhoto);
  await loadItem(user, "album", albumId);
  const { key, width, height } = await upload(photo, t.pillars.showcase.badPhoto);
  await saveItem(user, "photo", null, { albumId, image: key, width, height, uploadedBy: user.id, sortOrder: await nextPhotoOrder(albumId) });
});

export const savePhotoAction = defineAction(
  {
    ...DRAFT,
    schema: z.object({
      ...common,
      id: zs.id, captionAm: zs.optText(500), captionEn: zs.optText(500), altAm: zs.optText(500), altEn: zs.optText(500), takenOn: zs.optDate,
      historyEventId: optId, servantId: optId, consent: zs.bool, showsMinor: zs.bool, guardianConsent: zs.bool,
    }),
  },
  async ({ id, ...v }, { user, t }) => {
    const { unpublished } = await saveItem(user, "photo", id, { ...v, isSample: false });
    updateTag(SHOWCASE_TAG);
    if (unpublished) return { message: t.pillars.showcase.sentBack };
  },
);

export const setShowcaseStatusAction = defineAction(
  { ...DRAFT, schema: z.object({ kind: z.enum(["servant", "event", "album", "photo"]), id: zs.id, status: z.enum(["draft", "published", "archived"]) }) },
  async ({ kind, id, status }, { user, t }) => {
    if (status === "published" && kind !== "album") {
      const { blocking } = missingFor(kind, await loadItem(user, kind, id));
      if (blocking.length) throw new UserError(`${t.pillars.showcase.checklist}: ${blocking.map((m) => t.pillars.showcase.missing[m]).join(", ")}`);
    }
    await setItemStatus(user, kind, id, status);
    updateTag(SHOWCASE_TAG);
  },
);
