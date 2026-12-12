import "server-only";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import type { GradeSnapshotRow } from "@/db/schema";

export type GradingRules = {
  categories: { id: string; name: string; nameAm: string | null; weight: number }[];
  scale: { name: string; passingPercent: number; bands: { label: string; minPercent: number; remark: string | null }[] };
};

export async function loadRules(): Promise<GradingRules> {
  const cats = await db.select().from(schema.assessmentCategory).orderBy(asc(schema.assessmentCategory.sortOrder));
  const [scale] = await db
    .select()
    .from(schema.gradingScale)
    .orderBy(desc(schema.gradingScale.isDefault), asc(schema.gradingScale.createdAt))
    .limit(1);
  const bands = scale
    ? await db.select().from(schema.gradeBand).where(eq(schema.gradeBand.scaleId, scale.id)).orderBy(desc(schema.gradeBand.minPercent))
    : [];
  return {
    categories: cats.map((c) => ({ id: c.id, name: c.name, nameAm: c.nameAm, weight: Number(c.weight) })),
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
 * Category % = Σ scores / Σ max marks of that category's assessments (missing mark = 0).
 * Final % = Σ(weight × category %) / Σ weights of categories that have assessments,
 * so a term without, say, a final exam yet is not unfairly capped.
 */
export async function computeResults(
  courseId: string,
  termId: string,
  students: { id: string; name: string }[],
  rules?: GradingRules,
): Promise<{ rules: GradingRules; rows: GradeSnapshotRow[] }> {
  const r = rules ?? (await loadRules());
  const assessments = await db
    .select()
    .from(schema.assessment)
    .where(and(eq(schema.assessment.courseId, courseId), eq(schema.assessment.termId, termId)));
  const marks = assessments.length
    ? await db.select().from(schema.mark).where(inArray(schema.mark.assessmentId, assessments.map((a) => a.id)))
    : [];
  const markMap = new Map(marks.map((m) => [`${m.assessmentId}:${m.studentId}`, m.score === null ? null : Number(m.score)]));

  const rows = students.map((s) => {
    let weighted = 0;
    let usedWeight = 0;
    const breakdown: GradeSnapshotRow["breakdown"] = [];
    for (const cat of r.categories) {
      const items = assessments.filter((a) => a.categoryId === cat.id);
      if (!items.length) continue;
      const max = items.reduce((acc, a) => acc + Number(a.maxMarks), 0);
      const got = items.reduce((acc, a) => acc + (markMap.get(`${a.id}:${s.id}`) ?? 0), 0);
      const pct = max > 0 ? (got / max) * 100 : 0;
      weighted += pct * cat.weight;
      usedWeight += cat.weight;
      breakdown.push({ category: cat.name, weight: cat.weight, percent: Math.round(pct * 10) / 10 });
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
      breakdown,
    };
  });
  return { rules: r, rows };
}
