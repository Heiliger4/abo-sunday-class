import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { auth, type Role } from "./auth";
import { lp, type Locale } from "@/i18n";

export type CurrentUser = {
  id: string;
  name: string;
  nameAm: string | null;
  username: string | null;
  role: Role;
  mustChangePassword: boolean;
};

/** Reads and validates the session once per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.banned) return null;
  const u = session.user as typeof session.user & {
    role?: string;
    nameAm?: string | null;
    mustChangePassword?: boolean;
  };
  return {
    id: u.id,
    name: u.name,
    nameAm: u.nameAm ?? null,
    username: u.username ?? null,
    role: (u.role as Role) ?? "student",
    mustChangePassword: Boolean(u.mustChangePassword),
  };
});

/** For pages: redirect to sign-in if anonymous, 403 if the role does not match. */
export async function requireUser(locale: Locale, roles?: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(lp(locale, "/sign-in"));
  if (roles && !roles.includes(user.role)) forbidden();
  return user;
}

export class ActionError extends Error {}

/** For Server Actions / Route Handlers: throws instead of redirecting. */
export async function requireActionUser(roles?: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new ActionError("unauthorized");
  if (roles && !roles.includes(user.role)) throw new ActionError("forbidden");
  return user;
}

export function displayName(locale: Locale, u: { name: string; nameAm?: string | null }) {
  return locale === "am" && u.nameAm ? u.nameAm : u.name;
}
