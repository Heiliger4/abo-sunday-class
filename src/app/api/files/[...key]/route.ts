import { and, eq, or } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCourse } from "@/lib/access";
import { getCurrentUser } from "@/lib/session";
import { keyFromParams, readUpload } from "@/lib/storage";

/**
 * Serves uploaded files only to people allowed to see them:
 *  - materials / assignment attachments: admins, the course teacher, enrolled students (published only)
 *  - submissions: admins, the course teacher, and the submitting student
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/files/[...key]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const key = keyFromParams((await ctx.params).key);
  if (!/^(materials|assignments|submissions)\/[\w./-]+$/.test(key) || key.includes("..")) {
    return new Response("Bad request", { status: 400 });
  }

  let courseId: string | null = null;
  let downloadName = "file";
  let published = true;
  let ownerId: string | null = null;

  if (key.startsWith("materials/")) {
    const [m] = await db.select().from(schema.material).where(eq(schema.material.filePath, key)).limit(1);
    if (m) {
      courseId = m.courseId;
      published = m.published;
      downloadName = m.fileName ?? downloadName;
    }
  } else if (key.startsWith("assignments/")) {
    const [a] = await db.select().from(schema.assignment).where(eq(schema.assignment.attachmentPath, key)).limit(1);
    if (a) {
      courseId = a.courseId;
      published = a.published;
      downloadName = a.attachmentName ?? downloadName;
    }
  } else {
    const [s] = await db
      .select({ sub: schema.submission, courseId: schema.assignment.courseId })
      .from(schema.submission)
      .innerJoin(schema.assignment, eq(schema.assignment.id, schema.submission.assignmentId))
      .where(eq(schema.submission.filePath, key))
      .limit(1);
    if (s) {
      courseId = s.courseId;
      ownerId = s.sub.studentId;
      downloadName = s.sub.fileName ?? downloadName;
    }
  }
  if (!courseId) return new Response("Not found", { status: 404 });

  const course = await getCourse(courseId);
  if (!course) return new Response("Not found", { status: 404 });
  let allowed = user.role === "admin" || course.teacherId === user.id;
  if (!allowed && user.role === "student") {
    if (ownerId) allowed = ownerId === user.id;
    else if (published) {
      const [e] = await db
        .select({ id: schema.enrollment.id })
        .from(schema.enrollment)
        .where(
          and(
            eq(schema.enrollment.studentId, user.id),
            eq(schema.enrollment.sectionId, course.sectionId),
            or(eq(schema.enrollment.status, "active")),
          ),
        )
        .limit(1);
      allowed = Boolean(e);
    }
  }
  if (!allowed) return new Response("Forbidden", { status: 403 });

  try {
    const file = await readUpload(key);
    const inline = /^(application\/pdf|image\/|audio\/|text\/plain)/.test(file.mime);
    return new Response(file.body, {
      headers: {
        "Content-Type": file.mime,
        "Content-Length": String(file.size),
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(downloadName)}`,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
