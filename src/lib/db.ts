import { PrismaClient } from "@prisma/client";
const scope = globalThis as typeof globalThis & { medlife?: PrismaClient };
export const db = (scope.medlife ??= new PrismaClient());
export const published = {
  status: "PUBLISHED" as const,
  verifiedAt: { not: null },
};

const referenceScope = globalThis as typeof globalThis & {
  reference?: PrismaClient;
};
export const catalogue =
  process.env.MEDLIFE_REFERENCE === "local"
    ? (referenceScope.reference ??= new PrismaClient({
        datasourceUrl:
          "postgresql://reader@127.0.0.1:35449/postgres?pgbouncer=true&connection_limit=1&sslmode=disable",
      }))
    : db;
