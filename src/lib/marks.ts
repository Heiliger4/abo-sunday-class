import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { audit, type Db } from "./audit";
import { UserError } from "./errors";
import type { Actor } from "./permissions";

/** Is this column's course and term already published, and is its year closed? */
export async function assessmentState(assessmentId: string, on: Db = db) {
  const [row] = await on
    .select({ a: schema.assessment, closedAt: schema.academicYear.closedAt, pub: schema.gradePublication.id })
    .from(schema.assessment)
    .innerJoin(schema.course, eq(schema.course.id, schema.assessment.courseId))
    .innerJoin(schema.section, eq(schema.section.id, schema.course.sectionId))
    .innerJoin(schema.academicYear, eq(schema.academicYear.id, schema.section.academicYearId))
    .leftJoin(
      schema.gradePublication,
      and(eq(schema.gradePublication.courseId, schema.assessment.courseId), eq(schema.gradePublication.termId, schema.assessment.termId), eq(schema.gradePublication.isCurrent, true)),
    )
    .where(eq(schema.assessment.id, assessmentId));
  if (!row) throw new UserError("notFound");
  return { assessment: row.a, published: !!row.pub, closed: !!row.closedAt };
}

/**
 * Insert or update one gradebook cell; every change is written to the audit log.
 * Once results are published a change needs a reason. Returns false when nothing changed.
 */
export async function upsertMark(
  actor: Pick<Actor, "id" | "grants">,
  assessmentId: string,
  studentId: string,
  score: number | null,
  via: string,
  reason: string | null = null,
  on?: Db,
  known?: Awaited<ReturnType<typeof assessmentState>>,
): Promise<boolean> {
  if (!on) return db.transaction((tx) => upsertMark(actor, assessmentId, studentId, score, via, reason, tx, known));
  const [existing] = await on
    .select()
    .from(schema.mark)
    .where(and(eq(schema.mark.assessmentId, assessmentId), eq(schema.mark.studentId, studentId)))
    .for("update");
  const old = existing?.score == null ? null : Number(existing.score);
  if (old === score) return false;

  const { assessment, published, closed } = known ?? (await assessmentState(assessmentId, on));
  const max = Number(assessment.maxMarks);
  if (score !== null && !(score >= 0 && score <= max)) throw new UserError("markRange", { name: assessment.name, max });
  if (closed && !actor.grants.main) throw new UserError("yearClosed");
  if ((published || closed) && !reason) throw new UserError("reasonNeeded");

  const next = score === null ? null : String(score);
  if (existing) await on.update(schema.mark).set({ score: next, updatedBy: actor.id }).where(eq(schema.mark.id, existing.id));
  else await on.insert(schema.mark).values({ assessmentId, studentId, score: next, updatedBy: actor.id });
  await audit(
    {
      actorId: actor.id,
      action: published ? "mark.edit_published" : `mark.${existing ? "update" : "create"}`,
      entity: "mark",
      entityId: `${assessmentId}:${studentId}`,
      before: existing ? { score: existing.score } : null,
      after: { score: next, via, ...(reason ? { reason } : {}) },
    },
    on,
  );
  return true;
}
