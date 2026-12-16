import "server-only";
import { db, schema } from "@/db";

/** The database, or a transaction on it. */
export type Db = Pick<typeof db, "select" | "selectDistinct" | "insert" | "update" | "delete" | "execute">;

/** Pass the transaction, so the log entry and the change are saved together or not at all. */
export async function audit(
  entry: {
    actorId: string | null;
    action: string;
    entity: string;
    entityId?: string | null;
    before?: unknown;
    after?: unknown;
  },
  on: Db = db,
) {
  await on.insert(schema.auditLog).values({
    actorId: entry.actorId,
    action: entry.action,
    entity: entry.entity,
    entityId: entry.entityId ?? null,
    before: entry.before ?? null,
    after: entry.after ?? null,
  });
}
