import { PrismaClient } from "@prisma/client";
const scope = globalThis as typeof globalThis & { medlife?: PrismaClient };
export const db = (scope.medlife ??= new PrismaClient());
export const published = {
  status: "PUBLISHED" as const,
  verifiedAt: { not: null },
};
