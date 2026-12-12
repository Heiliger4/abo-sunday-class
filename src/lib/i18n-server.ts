import "server-only";
import { cookies } from "next/headers";
import { lang as langParam } from "next/root-params";
import { getDictionary, hasLocale, type Locale } from "@/i18n";

/** Locale for Server Components (from the /[lang] root segment). */
export async function getLocale(): Promise<Locale> {
  const l = await langParam();
  return hasLocale(l) ? l : "en";
}

export async function getDict() {
  const locale = await getLocale();
  return { locale, t: getDictionary(locale) };
}

/** Locale for Server Actions / Route Handlers (root params are unavailable there). */
export async function getActionLocale(): Promise<Locale> {
  const c = (await cookies()).get("lang")?.value;
  return hasLocale(c) ? c : "en";
}

export async function getActionDict() {
  return getDictionary(await getActionLocale());
}
