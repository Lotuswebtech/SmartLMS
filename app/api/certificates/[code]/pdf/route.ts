import { NextResponse } from "next/server";
import { storeCertificatePdf } from "@/lib/certificates/store";
import { getCurrentUser } from "@/lib/auth/guards";
import { db } from "@/lib/db";
import { getObject } from "@/lib/storage";

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", `/api/certificates/${code}/pdf`);
    return NextResponse.redirect(login);
  }

  const certificate = await db.certificate.findUnique({
    where: { code },
    select: {
      code: true,
      pdfKey: true,
      revokedAt: true,
      enrollment: { select: { userId: true } },
    },
  });
  if (!certificate || (user.role !== "ADMIN" && certificate.enrollment.userId !== user.id)) {
    return new NextResponse("No certificate found", { status: 404 });
  }
  if (certificate.revokedAt) {
    return new NextResponse("This certificate has been revoked", { status: 410 });
  }

  let pdfKey = certificate.pdfKey;
  if (!pdfKey) {
    const stored = await storeCertificatePdf(certificate.code);
    if (stored) {
      const refreshed = await db.certificate.findUnique({
        where: { code: certificate.code },
        select: { pdfKey: true },
      });
      pdfKey = refreshed?.pdfKey ?? null;
    }
  }
  if (!pdfKey) {
    return new NextResponse("The certificate file is not ready yet. Try again.", { status: 503 });
  }

  const object = await getObject(pdfKey);
  if (!object) {
    return new NextResponse("The certificate file is not ready yet. Try again.", { status: 503 });
  }

  return new NextResponse(new Uint8Array(object.body), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${certificate.code}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
