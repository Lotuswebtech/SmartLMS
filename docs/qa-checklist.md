# SmartLMS QA checklist

Hardening pass for NFR-1, NFR-2, NFR-4, NFR-5, NFR-6, NFR-7, and NFR-10. A ticked item was checked in this pass. An open item is still unverified or unmet.

## Security (NFR-4)

- [x] Server actions parse input with Zod, then call `requireUser`, `requireRole`, or `requireCourseEditor` before a write. Public exceptions are signup, login, password reset, invite acceptance, and the rate-limited client error report.
- [x] `POST /api/uploads` rejects a missing or foreign `Origin` header.
- [x] Private file keys are served only after a sign-in and an access check. Another student's certificate PDF returns 404.
- [x] The student quiz page does not select correct answers. They are returned only after a submission.
- [x] Rich text is sanitized with `sanitizeRichText` on save and on render. Branding CSS is emitted only for a six-digit hex color.
- [x] Upload checks use file magic bytes.
- [x] Login, signup, forgot-password, and the public certificate check are rate limited.
- [x] Security headers include HSTS, `nosniff`, and a Content-Security-Policy that allows YouTube, Vimeo, and a configured storage origin. Production `script-src` omits `unsafe-eval`.
- [ ] `npm audit` reports 4 high findings and 0 critical. All four are Prisma CLI dependencies (`deepmerge-ts`, `effect`, via `@prisma/config`). The suggested fix is a Prisma downgrade, which was left undone. These packages are not on the request path.

## Privacy (NFR-5)

- [x] The site footer links to Privacy and Terms on every page.
- [x] Signup requires the terms checkbox and links to the terms and privacy pages.
- [x] No analytics script is loaded unless `NEXT_PUBLIC_ANALYTICS_SRC` is set. The session cookie is the Auth.js cookie.
- [ ] Account deletion is implemented: a student can request deletion from the profile, and an admin can complete it. That flow was not clicked again in this pass, so the seed student stays available for the other journeys.

## Accessibility (NFR-6)

- [x] `@axe-core/playwright` on Chromium found no serious or critical violations on home, catalog, course landing, signup, login, dashboard, certificates, video/reading/PDF preview, quiz preview, the course builder, and admin users.
- [x] A reading lesson and a quiz can be operated from the keyboard (Next, then a radio choice).
- [x] Focused controls show a 2px outline. The 404 page at 360px wide had `scrollWidth` 360.
- [x] YouTube embeds set `cc_load_policy=1`.
- [x] Light-theme muted text was darkened for contrast. Axe did not report a serious contrast failure on the scanned pages.

## Performance (NFR-1, NFR-2)

- [ ] Lighthouse was not run, so LCP under 2.5 s on catalog, landing, and player is unmeasured.
- [ ] k6 is not installed. `tests/load/learning.js` runs 50 virtual users for 30 seconds against the catalog, a course landing, and the lesson entry URL, with a p95 threshold of 500 ms. The script does not log in, complete lessons, or submit quizzes, because those writes would consume seed attempts and issue certificates. p95 was not measured.
- [x] Report indexes from the reporting work remain in place. No new slow-query log was collected in this pass.

## Compatibility (NFR-7)

- [x] Playwright projects exist for Chromium, Firefox, WebKit, 360×740, and 768×1024.
- [x] The journeys, accessibility scans, and permission checks passed on Chromium.
- [ ] Firefox and WebKit browsers are not installed on this machine, so those projects were not executed. A full `npx playwright test` needs `npx playwright install firefox webkit` first.

## End-to-end journeys

- [x] Student: enroll, complete the reading and PDF lessons, pass the required quiz, see the certificate dialog, download a PDF, and verify the code. The certificate count stays at 1.
- [ ] The same journey does not finish the remaining video lesson to 100%. Video completion is recorded when the player reports 90% watched. `completeLessonAction` trusts that client report. A second certificate is prevented by the unique certificate per enrollment, which the count assertion checks at issue time.
- [x] Teacher: accept an invite, create a course with video, reading, PDF, and quiz lessons, open preview, and submit for review.
- [x] Admin: request changes, teacher resubmits, admin publishes, and the course appears in the catalog.
- [x] A student receives 403 on teacher and admin pages and cannot download another student's certificate. A teacher receives 403 on admin users.

## Coverage

- [x] `lib/domain` line coverage is 95.1% (311 of 327 lines), above the 90% threshold in `vitest.config.mts`. `npm test` does not enable coverage. `npx vitest run --coverage` does.

## Error pages

- [x] A missing URL shows “Page not found” with a link back to the catalog.
- [x] A forbidden page shows “Access denied”. The permission journeys received HTTP 403.
- [x] `app/error.tsx` and `app/global-error.tsx` show “Something went wrong” and send the message and digest to the server through a rate-limited action. The error screen itself was not triggered in the browser.

## Continuous integration

- [ ] The journeys passed locally on Chromium. A CI workflow is part of the deploy prompt and is not in this repository yet.
