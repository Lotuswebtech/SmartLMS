import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

export type CertificatePageSize = "letter" | "a4";

const pageSizes: Record<CertificatePageSize, { width: number; height: number }> = {
  letter: { width: 792, height: 612 },
  a4: { width: 841.89, height: 595.28 },
};

export type CertificatePdfInput = {
  pageSize: CertificatePageSize;
  siteName: string;
  studentName: string;
  courseTitle: string;
  issuedAt: Date;
  teacherName: string;
  signatoryName: string;
  signatoryTitle: string;
  code: string;
  checkUrl: string;
  logo: Uint8Array | null;
  signature: Uint8Array | null;
};

/** Landscape certificate. Standard fonts only, so a long name is drawn smaller. */
export async function buildCertificatePdf(input: CertificatePdfInput): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const size = pageSizes[input.pageSize];
  const page = doc.addPage([size.width, size.height]);
  const ink = rgb(0.12, 0.16, 0.22);
  const margin = 36;

  page.drawRectangle({
    x: margin,
    y: margin,
    width: size.width - margin * 2,
    height: size.height - margin * 2,
    borderColor: rgb(0.11, 0.31, 0.55),
    borderWidth: 3,
  });

  const maxText = size.width - 140;
  let y = size.height - 78;
  const logo = await embedOptional(doc, input.logo);
  if (logo) {
    const scale = Math.min(140 / logo.width, 48 / logo.height);
    const width = logo.width * scale;
    const height = logo.height * scale;
    page.drawImage(logo, { x: (size.width - width) / 2, y: y - height, width, height });
    y -= height + 16;
  }

  drawCentered(page, pdfText(input.siteName) || "SmartLMS", y, font, 12, ink);
  y -= 34;
  drawCentered(page, "Certificate of Completion", y, bold, 28, ink);
  y -= 34;
  drawCentered(page, "This certifies that", y, font, 12, ink);
  y -= 40;

  const name = pdfText(input.studentName) || "Student";
  const nameSize = fitSize(bold, name, 32, maxText, 14);
  drawCentered(page, name, y, bold, nameSize, ink);
  y -= nameSize + 18;
  drawCentered(page, "has completed", y, font, 12, ink);
  y -= 28;

  const title = pdfText(input.courseTitle) || "Course";
  const titleSize = fitSize(bold, title, 20, maxText, 12);
  drawCentered(page, title, y, bold, titleSize, ink);
  y -= titleSize + 22;

  const date = input.issuedAt.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  drawCentered(page, `Completed on ${date}`, y, font, 12, ink);
  y -= 20;
  drawCentered(page, `Teacher: ${pdfText(input.teacherName) || "Teacher"}`, y, font, 12, ink);

  const signature = await embedOptional(doc, input.signature);
  if (signature) {
    const scale = Math.min(160 / signature.width, 48 / signature.height);
    const width = signature.width * scale;
    const height = signature.height * scale;
    const imageY = Math.max(108, y - height - 16);
    page.drawImage(signature, { x: (size.width - width) / 2, y: imageY, width, height });
    y = imageY - 16;
  } else {
    y -= 36;
  }

  const signatory = pdfText(input.signatoryName);
  if (signatory) {
    drawCentered(page, signatory, y, bold, 12, ink);
    y -= 16;
  }
  const signatoryTitle = pdfText(input.signatoryTitle);
  if (signatoryTitle) {
    drawCentered(page, signatoryTitle, y, font, 11, ink);
  }

  drawCentered(page, input.code, 64, bold, 11, ink);
  const url = pdfText(input.checkUrl);
  drawCentered(page, url, 48, font, fitSize(font, url, 9, maxText, 7), ink);

  return Buffer.from(await doc.save());
}

function fitSize(font: PDFFont, text: string, size: number, maxWidth: number, min: number): number {
  let current = size;
  while (current > min && font.widthOfTextAtSize(text, current) > maxWidth) {
    current -= 1;
  }
  return current;
}

function drawCentered(page: PDFPage, text: string, y: number, font: PDFFont, size: number, color: ReturnType<typeof rgb>) {
  const width = font.widthOfTextAtSize(text, size);
  page.drawText(text, { x: (page.getWidth() - width) / 2, y, size, font, color });
}

function pdfText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function embedOptional(doc: PDFDocument, bytes: Uint8Array | null) {
  if (!bytes || bytes.length < 8) {
    return null;
  }
  try {
    if (bytes[0] === 0x89 && bytes[1] === 0x50) {
      return await doc.embedPng(bytes);
    }
    if (bytes[0] === 0xff && bytes[1] === 0xd8) {
      return await doc.embedJpg(bytes);
    }
  } catch {
    return null;
  }
  return null;
}
