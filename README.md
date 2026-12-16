# Saris Abo Sunday School: Learning Platform

Website and learning management system for the Sunday School of Debre Genet Abune Gebre Menfes Kidus Church.
English is the default language and Amharic lives under `/am`. Light and dark themes are supported.

**Stack:**
- Next.js 16 (App Router, Cache Components) with TypeScript
- Tailwind CSS v4 with shadcn/ui
- Better Auth for username and password sign-in
- PostgreSQL (Neon) through Drizzle ORM
- Zod for validation

## Getting started

```bash
pnpm install
cp .env.example .env      # then fill in the values (see below)
pnpm db:migrate           # create the tables
pnpm db:seed              # first admin account plus default settings
pnpm dev                  # http://localhost:3000
```

`pnpm db:seed` prints the first administrator's username and a random password. That password must be changed after the first sign-in (Profile → Change password). Running the seed again leaves existing data untouched.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled Postgres connection string, used by the app |
| `DATABASE_URL_UNPOOLED` | Direct connection string, used for migrations |
| `BETTER_AUTH_SECRET` | 32+ random bytes. Generate one with `openssl rand -base64 32` |
| `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL` | The public URL of the site |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob token for file uploads (Vercel → Storage → your Blob store) |
| `STORAGE_DIR` | Local development only: keep uploads in this folder instead of Vercel Blob |
| `BLOB_ACCESS` | `private` if the Blob store was created with private access (recommended), otherwise `public` |

Never commit `.env`; it is already ignored by git.

## Accounts and roles

Nobody can sign up publicly. Administrators create every account under **Portal → Users**. New users must change their password the first time they sign in.

Everyone has one account. What they may do comes from their main role plus the areas given to them under **Portal → Admins and teachers**. Areas are stored as data, so a new department admin never needs a code change.

| Who | Can do |
| --- | --- |
| Main admin | Everything, in all four pillars; gives roles; publishes servants, history and gallery; audit log |
| Course admin (all grades, or one) | Registers students, classes, enrollments and transfers, teachers, timetable, results, year-end promotion |
| Hymn study admin (all groups, or one) | Hymn groups, members, teachers, timetable, attendance, awards |
| Abinet admin (all levels, or one) | Abinet levels and groups, placement and advancement, teachers, timetable, attendance, awards |
| Department admin | Only their own department: members, timetable, attendance, notices, drafts for the website |
| Content admin, media manager | Drafts for servants, history and gallery (media managers also the blog and programmes) |
| Teacher | Only the classes, hymn groups and Abinet levels they teach: attendance, marks, materials, notices |
| Student | Only their own home page: places in all four pillars, schedule, attendance, published results, awards, notices |

The rules are enforced on the server: pages and actions ask `src/lib/permissions.ts`, and the services in `src/domain` check the exact group or student again. The database backs up the most important ones (one active class per year, one hymn group, one Abinet level, one attendance record per session, consent before publishing).

Sign-in attempts are rate limited. Banned users are signed out at once.

## How grading works

- **Grading Settings** sets the assessment categories and their weights, the letter scale and the passing mark.
- Teachers enter marks for each assessment in the gradebook. Quizzes, and assignments linked to an assessment, fill in marks automatically.
- A missing mark is not a zero: it stays empty and is counted as missing. The total treats it as 0.
- **Publishing** saves a frozen, versioned snapshot of the results. Later changes to weights, the scale or marks never change grades that were already published; publishing again creates a new version.
- Every mark change, grade publication and sensitive admin action is written to the **Audit Log**.
- Only course admins publish, and only when the weights in use add up to 100. A course can have its own weights.
- After publishing, changing a mark needs a reason.

## Files and uploads

Uploads (materials, assignment attachments, student submissions) are limited to 25 MB and a list of allowed file types. They are stored in **Vercel Blob**. Files are only served through `/api/files/…`, which checks that the viewer may see each file and then streams it from Blob on the server; raw blob URLs are never sent to browsers:
- administrators see everything;
- the course teacher sees their course's files;
- enrolled students see published items;
- each student sees their own submissions.

Use a Blob store created with **private** access and set `BLOB_ACCESS=private`: blobs then have no public URL at all. With a public store, file keys contain a random 128-bit ID, so URLs cannot be guessed, but anyone who obtained a raw URL could open it.

## Scripts

| Command | |
| --- | --- |
| `pnpm dev` | Development server |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm typecheck` | Generate route types and run TypeScript |
| `pnpm lint` | ESLint |
| `pnpm db:generate` | Create a migration after changing `src/db/schema.ts` |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:seed` | Seed the first admin and defaults |
| `pnpm db:seed:demo` | Add demo people and data in all four pillars; `--remove` deletes it again |
| `pnpm db:seed:demo --logins` | Also give the demo admins, a teacher and a student a password (local database only) |
| `pnpm db:seed:gallery` | Publish the gallery albums made from the openly licensed photos, if there are none yet |
| `pnpm db:seed:servants` | Example servants (invented people) until the church adds its own; `--remove` deletes those nobody has edited |
| `pnpm test` | Rule and permission tests; needs `TEST_DATABASE_URL` |
| `pnpm db:studio` | Browse the database |

## Project layout

```
src/app/[lang]/(site)      public website (home, courses, announcements)
src/app/[lang]/portal      admin / teacher / student portal
src/app/api                auth and permission-checked file downloads
src/domain                 the rules: people, placements, timetable and attendance, results, promotion, showcase, reports
src/server                 server actions (admin, teacher, student, common)
src/lib                    auth, session, access rules, grading, storage, i18n helpers
src/db/schema.ts           database schema
src/i18n                   English and Amharic dictionaries
```

## Work on your own computer

Use a local database, so that nothing touches the real one:

```bash
docker run -d --name abo-db -e POSTGRES_PASSWORD=local -e POSTGRES_DB=abo -p 127.0.0.1:55432:5432 postgres:17-alpine
export DATABASE_URL=postgresql://postgres:local@127.0.0.1:55432/abo DATABASE_URL_UNPOOLED=$DATABASE_URL
export STORAGE_DIR=$PWD/storage BETTER_AUTH_URL=http://localhost:3217 NEXT_PUBLIC_APP_URL=http://localhost:3217
pnpm db:migrate && pnpm db:seed && pnpm db:seed:demo --logins   # prints the local demo logins
pnpm dev --port 3217
```

Tests erase their database, so they only accept a local one with "test" in its name:

```bash
docker exec abo-db createdb -U postgres abo_test
TEST_DATABASE_URL=postgresql://postgres:local@127.0.0.1:55432/abo_test pnpm test
```

## Putting the four pillars online

1. Back up the database (below).
2. `pnpm db:migrate`. It keeps existing enrollments, attendance and results. The old version cannot save attendance or enrollments once this has run, so deploy right after it.
3. Deploy, then run `pnpm db:seed` once. It adds grades 1 to 12 and the placeholder groups, and changes nothing that exists.
4. In the portal: rename the placeholder departments and Abinet levels, then give the admin roles.

## Backup and restore

```bash
pg_dump "$DATABASE_URL_UNPOOLED" --format=custom --no-owner --file=abo-$(date +%F).dump   # weekly, and before every migration
pg_restore --clean --if-exists --no-owner --dbname "$OTHER_DATABASE_URL" abo-2026-12-16.dump # try it on an empty database first
```

Neon also keeps a history you can restore from in its console. Uploaded files are in Vercel Blob and are not part of the dump. The dump contains children's personal data: keep it encrypted and private.

## Check by hand after a change

1. Register a student, sign in with the printed code, change the password.
2. As four different admins, place that student in a class, a hymn group, an Abinet level and two departments.
3. As one department admin, open another department's address directly: it must be refused.
4. On a phone, take attendance for today's session as a teacher.
5. Enter marks; publishing is blocked until the weights add up to 100; the student sees results only after publishing.
6. Transfer the student: the old class is in the history with dates.
7. Run the year-end promotion for one class, with one override and a reason.
8. Sign out: Servants, History and Gallery show published items only. A draft is not visible.
