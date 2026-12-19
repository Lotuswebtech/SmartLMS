import { LocalDate } from "@/components/local-date";
import { CertificateAdmin } from "@/components/admin/certificate-admin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { db } from "@/lib/db";

export const instant = false;

export default async function AdminCertificatesPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const code = (await searchParams).code?.trim().toUpperCase() ?? "";
  const certificate = code
    ? await db.certificate.findUnique({
        where: { code },
        select: {
          code: true,
          studentName: true,
          courseTitle: true,
          issuedAt: true,
          revokedAt: true,
          enrollment: { select: { user: { select: { name: true, email: true } } } },
        },
      })
    : null;

  return (
    <section className="flex flex-col gap-6 px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Certificates</h1>
      <form className="flex flex-wrap items-end gap-3" method="get">
        <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="admin-certificate-code">
          Certificate code
          <Input id="admin-certificate-code" name="code" defaultValue={code} className="w-56" />
        </label>
        <Button type="submit">Look up</Button>
      </form>
      {code && !certificate ? <p>No certificate found</p> : null}
      {certificate ? (
        <div className="flex max-w-xl flex-col gap-4 rounded-lg border p-4">
          <dl className="flex flex-col gap-2">
            <div>
              <dt className="text-sm text-muted-foreground">Code</dt>
              <dd>{certificate.code}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Name on certificate</dt>
              <dd>{certificate.studentName}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Current account name</dt>
              <dd>
                {certificate.enrollment.user.name} ({certificate.enrollment.user.email})
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Course</dt>
              <dd>{certificate.courseTitle}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Issued</dt>
              <dd>
                <LocalDate value={certificate.issuedAt.toISOString()} />
              </dd>
            </div>
          </dl>
          <CertificateAdmin code={certificate.code} revoked={certificate.revokedAt != null} />
        </div>
      ) : null}
    </section>
  );
}
