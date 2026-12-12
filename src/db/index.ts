import "server-only";
import net from "node:net";
import { Pool as NeonPool } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// Node gives each address only 250 ms by default, less than one round trip from
// Addis Ababa to the database region, which showed up as random ETIMEDOUT errors.
net.setDefaultAutoSelectFamilyAttemptTimeout(4_000);

const globalForDb = globalThis as unknown as { pgPool?: Pool; neonPool?: NeonPool };

const options = {
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 20_000,
  connectionTimeoutMillis: 15_000,
};

// One pool per server instance (reused across hot reloads in dev).
function connect() {
  // Some networks cut Postgres traffic on port 5432. DATABASE_DRIVER=websocket
  // reaches Neon over HTTPS instead; both drivers offer the same query API.
  if (process.env.DATABASE_DRIVER === "websocket") {
    const pool = globalForDb.neonPool ?? new NeonPool(options);
    if (process.env.NODE_ENV !== "production") globalForDb.neonPool = pool;
    return drizzleNeon(pool, { schema, casing: "snake_case" }) as unknown as ReturnType<typeof viaPostgres>;
  }
  return viaPostgres();
}
function viaPostgres() {
  const pool = globalForDb.pgPool ?? new Pool(options);
  if (process.env.NODE_ENV !== "production") globalForDb.pgPool = pool;
  return drizzle(pool, { schema, casing: "snake_case" });
}

export const db = connect();
export { schema };
