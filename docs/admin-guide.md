# Admin guide

Sign in with the admin account. The admin pages are under `/admin`.

## Invite a teacher

1. Open Invitations.
2. Enter the teacher’s name and email.
3. Send the invitation. The link lasts 7 days.
4. Resend or revoke an invitation from the same page.

Teachers cannot create their own accounts.

## Review and publish a course

1. Open Review.
2. Open a course that is in review.
3. Choose Publish, or write a comment and request changes.
4. To take a live course off the catalog, unpublish it. You can publish it again later.
5. You can reassign a course to another teacher.

Only an admin can publish. A teacher cannot edit a course while it is in review.

## Users

Open Users to search by name or email and to filter by role or status. You can change a role, suspend an account, or reactivate it. A suspended user cannot sign in.

When a student asks to delete an account, the request appears for an admin to complete. Completing it anonymizes that user.

## Settings

Open Settings to change the site name, logo, colors, footer, contact email, certificate details, email templates, privacy policy, and terms. Replace the placeholder privacy policy and terms before launch.

Categories are managed on the Categories page. Drag them into the order students should see.

## Analytics and import

Analytics shows totals for the selected dates and can export a CSV.

Import accepts one course JSON file. Download the sample from the Import page. If the file has an error, nothing is saved. A valid file becomes a draft.

## Backups

Daily database and file backups are described in `docs/deployment.md`. Ask the developer for the latest backup date before a risky change.
