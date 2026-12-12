import { keyFromParams, BLOG_KEY_RE, readUpload } from "@/lib/storage";

/** Public, cacheable images used in published blog posts. Nothing else is reachable here. */
export async function GET(_req: Request, ctx: RouteContext<"/api/media/[...key]">) {
  const key = keyFromParams((await ctx.params).key);
  if (!BLOG_KEY_RE.test(key)) return new Response("Not found", { status: 404 });
  try {
    const file = await readUpload(key);
    return new Response(file.body, {
      headers: {
        "Content-Type": file.mime,
        "Content-Length": String(file.size),
        // Keys are random and never reused, so the bytes never change.
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
