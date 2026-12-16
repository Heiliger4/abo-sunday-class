import "server-only";
import { refresh } from "next/cache";
import { z } from "zod";
import type { Dictionary } from "@/i18n";
import { getActionDict } from "./i18n-server";
import { ActionError, UserError } from "./errors";
import { requireActionUser, type CurrentUser, type Gate } from "./session";

export { UserError };

export type ActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  data?: Record<string, unknown>;
  ts?: number;
};

/** Domain rules throw keys of the dictionary; anything else is shown as it is. */
export function errorText(t: Dictionary, e: UserError) {
  const text = (t.errors as Record<string, string>)[e.message] ?? e.message;
  return Object.entries(e.vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), text);
}

function pgCode(e: unknown): string | undefined {
  if (typeof e !== "object" || !e) return undefined;
  if ("code" in e && typeof e.code === "string") return e.code;
  return "cause" in e ? pgCode(e.cause) : undefined;
}

function formDataToObject(fd: FormData) {
  const out: Record<string, unknown> = {};
  for (const key of new Set(fd.keys())) {
    if (key.startsWith("$ACTION")) continue;
    const all = fd.getAll(key);
    if (key.endsWith("[]")) out[key.slice(0, -2)] = all;
    else out[key] = all.length > 1 ? all : all[0];
  }
  return out;
}

/**
 * Wraps a Server Action with: authentication, role authorization, Zod validation,
 * localized messages, error containment and a refresh of the current route.
 * Every mutation in the portal goes through this, so authorization is never skipped.
 */
export function defineAction<S extends z.ZodType>(
  opts: { roles?: Gate; schema: S; refresh?: boolean },
  handler: (input: z.infer<S>, ctx: { user: CurrentUser; t: Dictionary }) => Promise<Partial<ActionState> | void>,
) {
  return async function action(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
    const t = await getActionDict();
    try {
      const user = await requireActionUser(opts.roles);
      const parsed = opts.schema.safeParse(formDataToObject(formData));
      if (!parsed.success) {
        const fieldErrors: Record<string, string> = {};
        for (const issue of parsed.error.issues) {
          const k = String(issue.path[0] ?? "form");
          fieldErrors[k] ??= issue.code === "invalid_type" || issue.code === "too_small" ? t.common.required : issue.message;
        }
        return { ok: false, message: Object.values(fieldErrors)[0] ?? t.common.error, fieldErrors, ts: Date.now() };
      }
      const result = await handler(parsed.data, { user, t });
      if (opts.refresh !== false) refresh();
      return { ok: true, message: t.common.saved, ...(result ?? {}), ts: Date.now() };
    } catch (e) {
      if (e instanceof ActionError) return { ok: false, message: t.common.forbidden, ts: Date.now() };
      if (e instanceof UserError) return { ok: false, message: errorText(t, e), ts: Date.now() };
      // Unique violation from Postgres (the driver error, or wrapped by Drizzle)
      if (pgCode(e) === "23505") {
        return { ok: false, message: t.common.duplicate, ts: Date.now() };
      }
      // Let Next.js redirects / notFound propagate
      if (e && typeof e === "object" && "digest" in e) throw e;
      console.error("[action]", e);
      return { ok: false, message: t.common.error, ts: Date.now() };
    }
  };
}

/* Reusable Zod pieces for FormData. */
export const zs = {
  id: z.string().uuid(),
  text: (max = 500) => z.string().trim().min(1).max(max),
  optText: (max = 5000) =>
    z
      .string()
      .trim()
      .max(max)
      .optional()
      .transform((v) => (v ? v : null)),
  bool: z
    .union([z.literal("on"), z.literal("true"), z.literal("false"), z.literal("")])
    .optional()
    .transform((v) => v === "on" || v === "true"),
  num: (min = 0, max = 100000) => z.coerce.number().min(min).max(max),
  optNum: (min = 0, max = 100000) =>
    z
      .union([z.literal(""), z.coerce.number().min(min).max(max)])
      .optional()
      .transform((v) => (v === "" || v === undefined ? null : v)),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  optDate: z
    .union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)])
    .optional()
    .transform((v) => (v ? v : null)),
  /** <input type="datetime-local"> has no zone; the school runs on Addis Ababa time (UTC+3, no DST). */
  optDateTime: z
    .string()
    .optional()
    .transform((v) => (v ? new Date(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? `${v}:00+03:00` : v) : null))
    .refine((d) => d === null || !Number.isNaN(d.getTime())),
  url: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^https?:\/\//i.test(v), "Must start with http:// or https://"),
  file: z
    .instanceof(File)
    .optional()
    .transform((f) => (f && f.size > 0 ? f : null)),
};
