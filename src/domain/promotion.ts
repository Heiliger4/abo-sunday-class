import "server-only";
import { and, asc, eq, gt, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { addisToday } from "@/i18n";
import { rosterForSection } from "@/lib/access";
import { audit } from "@/lib/audit";
import { UserError } from "@/lib/errors";
import { inScope, type Actor } from "@/lib/permissions";
import { closeRow } from "./placements";
import { finalResults, unpublishedCourses } from "./results";
import { courseAttendance } from "./schedule";
import { assertManages } from "./targets";

export type Thresholds = { minResult: number; minAttendance: number };
export type Suggestion = "promote" | "retain" | "unclear";

/** Both marks must reach their threshold. Without a published result or any attendance there is nothing to go on. */
export function suggest(total: number | null, attendance: number | null, t: Thresholds): Suggestion {
  if (total === null || attendance === null) return "unclear";
  return total >= t.minResult && attendance >= t.minAttendance ? "promote" : "retain";
}

export async function promotionReview(actor: Actor, sectionId: string, t: Thresholds) {
  const unit = await assertManages(actor, { kind: "section", id: sectionId });
  const [info] = await db
    .select({ grade: schema.level.gradeNumber, levelId: schema.level.id, yearEnd: schema.academicYear.endDate, yearStart: schema.academicYear.startDate })
    .from(schema.section)
    .innerJoin(schema.level, eq(schema.level.id, schema.section.levelId))
    .innerJoin(schema.academicYear, eq(schema.academicYear.id, schema.section.academicYearId))
    .where(eq(schema.section.id, sectionId));
  const roster = await rosterForSection(sectionId);
  const ids = roster.map((r) => r.id);
  const [finals, att, unpublished, [next]] = await Promise.all([
    finalResults(unit.yearId!, ids),
    courseAttendance(unit.yearId!, ids),
    unpublishedCourses(sectionId),
    db.select().from(schema.academicYear).where(and(gt(schema.academicYear.startDate, info.yearStart), isNull(schema.academicYear.closedAt))).orderBy(asc(schema.academicYear.startDate)).limit(1),
  ]);
  const nextSections = next
    ? await db
        .select({ id: schema.section.id, name: schema.section.name, grade: schema.level.gradeNumber, levelId: schema.level.id, level: schema.level.name, levelAm: schema.level.nameAm })
        .from(schema.section)
        .innerJoin(schema.level, eq(schema.level.id, schema.section.levelId))
        .where(and(eq(schema.section.academicYearId, next.id), isNull(schema.section.archivedAt)))
        .orderBy(asc(schema.level.sortOrder), asc(schema.section.name))
    : [];
  return {
    unit,
    grade: info.grade,
    unpublished,
    nextYear: next ?? null,
    promoteTo: nextSections.filter((s) => info.grade !== null && s.grade === info.grade + 1),
    retainTo: nextSections.filter((s) => s.levelId === info.levelId),
    rows: roster.map((r) => {
      const final = finals.get(r.id) ?? null;
      const a = att.get(r.id) ?? null;
      return { ...r, final, attendance: a, suggestion: suggest(final?.total ?? null, a?.rate ?? null, t) };
    }),
  };
}

export type Decision = { enrollmentId: string; decision: "promote" | "retain"; note: string | null };

/**
 * Carries out what the course admin confirmed. Old enrollments close with their
 * outcome, new ones open in the next year, grade 12 graduates. Nothing else about
 * the student changes: hymn, Abinet and department memberships go on as they are.
 */
export async function confirmPromotion(actor: Actor, sectionId: string, decisions: Decision[], to: { promoteTo: string | null; retainTo: string | null }, t: Thresholds) {
  const review = await promotionReview(actor, sectionId, t);
  if (review.unit.yearClosed) throw new UserError("yearClosed");
  if (review.grade === null) throw new UserError("noGradeNumber");
  if (!decisions.length) throw new UserError("nothingChosen");
  const graduates = review.grade === 12;
  const rows = new Map(review.rows.map((r) => [r.enrollmentId, r]));
  const need = { promote: !graduates && decisions.some((d) => d.decision === "promote"), retain: decisions.some((d) => d.decision === "retain") };
  if ((need.promote || need.retain) && !review.nextYear) throw new UserError("noNextYear");
  if (need.promote && !review.promoteTo.some((s) => s.id === to.promoteTo)) throw new UserError("noNextClass");
  if (need.retain && !review.retainTo.some((s) => s.id === to.retainTo)) throw new UserError("noNextClass");
  for (const d of decisions) {
    const r = rows.get(d.enrollmentId);
    if (!r) throw new UserError("alreadyClosed");
    if (d.decision !== r.suggestion && !d.note) throw new UserError("overrideNote", { name: r.name });
  }
  // Moving into a grade outside one's own scope is part of promotion, so only this class needs to be in scope.
  if (!inScope(actor.grants.course, review.unit.scopeId)) throw new UserError("notFound");

  const today = addisToday();
  return db.transaction(async (tx) => {
    const done = { promoted: 0, retained: 0, graduated: 0 };
    for (const d of decisions) {
      const r = rows.get(d.enrollmentId)!;
      const [e] = await tx.select().from(schema.enrollment).where(eq(schema.enrollment.id, d.enrollmentId)).for("update");
      const status = d.decision === "retain" ? "retained" : graduates ? "completed" : "promoted";
      await closeRow(tx, actor, schema.enrollment, "enrollment", e, status, today, d.note);
      if (status === "completed") {
        await tx.update(schema.studentProfile).set({ status: "graduated" }).where(eq(schema.studentProfile.userId, r.id));
        done.graduated++;
      } else {
        const [created] = await tx
          .insert(schema.enrollment)
          .values({ studentId: r.id, sectionId: (status === "promoted" ? to.promoteTo : to.retainTo)!, academicYearId: review.nextYear!.id, startDate: review.nextYear!.startDate > today ? review.nextYear!.startDate : today })
          .returning();
        await audit({ actorId: actor.id, action: "enrollment.open", entity: "enrollment", entityId: created.id, after: { studentId: r.id, sectionId: created.sectionId, after: status } }, tx);
        if (status === "promoted") done.promoted++;
        else done.retained++;
      }
      await audit(
        {
          actorId: actor.id, action: "promotion.confirm", entity: "student", entityId: r.id,
          after: { decision: status, suggested: r.suggestion, total: r.final?.total ?? null, attendance: r.attendance?.rate ?? null, thresholds: t, note: d.note },
        },
        tx,
      );
    }
    return done;
  });
}

/** Freezes a year. Every student must have an outcome first, so nobody is forgotten. */
export async function closeYear(actor: Actor, yearId: string, close: boolean) {
  if (close ? actor.grants.course !== "all" : !actor.grants.main) throw new UserError("notFound");
  await db.transaction(async (tx) => {
    if (close) {
      const open = await tx.select({ id: schema.enrollment.id }).from(schema.enrollment).where(and(eq(schema.enrollment.academicYearId, yearId), eq(schema.enrollment.status, "active")));
      if (open.length) throw new UserError("yearHasActive", { n: open.length });
    }
    await tx.update(schema.academicYear).set({ closedAt: close ? new Date() : null }).where(eq(schema.academicYear.id, yearId));
    await audit({ actorId: actor.id, action: close ? "year.close" : "year.reopen", entity: "academic_year", entityId: yearId }, tx);
  });
}
