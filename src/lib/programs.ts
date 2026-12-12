import "server-only";
import { and, asc, desc, eq, gte, lt } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import type { ProgramStep } from "@/db/schema";

export const PROGRAMS_TAG = "programs";
export type { ProgramStep };

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const stepSchema = z.object({
  start: time,
  end: z.union([time, z.literal(""), z.null()]).optional().transform((v) => v || null),
  titleEn: z.string().trim().min(1).max(200),
  titleAm: z.string().trim().max(200).nullish().transform((v) => v || null),
  detailsEn: z.string().trim().max(5000).nullish().transform((v) => v || null),
  detailsAm: z.string().trim().max(5000).nullish().transform((v) => v || null),
  lead: z.string().trim().max(120).nullish().transform((v) => v || null),
  contentEn: z.string().trim().max(20_000).nullish().transform((v) => v || null),
  contentAm: z.string().trim().max(20_000).nullish().transform((v) => v || null),
  /** Only images uploaded through the portal. */
  image: z
    .union([z.string().regex(/^\/api\/media\/blog\/[^\s"'<>?#]+$/).max(600), z.literal(""), z.null()])
    .optional()
    .transform((v) => v || null),
});

/** Steps always come back in time order. */
export function sortSteps(steps: ProgramStep[]) {
  return [...steps].sort((a, b) => a.start.localeCompare(b.start));
}

/** Today's date in Addis Ababa (UTC+3, no DST). */
export function addisToday(now: number) {
  return new Date(now + 3 * 3600_000).toISOString().slice(0, 10);
}
/** "Today" in Addis Ababa, refreshed every few minutes (keeps pages cacheable). */
export async function cachedAddisToday() {
  "use cache";
  cacheLife("minutes");
  return addisToday(Date.now());
}
export function addisMinutes(now: number) {
  const d = new Date(now + 3 * 3600_000);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}
export const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Upcoming (today onward) and recent past published programmes. */
export async function getPublicPrograms(today: string) {
  "use cache";
  cacheTag(PROGRAMS_TAG);
  cacheLife("minutes");
  const [upcoming, past] = await Promise.all([
    db
      .select()
      .from(schema.dayProgram)
      .where(and(eq(schema.dayProgram.published, true), gte(schema.dayProgram.date, today)))
      .orderBy(asc(schema.dayProgram.date), asc(schema.dayProgram.createdAt))
      .limit(30),
    db
      .select()
      .from(schema.dayProgram)
      .where(and(eq(schema.dayProgram.published, true), lt(schema.dayProgram.date, today)))
      .orderBy(desc(schema.dayProgram.date))
      .limit(12),
  ]);
  return { upcoming, past };
}

export async function getPublicProgram(id: string) {
  "use cache";
  cacheTag(PROGRAMS_TAG);
  cacheLife("minutes");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [p] = await db
    .select()
    .from(schema.dayProgram)
    .where(and(eq(schema.dayProgram.id, id), eq(schema.dayProgram.published, true)))
    .limit(1);
  return p ?? null;
}
