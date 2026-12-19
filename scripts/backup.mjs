import { spawn } from "node:child_process";
import { createGzip } from "node:zlib";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

const keepDays = 30;

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required for the backup.`);
  }
  return value;
}

function s3() {
  return new S3Client({
    region: process.env.S3_REGION || "auto",
    endpoint: process.env.S3_ENDPOINT || undefined,
    forcePathStyle: true,
    credentials: {
      accessKeyId: required("S3_ACCESS_KEY_ID"),
      secretAccessKey: required("S3_SECRET_ACCESS_KEY"),
    },
  });
}

function utcDay(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function dumpDatabase(file) {
  return new Promise((resolve, reject) => {
    const dump = spawn("pg_dump", ["--no-owner", "--format=plain", required("DATABASE_URL")], {
      stdio: ["ignore", "pipe", "inherit"],
    });
    const gzip = createGzip();
    const output = createWriteStream(file);
    dump.on("error", reject);
    pipeline(dump.stdout, gzip, output).then(resolve, reject);
    dump.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`pg_dump exited with ${code}`));
      }
    });
  });
}

async function listKeys(client, bucket, prefix) {
  const keys = [];
  let token;
  do {
    const page = await client.send(
      new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix, ContinuationToken: token }),
    );
    for (const item of page.Contents ?? []) {
      if (item.Key) keys.push(item.Key);
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token);
  return keys;
}

async function main() {
  const bucket = required("S3_BUCKET");
  const client = s3();
  const day = utcDay();
  const dir = await mkdtemp(path.join(tmpdir(), "smartlms-backup-"));
  const dumpFile = path.join(dir, `${day}.sql.gz`);

  try {
    await dumpDatabase(dumpFile);
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: `backups/${day}.sql.gz`,
        Body: createReadStream(dumpFile),
        ContentType: "application/gzip",
      }),
    );

    const keys = await listKeys(client, bucket, "");
    for (const key of keys) {
      if (key.startsWith("backups/")) continue;
      await client.send(
        new CopyObjectCommand({
          Bucket: bucket,
          CopySource: `${bucket}/${key}`,
          Key: `backups/files/${day}/${key}`,
        }),
      );
    }

    const cutoff = new Date();
    cutoff.setUTCDate(cutoff.getUTCDate() - keepDays);
    const cutoffDay = utcDay(cutoff);
    for (const key of keys) {
      const dumpMatch = /^backups\/(\d{4}-\d{2}-\d{2})\.sql\.gz$/.exec(key);
      const fileMatch = /^backups\/files\/(\d{4}-\d{2}-\d{2})\//.exec(key);
      const stamp = dumpMatch?.[1] ?? fileMatch?.[1];
      if (stamp && stamp < cutoffDay) {
        await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
      }
    }

    console.log(`Backup ${day} uploaded.`);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
