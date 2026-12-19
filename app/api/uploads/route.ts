import { nanoid } from "nanoid";
import { getCurrentUser } from "@/lib/auth/guards";
import { validateUpload, type UploadKind } from "@/lib/domain/uploads";
import { requestOriginAllowed } from "@/lib/http/same-origin";
import { putObject } from "@/lib/storage";
import { uploadFolder } from "@/lib/storage/paths";

export async function POST(request: Request) {
  if (!requestOriginAllowed(request)) {
    return Response.json({ error: "This upload was blocked." }, { status: 403 });
  }
  const user = await getCurrentUser();
  if (!user) {
    return Response.json({ error: "Sign in to upload a file." }, { status: 401 });
  }
  if (user.role === "STUDENT") {
    return Response.json({ error: "You do not have permission to upload files." }, { status: 403 });
  }

  const form = await request.formData();
  const kind = String(form.get("kind") ?? "");
  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "Choose a file to upload." }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const decision = validateUpload(kind, bytes);
  if (!decision.ok) {
    return Response.json({ error: decision.error }, { status: 400 });
  }

  const key = `${uploadFolder(kind as UploadKind)}/${nanoid()}.${decision.extension}`;
  await putObject(key, Buffer.from(bytes), decision.contentType);
  return Response.json({ key });
}
