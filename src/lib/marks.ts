import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { audit } from "./audit";

/** Insert/update one gradebook cell; every change is written to the audit log. */
export async function upsertMark(actorId: string, assessmentId: string, studentId: string, score: number | null, via: string) {
  const [existing] = await db
    .select()
    .from(schema.mark)
    .where(and(eq(schema.mark.assessmentId, assessmentId), eq(schema.mark.studentId, studentId)));
  const next = score === null ? null : String(score);
  if (existing && (existing.score === null ? null : Number(existing.score)) === score) return false;
  if (existing) {
    await db.update(schema.mark).set({ score: next, updatedBy: actorId }).where(eq(schema.mark.id, existing.id));
  } else {
    if (score === null) return false;
    await db.insert(schema.mark).values({ assessmentId, studentId, score: next, updatedBy: actorId });
  }
  await audit({
    actorId,
    action: `mark.${existing ? "update" : "create"}`,
    entity: "mark",
    entityId: `${assessmentId}:${studentId}`,
    before: existing ? { score: existing.score } : null,
    after: { score: next, via },
  });
  return true;
}
