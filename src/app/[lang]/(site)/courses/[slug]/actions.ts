"use server";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireActionUser } from "@/lib/session";

export async function toggleLessonComplete(lessonId: string, done: boolean) {
  const user = await requireActionUser();
  if (typeof lessonId !== "string" || !/^[0-9a-f-]{36}$/i.test(lessonId)) return;
  if (done) {
    await db.insert(schema.lessonProgress).values({ userId: user.id, lessonId }).onConflictDoNothing();
  } else {
    await db
      .delete(schema.lessonProgress)
      .where(and(eq(schema.lessonProgress.userId, user.id), eq(schema.lessonProgress.lessonId, lessonId)));
  }
}
