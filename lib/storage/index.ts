import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl as presign } from "@aws-sdk/s3-request-presigner";
import { env } from "@/lib/env";
import { isStoredFileKey } from "@/lib/storage/paths";

export type StoredObject = {
  body: Buffer;
  contentType: string;
};

const localRoot = path.join(process.cwd(), ".uploads");

function storageIsRemote(): boolean {
  return Boolean(env.S3_BUCKET && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY);
}

function assertKey(key: string): void {
  if (!isStoredFileKey(key)) {
    throw new Error("Invalid file key.");
  }
}

function localPath(key: string): string {
  const resolved = path.resolve(localRoot, key);
  const root = path.resolve(localRoot);
  if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) {
    throw new Error("Invalid file key.");
  }
  return resolved;
}

function contentTypeFor(key: string): string {
  if (key.endsWith(".png")) return "image/png";
  if (key.endsWith(".jpg") || key.endsWith(".jpeg")) return "image/jpeg";
  if (key.endsWith(".ico")) return "image/x-icon";
  if (key.endsWith(".pdf")) return "application/pdf";
  return "application/octet-stream";
}

function s3(): S3Client {
  return new S3Client({
    region: env.S3_REGION || "auto",
    endpoint: env.S3_ENDPOINT || undefined,
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
  });
}

export async function putObject(key: string, body: Buffer, contentType: string): Promise<void> {
  assertKey(key);
  if (storageIsRemote()) {
    await s3().send(
      new PutObjectCommand({
        Bucket: env.S3_BUCKET,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
    return;
  }

  const filePath = localPath(key);
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, body);
}

export async function getObject(key: string): Promise<StoredObject | null> {
  assertKey(key);
  if (storageIsRemote()) {
    try {
      const result = await s3().send(new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
      if (!result.Body) {
        return null;
      }
      return {
        body: Buffer.from(await result.Body.transformToByteArray()),
        contentType: result.ContentType || contentTypeFor(key),
      };
    } catch {
      return null;
    }
  }

  try {
    return { body: await readFile(localPath(key)), contentType: contentTypeFor(key) };
  } catch {
    return null;
  }
}

export async function deleteObject(key: string): Promise<void> {
  assertKey(key);
  if (storageIsRemote()) {
    await s3().send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: key }));
    return;
  }
  await rm(localPath(key), { force: true });
}

export async function getSignedUrl(key: string, expiresInSeconds = 900): Promise<string> {
  assertKey(key);
  if (storageIsRemote()) {
    return presign(s3(), new GetObjectCommand({ Bucket: env.S3_BUCKET, Key: key }), {
      expiresIn: expiresInSeconds,
    });
  }
  return `${env.APP_URL}/api/files/${key.split("/").map(encodeURIComponent).join("/")}`;
}
