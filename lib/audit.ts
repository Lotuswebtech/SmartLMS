import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export async function logAudit(
  event: {
    actorId: string;
    action: string;
    objectType: string;
    objectId: string;
    metadata?: Prisma.InputJsonValue;
  },
  client: Prisma.TransactionClient | typeof db = db,
): Promise<void> {
  await client.auditEvent.create({ data: event });
}
