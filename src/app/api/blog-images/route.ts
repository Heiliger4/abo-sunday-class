import { getCurrentUser } from "@/lib/session";
import { saveImage, UploadError } from "@/lib/storage";

/** Image uploads from the blog editor (admins and media managers only). */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  if (user.role !== "admin" && user.role !== "media") return Response.json({ error: "forbidden" }, { status: 403 });
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "empty" }, { status: 400 });
  try {
    const { url } = await saveImage(file);
    return Response.json({ url });
  } catch (e) {
    if (e instanceof UploadError) return Response.json({ error: e.message }, { status: 400 });
    console.error("[blog-images]", e);
    return Response.json({ error: "failed" }, { status: 500 });
  }
}
