import { buildCertificatePdf, type CertificatePageSize } from "@/lib/certificates/pdf";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import { getObject, putObject } from "@/lib/storage";
import { isStoredFileKey } from "@/lib/storage/paths";

/** Builds the PDF and stores certificates/<code>.pdf. Keeps the row if this fails. */
export async function storeCertificatePdf(code: string): Promise<boolean> {
  const certificate = await db.certificate.findUnique({
    where: { code },
    select: {
      id: true,
      code: true,
      studentName: true,
      courseTitle: true,
      issuedAt: true,
      enrollment: { select: { course: { select: { owner: { select: { name: true } } } } } },
    },
  });
  if (!certificate) {
    return false;
  }

  try {
    const settings = await getSettings();
    const pageSize: CertificatePageSize = settings.certificatePageSize;
    const pdf = await buildCertificatePdf({
      pageSize,
      siteName: settings.siteName,
      studentName: certificate.studentName,
      courseTitle: certificate.courseTitle,
      issuedAt: certificate.issuedAt,
      teacherName: certificate.enrollment.course.owner.name,
      signatoryName: settings.signatoryName,
      signatoryTitle: settings.signatoryTitle,
      code: certificate.code,
      checkUrl: `${env.APP_URL}/certificates/check?code=${certificate.code}`,
      logo: await readImage(settings.logoKey),
      signature: await readImage(settings.signatureKey),
    });
    const key = `certificates/${certificate.code}.pdf`;
    await putObject(key, pdf, "application/pdf");
    await db.certificate.update({ where: { id: certificate.id }, data: { pdfKey: key } });
    return true;
  } catch (error) {
    console.error("Certificate PDF was not stored.", error);
    return false;
  }
}

async function readImage(key: string): Promise<Uint8Array | null> {
  if (!key || !isStoredFileKey(key)) {
    return null;
  }
  const object = await getObject(key);
  return object?.body ?? null;
}
