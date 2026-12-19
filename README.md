# SmartLMS

Free, English-only learning platform for Hindu Heritage Foundation of America. Students enroll in published courses, work through lessons and quizzes, and earn a certificate at 75% completion when every required quiz is passed.

This repository is the SmartLMS app: Next.js, Tailwind, shadcn/ui, and Prisma. It runs on this PC.

## Prerequisites

- Node.js 22
- Docker Desktop

PostgreSQL for this app is a local Docker container, because port 5432 is already used by another project. Start it with:

```powershell
docker start smartlms-postgres
```

The first time, create it with:

```powershell
docker run -d --name smartlms-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_USER=postgres -e POSTGRES_DB=smartlms -p 5435:5432 -v smartlms-pgdata:/var/lib/postgresql/data --restart unless-stopped postgres:16-alpine
```

`DATABASE_URL` in `.env` points at `localhost:5435`. User and password are `postgres` / `postgres`.

## Database

```powershell
npx prisma migrate dev
npm run db:seed
```

Seed accounts (change the admin password before any shared use):

- admin@smartlms.local / ChangeMe123!
- teacher@smartlms.local / ChangeMe123!
- student@smartlms.local / ChangeMe123!

The sample course is "Welcome to SmartLMS". A later `prisma migrate dev` may offer to drop `Course.searchVector` or its GIN index. Do not apply that change. The column is a stored generated full-text vector from the init migration.

## Setup

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Fill in `AUTH_SECRET` (a long random string). Email and file-storage keys can stay empty until those services are connected. The app reads configuration from `.env` and stops with a clear error if a required value is missing.

```bash
npm install
npx prisma generate
npm run dev
```

Open http://localhost:3000.

Production hosting in the spec is Railway (the app plus PostgreSQL). This checkout is set up for local development first. Deploy steps are in `docs/deployment.md`. Keep the local `.env` on the Docker database.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the local app |
| `npm run build` | Production build |
| `npm run start` | Run the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript without emitting files |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Browser smoke test (Playwright) |
| `npm run db:migrate` | Create a local Prisma migration |
| `npm run db:deploy` | Apply migrations |
| `npm run db:seed` | Seed local demo data |
| `npm run db:seed:production` | Create the production admin, categories, and settings |
| `npm run format` | Prettier |

## Stack notes

- Next.js App Router, TypeScript strict, no `src/` directory
- Prisma 6 with PostgreSQL. Later prompt files use `new PrismaClient()` and a `url` in `schema.prisma`. Prisma 7 changes that setup, so this project stays on Prisma 6.
- Auth.js credentials login. Sessions last 30 days when “Remember me” is checked, and 24 hours of inactivity otherwise. Login, signup, and password reset are rate limited in memory, which is enough for this single app instance. In development, verification and reset emails are printed in the terminal that runs `npm run dev`.
- shadcn/ui uses the neutral Radix Nova preset and CSS variables. The current registry has no `form` files, so `components/ui/form.tsx` is the shared form wrapper and `components/ui/field.tsx` is the field layout component.
