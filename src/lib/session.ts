import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { auth, type Role } from "./auth";
import { lp, type Locale } from "@/i18n";
import { ActionError } from "./errors";
import { loadGrants, type Actor, type Grants } from "./permissions";

export { ActionError };

export type CurrentUser = {
  id: string;
  name: string;
  nameAm: string | null;
  username: string | null;
  role: Role;
  mustChangePassword: boolean;
  grants: Grants;
};

/** Who may open a page or run an action: a list of main roles, or a question about the user. */
export type Gate = Role[] | ((user: Actor) => boolean);

export function passes(user: CurrentUser, gate?: Gate) {
  if (!gate) return true;
  if (typeof gate === "function") return gate(user);
  // A student or an admin with a teacher profile is a teacher too.
  return gate.includes(user.role) || (gate.includes("teacher") && user.grants.teaches);
}

/** Reads and validates the session once per request. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.banned) return null;
  const u = session.user as typeof session.user & {
    role?: string;
    nameAm?: string | null;
    mustChangePassword?: boolean;
  };
  const role = (u.role as Role) ?? "student";
  return {
    id: u.id,
    name: u.name,
    nameAm: u.nameAm ?? null,
    username: u.username ?? null,
    role,
    mustChangePassword: Boolean(u.mustChangePassword),
    grants: await loadGrants(u.id, role),
  };
});

/** For pages: redirect to sign-in if anonymous, 403 if the role does not match. */
export async function requireUser(locale: Locale, gate?: Gate): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(lp(locale, "/sign-in"));
  if (!passes(user, gate)) forbidden();
  return user;
}

/** For Server Actions / Route Handlers: throws instead of redirecting. */
export async function requireActionUser(gate?: Gate): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new ActionError("unauthorized");
  if (!passes(user, gate)) throw new ActionError("forbidden");
  return user;
}

export function displayName(locale: Locale, u: { name: string; nameAm?: string | null }) {
  return locale === "am" && u.nameAm ? u.nameAm : u.name;
}
