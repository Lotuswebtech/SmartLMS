import { describe, expect, it } from "vitest";
import { buildCertificatePdf } from "@/lib/certificates/pdf";

describe("buildCertificatePdf", () => {
  it("writes a landscape PDF for a long name", async () => {
    const pdf = await buildCertificatePdf({
      pageSize: "letter",
      siteName: "SmartLMS",
      studentName: "A Very Long Student Name ".repeat(8),
      courseTitle: "Welcome to SmartLMS",
      issuedAt: new Date("2026-12-15T00:00:00Z"),
      teacherName: "Sample Teacher",
      signatoryName: "Ada Lovelace",
      signatoryTitle: "Director",
      code: "SL-ABCD-EFGH",
      checkUrl: "http://localhost:3000/certificates/check?code=SL-ABCD-EFGH",
      logo: null,
      signature: null,
    });

    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(pdf.length).toBeGreaterThan(500);
  });
});
