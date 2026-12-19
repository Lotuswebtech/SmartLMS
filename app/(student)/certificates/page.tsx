import Link from "next/link";
import { LocalDate } from "@/components/local-date";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";

export const instant = false;

export default async function MyCertificatesPage() {
  const user = await requireUser("/certificates");
  const certificates = await db.certificate.findMany({
    where: { enrollment: { userId: user.id } },
    orderBy: { issuedAt: "desc" },
    select: { code: true, courseTitle: true, issuedAt: true, revokedAt: true },
  });

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">My certificates</h1>
      {certificates.length === 0 ? (
        <div className="flex flex-col gap-3 rounded-lg border p-6">
          <p>You don&apos;t have a certificate yet.</p>
          <Button asChild className="w-fit">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {certificates.map((certificate) => (
            <li key={certificate.code} className="flex flex-col gap-2 rounded-lg border p-4">
              <h2 className="text-lg font-medium">{certificate.courseTitle}</h2>
              <p className="text-sm text-muted-foreground">
                <LocalDate value={certificate.issuedAt.toISOString()} />
              </p>
              <p className="text-sm">{certificate.code}</p>
              {certificate.revokedAt ? (
                <p>This certificate has been revoked</p>
              ) : (
                <Button asChild className="w-fit">
                  <a href={`/api/certificates/${certificate.code}/pdf`}>Download</a>
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
