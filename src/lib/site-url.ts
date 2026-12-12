/**
 * The site's public address, without a trailing slash.
 * On Vercel a missing or localhost setting (easy to copy over from .env by
 * mistake) would break share previews, the sitemap and sign-in, so the
 * project's own production domain is used instead.
 */
function resolveSiteUrl() {
  const set = [process.env.NEXT_PUBLIC_APP_URL, process.env.BETTER_AUTH_URL].find((u) => u && !/\/\/(localhost|127\.|0\.0\.0\.0)/.test(u));
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = set ?? (domain ? `https://${domain}` : (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"));
  return url.replace(/\/+$/, "");
}
export const SITE_URL = resolveSiteUrl();
