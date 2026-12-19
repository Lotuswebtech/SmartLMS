# Deploy SmartLMS

Production is the Next.js app and PostgreSQL on Railway. Local development stays on the Docker database on this PC. Do not point the local `.env` at the production database.

## What is already in the app

- Sign-in uses email and password. Passwords are stored with bcrypt. Sessions are signed cookies.
- Students create their own accounts. A student must verify email before enrolling.
- Teachers join only from an admin invitation.
- Admins publish courses, manage users, and change settings.
- Every permission check runs on the server.

## Railway project

1. Create a Railway project named SmartLMS.
2. Add PostgreSQL. Add a second environment named `staging`, with its own PostgreSQL.
3. Add a web service from the GitHub repository. Set the branch to `main` for production and a staging branch, or the same branch, for staging.
4. On the web service, set:
   - Build command: `npm ci && npx prisma generate && npm run build`
   - Pre-deploy command: `npx prisma migrate deploy`
   - Start command: `npm run start`
   - Health check path: `/api/health`
5. Set these variables on the web service. Use the Postgres private URL, not the public URL, for `DATABASE_URL`.

| Variable | Production value |
| --- | --- |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
| `AUTH_SECRET` | A new random string, at least 32 characters |
| `APP_URL` | `https://` plus the production domain |
| `EMAIL_FROM` | The verified sender, for example `SmartLMS <no-reply@your-domain>` |
| `RESEND_API_KEY` | The Resend key |
| `S3_ENDPOINT` | The bucket endpoint |
| `S3_REGION` | The bucket region, or `auto` |
| `S3_BUCKET` | The bucket name |
| `S3_ACCESS_KEY_ID` | The bucket access key |
| `S3_SECRET_ACCESS_KEY` | The bucket secret |

The repository file `.railway/railway.ts` describes the same build, start, migration, and health check. Apply it with the Railway CLI after `railway login` and `railway link`. Variables stay in the Railway dashboard.

6. Attach the custom domain and turn on HTTPS. The app already sends HSTS in production.
7. After the first successful deploy, create the admin account. In a Railway shell, or locally with the production `DATABASE_URL` for that one command:

```powershell
$env:ADMIN_EMAIL="admin@your-domain"
$env:ADMIN_PASSWORD="choose-a-password"
$env:ADMIN_NAME="SmartLMS Admin"
npm run db:seed:production
```

Production seed creates the admin, the three categories, and default settings. It does not create the demo teacher, demo student, or sample course. Running it again does not change an existing admin password.

8. Sign in as that admin and change the password if the seed password was shared. Replace the placeholder privacy policy and terms in Settings before launch.

Staging uses the same steps with its own database, `APP_URL`, and `AUTH_SECRET`. Use staging for the acceptance journeys. Keep demo accounts off production.

## GitHub

The repository has no remote yet. Push `main` to GitHub, then connect that repository to the Railway web service.

`.github/workflows/ci.yml` runs lint, typecheck, unit tests, a production build, and the Chromium end-to-end tests on every pull request. In Railway, turn on “Wait for CI” so `main` deploys only after that workflow passes.

## Backups

Enable Railway PostgreSQL backups if the plan includes them.

`.github/workflows/backup.yml` runs every day at 02:00 UTC. It needs these GitHub secrets:

- `BACKUP_DATABASE_URL`: the public Postgres URL
- `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`

The job writes `backups/YYYY-MM-DD.sql.gz` and copies uploaded files to `backups/files/YYYY-MM-DD/`. Files older than 30 days are deleted. Turn on bucket versioning as well, if the storage provider supports it.

Restore drill, still to run after staging exists:

1. Create a fresh staging database, or empty the staging database.
2. Download the latest `backups/YYYY-MM-DD.sql.gz`.
3. Restore with `gunzip` and `psql`.
4. Copy `backups/files/YYYY-MM-DD/` back to the staging bucket prefix.
5. Open staging, sign in, and download one certificate.
6. Record the date and how long the restore took below.

Restore drill date: not run yet.
Restore drill duration: not run yet.

## Monitoring

- Point a free uptime monitor, such as UptimeRobot or Better Stack, at `https://your-domain/api/health`. Send failure email to the development team.
- Railway keeps deploy and runtime logs. Search those logs for `Health check failed` and for server errors. Add Sentry later if the team wants alerts on a 5xx spike.
- Set a Railway usage alert so the monthly bill cannot grow unnoticed.

## Email

1. Add the sending domain in Resend.
2. Add the SPF and DKIM records Resend shows, on the domain DNS.
3. Set `EMAIL_FROM` to an address on that domain.
4. From production, send one message for each template: welcome, verify email, password reset, teacher invitation, course published, changes requested, and certificate issued.

Until `RESEND_API_KEY` is set, the app prints email in the server log and does not send it.

## Files

Uploads go to the S3-compatible bucket when the `S3_*` variables are set. Without those variables, files are stored on the app disk. Railway replaces that disk on every deploy, so production must use the bucket.

## Cost

Checked against Railway’s published rates in December 2026. Usage is billed for what the services actually consume.

| Service | Plan | Expected monthly cost |
| --- | --- | --- |
| Railway Hobby | $5 minimum, includes $5 of usage | $5 if usage stays inside the credit. A small always-on app plus Postgres is often above that credit. Read the first week of Estimated Usage before launch. |
| Railway Postgres | Billed as CPU, memory, and disk | About $6 to $7 for a small always-on database, from public rate write-ups. Confirm on the Railway bill. |
| Railway web service | Same usage rates | Depends on memory. A Next.js app often needs more than 0.5 GB. |
| Resend | Free tier, then paid | $0 while volume stays in the free tier. |
| Object storage | Provider’s storage and egress rates | A few dollars or less for course PDFs and certificates at this size. |
| Uptime monitor | Free tier | $0 |
| Domain | Registrar | The domain’s yearly price, divided by 12. |

Hobby volume storage is capped at 5 GB. Move to Pro if the database or the plan needs more. Set the usage alert in Railway workspace settings.

## Local check

```powershell
npm run db:deploy
```

Then open `http://localhost:3000/api/health`. A healthy app returns `{"ok":true}`.
