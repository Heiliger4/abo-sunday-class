import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * - English is served at the root (internally rewritten to /en/...), Amharic under /am.
 * - Unauthenticated requests to /portal are sent to the sign-in page.
 *   (A cookie check only: every page and action re-verifies the session server-side.)
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // Canonicalize /en/* → /*
  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }

  const isAm = pathname === "/am" || pathname.startsWith("/am/");
  const locale = isAm ? "am" : "en";
  const rest = isAm ? pathname.slice(3) || "/" : pathname;

  if (rest === "/portal" || rest.startsWith("/portal/")) {
    const hasSession = getSessionCookie(request, { cookiePrefix: "abo" });
    if (!hasSession) {
      const url = request.nextUrl.clone();
      url.pathname = isAm ? "/am/sign-in" : "/sign-in";
      url.search = `?next=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(url);
    }
  }

  let response: NextResponse;
  if (isAm) {
    response = NextResponse.next();
  } else {
    const url = request.nextUrl.clone();
    url.pathname = `/en${pathname === "/" ? "" : pathname}`;
    response = NextResponse.rewrite(url);
  }
  if (request.cookies.get("lang")?.value !== locale) {
    response.cookies.set("lang", locale, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|images|favicon.ico|icon|apple-icon|robots.txt|sitemap.xml|manifest.webmanifest|.*\\..*).*)"],
};
