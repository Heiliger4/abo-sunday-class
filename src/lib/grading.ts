import "server-only";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import type { GradeSnapshotRow } from "@/db/schema";

export type GradingRules = {
  categories: { id: string; name: string; nameAm: string | null; weight: number }[];
  scale: { name: string; passingPercent: number; bands: { label: string; minPercent: number; remark: string | null }[] };
};

/** The school's rules, with the course's own weights where it has them. */
export async function loadRules(courseId?: string): Promise<GradingRules> {
  const [cats, own] = await Promise.all([
    db.select().from(schema.assessmentCategory).orderBy(asc(schema.assessmentCategory.sortOrder)),
    courseId ? db.select().from(schema.courseWeight).where(eq(schema.courseWeight.courseId, courseId)) : [],
  ]);
  const ownWeight = new Map(own.map((w) => [w.categoryId, w.weight]));
  const [scale] = await db
    .select()
    .from(schema.gradingScale)
    .orderBy(desc(schema.gradingScale.isDefault), asc(schema.gradingScale.createdAt))
    .limit(1);
  const bands = scale
    ? await db.select().from(schema.gradeBand).where(eq(schema.gradeBand.scaleId, scale.id)).orderBy(desc(schema.gradeBand.minPercent))
    : [];
  return {
    categories: cats.map((c) => ({ id: c.id, name: c.name, nameAm: c.nameAm, weight: Number(ownWeight.get(c.id) ?? c.weight) })),
    scale: {
      name: scale?.name ?? "Default",
      passingPercent: Number(scale?.passingPercent ?? 50),
      bands: bands.map((b) => ({ label: b.label, minPercent: Number(b.minPercent), remark: b.remark })),
    },
  };
}

export function letterFor(rules: GradingRules, percent: number) {
  const band = rules.scale.bands.find((b) => percent >= b.minPercent);
  return { letter: band?.label ?? "-", remark: band?.remark ?? null };
}

/**
 * Weighted result per student for one course & term.
 * Category % = Σ scores / Σ max marks of that category's assessments.
 * Total = Σ(weight × category %) = points out of 100, once the weights in use add up to 100.
 * Until then (usedWeight < 100) the preview is scaled up, and publishing is blocked.
 *
 * A missing mark is not a zero: it is kept empty and counted in `missing`. Only the
 * total treats it as 0, and the teacher is told how many are missing before publishing.
 */
export async function computeResults(
  courseId: string,
  termId: string,
  students: { id: string; name: string }[],
  rules?: GradingRules,
): Promise<{ rules: GradingRules; rows: GradeSnapshotRow[]; usedWeight: number; missing: number }> {
  const r = rules ?? (await loadRules(courseId));
  const assessments = await db
    .select()
    .from(schema.assessment)
    .where(and(eq(schema.assessment.courseId, courseId), eq(schema.assessment.termId, termId)));
  const marks = assessments.length
    ? await db.select().from(schema.mark).where(inArray(schema.mark.assessmentId, assessments.map((a) => a.id)))
    : [];
  const markMap = new Map(marks.map((m) => [`${m.assessmentId}:${m.studentId}`, m.score === null ? null : Number(m.score)]));

  const used = r.categories.filter((c) => c.weight > 0 && assessments.some((a) => a.categoryId === c.id));
  const counted = assessments.filter((a) => used.some((c) => c.id === a.categoryId));
  const rows = students.map((s) => {
    let weighted = 0;
    let usedWeight = 0;
    const breakdown: GradeSnapshotRow["breakdown"] = [];
    for (const cat of used) {
      const items = assessments.filter((a) => a.categoryId === cat.id);
      const max = items.reduce((acc, a) => acc + Number(a.maxMarks), 0);
      const got = items.reduce((acc, a) => acc + (markMap.get(`${a.id}:${s.id}`) ?? 0), 0);
      const pct = max > 0 ? (got / max) * 100 : 0;
      weighted += pct * cat.weight;
      usedWeight += cat.weight;
      breakdown.push({ category: cat.name, categoryAm: cat.nameAm, weight: cat.weight, percent: Math.round(pct * 10) / 10, points: Math.round(pct * cat.weight) / 100 });
    }
    const percent = usedWeight > 0 ? Math.round((weighted / usedWeight) * 10) / 10 : 0;
    const { letter, remark } = letterFor(r, percent);
    return {
      studentId: s.id,
      studentName: s.name,
      percent,
      letter,
      remark,
      passed: percent >= r.scale.passingPercent,
      missing: counted.filter((a) => (markMap.get(`${a.id}:${s.id}`) ?? null) === null).length,
      breakdown,
    };
  });
  return {
    rules: r,
    rows,
    usedWeight: Math.round(used.reduce((n, c) => n + c.weight, 0) * 100) / 100,
    missing: rows.reduce((n, x) => n + x.missing, 0),
  };
}
