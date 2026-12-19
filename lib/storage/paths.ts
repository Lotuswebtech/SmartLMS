const publicPrefixes = ["covers", "logos", "favicons", "signatures"] as const;
const privatePrefixes = ["pdfs", "certificates"] as const;

const keyPattern =
  /^(covers|logos|favicons|signatures|pdfs|certificates)\/[A-Za-z0-9_-]+\.(png|jpg|jpeg|ico|pdf)$/;

export function isStoredFileKey(key: string): boolean {
  return keyPattern.test(key);
}

export function isPublicFileKey(key: string): boolean {
  return publicPrefixes.some((prefix) => key.startsWith(`${prefix}/`)) && isStoredFileKey(key);
}

export function isPrivateFileKey(key: string): boolean {
  return privatePrefixes.some((prefix) => key.startsWith(`${prefix}/`)) && isStoredFileKey(key);
}

export function publicFilePath(key: string): string {
  return `/api/files/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export function uploadFolder(kind: "cover" | "pdf" | "logo" | "favicon" | "signature"): string {
  if (kind === "cover") return "covers";
  if (kind === "pdf") return "pdfs";
  if (kind === "logo") return "logos";
  if (kind === "favicon") return "favicons";
  return "signatures";
}
