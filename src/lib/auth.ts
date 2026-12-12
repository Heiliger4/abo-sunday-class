import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin, username } from "better-auth/plugins";
import { db, schema } from "@/db";
import { SITE_URL } from "@/lib/site-url";

export const ROLES = ["admin", "teacher", "student", "media"] as const;
export type Role = (typeof ROLES)[number];

export const auth = betterAuth({
  appName: "Abo Sunday School LMS",
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: SITE_URL,
  // Preview deployments sign in on their own address.
  trustedOrigins: [SITE_URL, ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : [])],
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      rateLimit: schema.rateLimit,
    },
  }),
  // Accounts are created by administrators only. Email exists internally but is never a login method.
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: false,
  },
  // Only username sign-in is reachable; email sign-in and sign-up are switched off at the router.
  disabledPaths: ["/sign-in/email", "/sign-up/email", "/request-password-reset", "/reset-password", "/change-email"],
  user: {
    additionalFields: {
      nameAm: { type: "string", required: false, input: false },
      phone: { type: "string", required: false, input: false },
      mustChangePassword: { type: "boolean", required: false, defaultValue: true, input: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh daily
    cookieCache: { enabled: true, maxAge: 60 },
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/username": { window: 60, max: 5 },
    },
  },
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
    cookiePrefix: "abo",
  },
  plugins: [
    username({ minUsernameLength: 3, maxUsernameLength: 32 }),
    admin({ defaultRole: "student", adminRoles: ["admin"] }),
    nextCookies(), // must be last
  ],
});

export type Session = typeof auth.$Infer.Session;
