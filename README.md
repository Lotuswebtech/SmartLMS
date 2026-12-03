# SmartLMS

Free, English-only web LMS for the Hindu Heritage Foundation of America.
Built with Next.js (App Router), PostgreSQL on Railway, Prisma, Auth.js, and Tailwind + shadcn/ui.

See `docs/prd-summary.md` for the condensed product spec and `.cursor/rules/smartlms.mdc` for project conventions.

## Prerequisites

- Node.js 20+ and npm
- A Railway account with a **PostgreSQL** service (app will also deploy on Railway)
- Optional later: Resend API key (email) and an S3-compatible bucket (e.g. Cloudflare R2)

## Connecting to Railway PostgreSQL

1. Create a Railway project and add a **PostgreSQL** plugin/service.
2. Open the Postgres service → **Variables** (or Connect) and copy the **public** `DATABASE_URL` for local development.
3. Keep the private/internal URL for the Railway-hosted app service.

## Environment setup

```bash
cp .env.example .env
```

Fill in at least:

| Variable | Notes |
| --- | --- |
| `DATABASE_URL` | Railway Postgres **public** URL for local use |
| `AUTH_SECRET` | `openssl rand -base64 32` |
| `APP_URL` | `http://localhost:3000` locally |
| `EMAIL_FROM` | Sender shown in outbound mail |

`S3_*` and `RESEND_API_KEY` can stay empty until file upload / email features are wired.

Validated at runtime by `lib/env.ts` (import that module only where env is needed).

## Running locally

```bash
npm install
npx prisma generate
npm run db:migrate   # when schema models exist
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` / `npm start` | Production build and serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests (`tests/unit`) |
| `npm run test:e2e` | Playwright e2e (`tests/e2e`) |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:deploy` | `prisma migrate deploy` (CI/prod) |
| `npm run db:seed` | Seed via `tsx prisma/seed.ts` |
| `npm run format` | Prettier write |

## Stack notes

- One full-stack Next.js app (no `src/` directory); import alias `@/*`
- Database access only through Prisma (v6 — classic client; Prisma 7 needs a driver adapter)
- Auth.js (NextAuth v5) + bcrypt — wired in a later prompt
- Deploy target: Railway (app + Postgres)
