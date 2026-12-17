# PastPaper — A/L Question Bank & Paper Generator

A bilingual (English + Tamil) question bank and generated-paper workspace for A/L teachers. Store past/model papers, write MCQ, structured and essay questions, assemble papers from selected questions, freeze them as snapshots, and export print-ready PDF and editable Word documents.

## Features

- **Question bank** with subject, year range, term/model type, question type, topic tree (includes subtopics), tag, difficulty, marks range and full-text search across English and Tamil.
- **Bilingual question editor** with side-by-side EN | TA fields, MCQ options, reorderable structured parts with per-part marks and model answers, topic multi-select, free-form tags and image uploads (caption + language).
- **Dynamic question types** — admins can add MCQ or written question types at any time.
- **Generated paper builder** with filtered question search, staging cart, drag-to-reorder (`@dnd-kit`), marks overrides, sections, instructions, duration, language and numbering mode (auto or preserve original).
- **Frozen snapshots** — exporting or viewing a generated paper always reads `snapshotJson`, so later edits to source questions never change an existing paper.
- **Exports**
  - PDF question paper and answer key (sections, marks, images, embedded Inter + Noto Sans Tamil).
  - Word `.docx` question paper, answer key, or both (fonts and images embedded; editable).
  - Language: English only, Tamil only, or both (stacked EN then TA).
- **Roles** — `ADMIN` manages subjects, topics, question types and users; `TEACHER` manages own papers, questions and generated papers, can view all bank questions and create tags.
- Responsive layout (drawer navigation on mobile, cards instead of tables), loading skeletons, empty states, error boundaries, toasts and dark mode.

## Tech stack

Next.js 15 (App Router, TypeScript) · Tailwind CSS · shadcn-style Radix components · Zustand · TanStack Query · TanStack Table · Prisma · PostgreSQL (Neon) · NextAuth credentials (JWT) · Zod + React Hook Form · `docx` · `playwright-core` / `@sparticuz/chromium` · Vercel Blob (or local uploads in dev).

## Local setup

Prerequisites: Node.js 20+, PostgreSQL, and Chrome or Edge installed (for local PDF export).

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env` from `.env.example` and set at least:

   ```env
   DATABASE_URL="postgresql://postgres:admin@localhost:5432/pastpaper?schema=public"
   NEXTAUTH_SECRET="<random 32-byte base64 string>"
   NEXTAUTH_URL="http://localhost:3000"
   ```

   Generate a secret with `openssl rand -base64 32`.

3. Apply migrations and seed sample data:

   ```bash
   npm run db:deploy      # apply existing migrations (use `npm run db:migrate` while changing the schema)
   npm run db:seed
   ```

4. Start the app:

   ```bash
   npm run dev
   ```

   Open <http://localhost:3000>.

### Seed accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@pastpaper.lk` | `Admin@12345` |
| Teacher | `teacher@pastpaper.lk` | `Teacher@12345` |

Change these credentials before using the app with real data. The seed also creates three subjects (Physics, Chemistry, Combined Maths) with topic trees, the default question types (MCQ, Structured, Essay), sample papers/questions and one sample generated paper. It is idempotent.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | `prisma generate` + production build |
| `npm start` | Start the production build |
| `npm run typecheck` | TypeScript check |
| `npm run db:migrate` | Create/apply migrations in development |
| `npm run db:deploy` | Apply committed migrations (production) |
| `npm run db:seed` | Run the seed script |
| `npm run db:studio` | Prisma Studio |

## PDF / Word export notes

- **PDF** renders the paper as HTML (fonts inlined as base64 from `lib/pdf/fonts-data.ts`, images embedded as data URLs) and prints it with headless Chromium.
  - Locally, `playwright-core` uses Chrome or Edge auto-detected from common install paths, or `CHROME_PATH` if set.
  - On Vercel / AWS Lambda (`VERCEL` or `AWS_LAMBDA_FUNCTION_NAME` set), it uses `@sparticuz/chromium` instead. Set `USE_SPARTICUZ_CHROMIUM=1` to force that path locally.
  - Both export routes set `maxDuration = 60`; make sure your Vercel plan allows it.
- **DOCX** embeds `Inter-Regular/Bold` and `Noto Sans Tamil` from `public/fonts/ttf/` via `docx` font embedding, and embeds images as PNG via `sharp`.
- Font data is generated from `@fontsource` packages by `scripts/generate-fonts.mjs`. Re-run it if you change the font files:

  ```bash
  node scripts/generate-fonts.mjs
  ```

## Image uploads

`POST /api/upload` accepts PNG, JPG, WebP or GIF up to 6 MB.

- If `BLOB_READ_WRITE_TOKEN` is set, images are stored in Vercel Blob and the public Blob URL is saved.
- Otherwise (local development) images are written to `.data/uploads/` and served by `/api/files/[name]`.

On Vercel, configure a Blob store and set `BLOB_READ_WRITE_TOKEN`; uploads fail with a clear error when neither Blob nor local storage is available.

## Deploying to Vercel + Neon

1. Create a Neon PostgreSQL project and copy the pooled connection string (add `?sslmode=require` if needed).
2. Push this repository to GitHub and import it in Vercel.
3. Set environment variables in Vercel:
   - `DATABASE_URL` — Neon connection string
   - `NEXTAUTH_SECRET` — random secret
   - `NEXTAUTH_URL` — your production URL (for example `https://your-app.vercel.app`)
   - `BLOB_READ_WRITE_TOKEN` — from a Vercel Blob store connected to the project
4. Run migrations and seed against Neon from your machine (point `DATABASE_URL` at Neon):

   ```bash
   npm run db:deploy
   npm run db:seed
   ```

   Alternatively run `npx prisma migrate deploy` as a one-off command. Change the seeded admin password immediately after first login (or update the seed before running it).
5. Deploy. The build runs `prisma generate && next build`. `next.config.ts` traces `@sparticuz/chromium` binaries and `public/fonts/ttf` into the export routes for serverless PDF/DOCX rendering.

## Project structure

```text
app/
  login/                      Sign-in page (credentials)
  (dashboard)/                Authenticated shell: dashboard, questions, papers,
                              generated-papers, subjects, topics, question-types, users
  api/                        REST endpoints (questions, papers, subjects, topics,
                              question-types, tags, users, upload, files,
                              generated-papers/[id]/export/pdf|docx)
components/
  ui/                         Radix-based shadcn-style primitives
  layout/                     Sidebar, topbar, mobile drawer, user menu
  questions/ papers/ generated-papers/ subjects/ topics/ question-types/ users/
lib/
  auth.ts api.ts prisma.ts validations.ts question-utils.ts snapshot.ts
  generated-server.ts question-write.ts export-model.ts storage.ts
  pdf/                        HTML template + Chromium renderer (+ base64 fonts)
  docx/                       Word builder with embedded fonts and images
  stores/builder-store.ts     Zustand builder cart
prisma/
  schema.prisma seed.ts migrations/
middleware.ts                 Auth + admin route protection
```

## Roles and permissions

- **ADMIN**: full access. Creates/edits/deletes subjects, topics, question types and users; can edit/delete any question or past paper; sees all generated papers.
- **TEACHER**: can create/edit/delete own questions and past papers, view the whole question bank, create generated papers and manage only their own generated papers, and add free-form tags. Admin-only pages and APIs (subjects, topics, question types, users) return 403 / redirect to the dashboard.

Note: the brief's acceptance list mentions a teacher adding a question type dynamically, while section 6 says teachers cannot create question types. This implementation follows section 6: question type creation is ADMIN-only.

## Data model notes

- Models follow the requested schema. Extra fields: `Question.updatedAt`, `Question.deletedAt` (soft delete), `GeneratedPaper.language`, `GeneratedPaper.numberingMode`.
- Deleting a question sets `deletedAt` and hides it from the bank and filters; existing generated papers keep their frozen snapshots. Past papers that still have questions (including soft-deleted) cannot be deleted.
- `GeneratedPaperQuestion.snapshotJson` contains the question type, question number, marks, difficulty, translations with explanations, MCQ options (with `isCorrect` and translations), structured parts with translations and answers, images, topic names and tags.
