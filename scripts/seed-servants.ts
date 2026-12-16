/**
 * Example servants, so the page is not empty until the church writes its own.
 * The people are INVENTED. Every entry is marked "Sample" in the content desk
 * (not on the website) until an admin edits it, and is kept out of search engines.
 *
 *   pnpm db:seed:servants             # does nothing if there are servants already
 *   pnpm db:seed:servants --remove    # takes away the ones nobody has edited
 */
import "dotenv/config";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "../src/db";
import { GROUP_ORDER, SERVANTS } from "./sample-content";

const s = schema.servantProfile;

async function main() {
  if (process.argv.includes("--remove")) {
    const gone = await db.delete(s).where(eq(s.isSample, true)).returning({ id: s.id });
    return console.log(`Removed ${gone.length} example servants.`);
  }
  // Adds only the examples that are missing, and nothing once the church has its own servants.
  const there = await db.select({ name: s.name, isSample: s.isSample }).from(s);
  if (there.some((x) => !x.isSample)) return console.log("There are real servants already, nothing added.");
  const groups = new Map((await db.select().from(schema.servantGroup)).map((g) => [g.sortOrder, g.id]));
  const deps = await db.select({ id: schema.serviceDepartment.id }).from(schema.serviceDepartment).where(eq(schema.serviceDepartment.status, "active")).orderBy(asc(schema.serviceDepartment.sortOrder));
  // No invented "in loving memory" entry on a real site.
  const people = SERVANTS.filter((p) => p.standing !== "memorial" && !there.some((x) => x.name === p.name));
  if (!people.length) return console.log("All examples are there already.");
  await db.insert(s).values(
    people.map(({ dep, group, ...v }, i) => ({
      ...v, groupId: groups.get(GROUP_ORDER[group]), isSample: true, status: "published" as const, featured: i + there.length < 4, sortOrder: i + there.length, consent: true, consentNote: "Example entry, not a real person. Replace it.",
      departmentId: dep === null || !deps.length ? null : deps[dep % deps.length].id,
    })),
  );
  await db.insert(schema.auditLog).values({ actorId: null, action: "servant.seed_examples", entity: "showcase_servant", after: { count: people.length } });
  console.log(`Added ${people.length} example servants.`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
