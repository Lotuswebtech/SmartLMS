import { headers } from "next/headers";
import { rateLimit } from "@/lib/auth/rate-limit";
import { LocalDate } from "@/components/local-date";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { db } from "@/lib/db";

export const instant = false;

export default async function CertificateCheckPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const query = (await searchParams).code?.trim().toUpperCase() ?? "";
  let limited = false;
  let certificate: {
    studentName: string;
    courseTitle: string;
    issuedAt: Date;
    revokedAt: Date | null;
  } | null = null;

  if (query) {
    const headerList = await headers();
    const ip = headerList.get("x-forwarded-for")?.split(",")[0]?.trim() || headerList.get("x-real-ip") || "local";
    const decision = rateLimit(`certificate-check:${ip}`, 30, 15 * 60 * 1000);
    if (!decision.ok) {
      limited = true;
    } else {
      certificate = await db.certificate.findUnique({
        where: { code: query },
        select: { studentName: true, courseTitle: true, issuedAt: true, revokedAt: true },
      });
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-xl flex-col gap-6 px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Check a certificate</h1>
      <form className="flex flex-col gap-3" method="get" action="/certificates/check">
        <label className="flex flex-col gap-1 text-sm font-medium" htmlFor="certificate-code">
          Certificate code
          <Input id="certificate-code" name="code" defaultValue={query} autoComplete="off" required />
        </label>
        <Button type="submit" className="w-fit">
          Check
        </Button>
      </form>
      {limited ? <p role="alert">Too many lookups. Try again in a little while.</p> : null}
      {query && !limited && !certificate ? <p>No certificate found</p> : null}
      {certificate?.revokedAt ? <p>This certificate has been revoked</p> : null}
      {certificate && !certificate.revokedAt ? (
        <dl className="flex flex-col gap-2 rounded-lg border p-4">
          <div>
            <dt className="text-sm text-muted-foreground">Student</dt>
            <dd>{certificate.studentName}</dd>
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
      ) : null}
    </section>
  );
}
