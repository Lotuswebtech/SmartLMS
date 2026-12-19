export const uploadKinds = ["cover", "pdf", "logo", "favicon", "signature"] as const;

export type UploadKind = (typeof uploadKinds)[number];

const twoMegabytes = 2 * 1024 * 1024;
const twentyMegabytes = 20 * 1024 * 1024;
const faviconLimit = 256 * 1024;

export type UploadDecision =
  | { ok: true; extension: "jpg" | "png" | "ico" | "pdf"; contentType: string }
  | { ok: false; error: string };

export function validateUpload(kind: string, bytes: Uint8Array): UploadDecision {
  if (!uploadKinds.includes(kind as UploadKind)) {
    return { ok: false, error: "Choose a supported file type." };
  }

  if (kind === "pdf") {
    if (!isPdf(bytes)) {
      return { ok: false, error: "Use a PDF." };
    }
    if (bytes.byteLength > twentyMegabytes) {
      return { ok: false, error: "This file is too large. The limit is 20 MB." };
    }
    return { ok: true, extension: "pdf", contentType: "application/pdf" };
  }

  const image = imageType(bytes);
  if (kind === "favicon") {
    if (image !== "png" && image !== "ico") {
      return { ok: false, error: "Use a PNG or ICO icon." };
    }
    if (bytes.byteLength > faviconLimit) {
      return { ok: false, error: "This file is too large. The limit is 256 KB." };
    }
    return {
      ok: true,
      extension: image,
      contentType: image === "png" ? "image/png" : "image/x-icon",
    };
  }

  if (image !== "jpg" && image !== "png") {
    return { ok: false, error: "Use a JPG or PNG image." };
  }
  if (bytes.byteLength > twoMegabytes) {
    return { ok: false, error: "This file is too large. The limit is 2 MB." };
  }
  return {
    ok: true,
    extension: image,
    contentType: image === "jpg" ? "image/jpeg" : "image/png",
  };
}

function imageType(bytes: Uint8Array): "jpg" | "png" | "ico" | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }
  if (bytes.length >= 4 && bytes[0] === 0x00 && bytes[1] === 0x00 && bytes[2] === 0x01 && bytes[3] === 0x00) {
    return "ico";
  }
  return null;
}

function isPdf(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
}
