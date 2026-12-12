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
| `BLOB_ACCESS` | `private` if the Blob store was created with private access (recommended), otherwise `public` |

Never commit `.env`; it is already ignored by git.

## Accounts and roles

Nobody can sign up publicly. Administrators create every account under **Portal → Users**. New users must change their password the first time they sign in.

| Role | Can do |
| --- | --- |
| Administrator | Manage users, academic structure (years, terms, levels, classes), subjects, courses and enrollments; set up grading; edit all website content; publish online video courses; view reports and the audit log |
| Teacher | For assigned courses: post materials, set assignments and quizzes, keep the gradebook, publish grades (if allowed), take attendance and post announcements |
| Student | See enrolled courses and materials, submit assignments, take timed quizzes, and view published grades and their own attendance |

Sign-in attempts are rate limited. Banned users are signed out at once.

## How grading works

- **Grading Settings** sets the assessment categories and their weights, the letter scale and the passing mark.
- Teachers enter marks for each assessment in the gradebook. Quizzes, and assignments linked to an assessment, fill in marks automatically.
- **Publishing** saves a frozen, versioned snapshot of the results. Later changes to weights, the scale or marks never change grades that were already published; publishing again creates a new version.
- Every mark change, grade publication and sensitive admin action is written to the **Audit Log**.
- **Website Content → Teachers can publish grades** controls whether teachers or only administrators can publish.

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
| `pnpm db:studio` | Browse the database |

## Project layout

```
src/app/[lang]/(site)      public website (home, courses, announcements)
src/app/[lang]/portal      admin / teacher / student portal
src/app/api                auth and permission-checked file downloads
src/server                 server actions (admin, teacher, student, common)
src/lib                    auth, session, access rules, grading, storage, i18n helpers
src/db/schema.ts           database schema
src/i18n                   English and Amharic dictionaries
```
