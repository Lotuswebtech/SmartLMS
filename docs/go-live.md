# Go-live checklist

Tick an item only after it has been done on the production site.

- [ ] Launch courses are published.
- [ ] A student can sign up, verify email, enroll, reach 75%, pass every required quiz, download the certificate, and verify the code.
- [ ] A teacher can accept an invitation, build a course, and submit it.
- [ ] An admin can request changes and then publish.
- [ ] A student cannot open teacher or admin pages.
- [ ] Lighthouse LCP is under 2.5 seconds on the catalog, a course page, and the player.
- [ ] The load test p95 is under 500 ms.
- [ ] The security review has no open high or critical issue on the request path.
- [ ] Privacy policy, terms, and certificate wording are approved by the sponsor.
- [ ] Production email sends from the organization domain, with SPF and DKIM.
- [ ] A database backup has been restored into staging, and the date is recorded in `docs/deployment.md`.
- [ ] The uptime monitor alerts the team when `/api/health` fails.
- [ ] Admin and teacher guides are written.
- [ ] The sponsor has signed off.
