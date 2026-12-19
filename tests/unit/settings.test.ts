import { describe, expect, it } from "vitest";
import { contrastAgainstWhite, readableOnColor } from "@/lib/domain/color";
import { slugify } from "@/lib/domain/slug";
import { validateUpload } from "@/lib/domain/uploads";
import { sanitizeRichText } from "@/lib/sanitize";

const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0x00]);
const pdf = Uint8Array.from([0x25, 0x50, 0x44, 0x46, 0x2d]);

describe("uploads", () => {
  it("accepts a PNG cover and rejects a renamed text file", () => {
    expect(validateUpload("cover", png).ok).toBe(true);
    expect(validateUpload("cover", Uint8Array.from([0x3c, 0x68, 0x74, 0x6d, 0x6c])).ok).toBe(false);
  });

  it("enforces the size limits", () => {
    const bigImage = new Uint8Array(2 * 1024 * 1024 + 1);
    bigImage.set(jpeg);
    expect(validateUpload("logo", bigImage)).toMatchObject({
      ok: false,
      error: "This file is too large. The limit is 2 MB.",
    });

    const bigIcon = new Uint8Array(256 * 1024 + 1);
    bigIcon.set(png);
    expect(validateUpload("favicon", bigIcon).ok).toBe(false);
    expect(validateUpload("favicon", jpeg).ok).toBe(false);

    const bigPdf = new Uint8Array(20 * 1024 * 1024 + 1);
    bigPdf.set(pdf);
    expect(validateUpload("pdf", bigPdf).ok).toBe(false);
    expect(validateUpload("pdf", pdf)).toMatchObject({ ok: true, extension: "pdf" });
  });
});

describe("color contrast", () => {
  it("measures contrast against white", () => {
    expect(contrastAgainstWhite("#000000")).toBeCloseTo(21, 0);
    expect(contrastAgainstWhite("#ffffff")).toBeCloseTo(1, 1);
    expect(readableOnColor("#000000")).toBe("#ffffff");
    expect(readableOnColor("#ffff00")).toBe("#111111");
  });
});

describe("slugs", () => {
  it("builds a url slug from a name", () => {
    expect(slugify("Hindu Culture")).toBe("hindu-culture");
    expect(slugify("  ")).toBe("category");
  });
});

describe("rich text", () => {
  it("strips scripts and forces a safe link relationship", () => {
    const html = sanitizeRichText(
      '<p>Hello</p><script>alert(1)</script><a href="https://example.com" rel="opener">Link</a>',
    );
    expect(html).not.toContain("script");
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("https://example.com");
  });
});
