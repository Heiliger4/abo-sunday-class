/**
 * Tests run against their own throw-away database, never the one in .env:
 *   TEST_DATABASE_URL=postgresql://…@localhost:5432/abo_test pnpm test
 */
const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("Set TEST_DATABASE_URL to an empty local database.");
const { hostname, pathname } = new URL(url);
if (!["localhost", "127.0.0.1", "::1", "postgres"].includes(hostname) || !pathname.includes("test")) {
  throw new Error("Refusing to run: the test database must be local and have 'test' in its name. The tests erase it.");
}
process.env.DATABASE_URL = url;
process.env.DATABASE_DRIVER = "";
process.env.BETTER_AUTH_SECRET ??= "only-for-tests-only-for-tests-only-for-tests";
process.env.BETTER_AUTH_URL ??= "http://localhost:3217";
export {};
