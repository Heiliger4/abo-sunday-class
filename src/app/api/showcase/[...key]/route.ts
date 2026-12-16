import { imageIsPublic } from "@/domain/showcase";
import { canDraftContent } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/session";
import { getSiteSettings } from "@/lib/site";
import { keyFromParams, readUpload } from "@/lib/storage";

/**
 * Servant, history and gallery photos. Published ones are public (unless the
 * church made these pages members-only); drafts are for content managers.
 * The short cache time matters: a photo can be taken down when consent is withdrawn.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/showcase/[...key]">) {
  const key = keyFromParams(["showcase", ...(await ctx.params).key]);
  const [live, settings] = await Promise.all([imageIsPublic(key), getSiteSettings()]);
  const open = live && settings.showcasePublic;
  if (!open) {
    const user = await getCurrentUser();
    if (!user || !(live || canDraftContent(user))) return new Response("Not found", { status: 404 });
  }
  try {
    const file = await readUpload(key);
    return new Response(file.body, {
      headers: {
        "Content-Type": file.mime,
        "Content-Length": String(file.size),
        "Cache-Control": open ? "public, max-age=300" : "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
