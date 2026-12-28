import { db } from "../lib/db";

// Shared, atomic aggregate counter. Stores neither caller identity nor search data.
export async function reserveDailyCredit(
  id: string,
  limit: number,
  now = new Date(),
) {
  if (!Number.isSafeInteger(limit) || limit <= 0) return false;
  const expires = new Date(now);
  expires.setUTCHours(24, 0, 0, 0);
  const rows = await db.$queryRaw<{ id: string }[]>`
    INSERT INTO "ApiCache" ("id", "createdAt", "updatedAt", "payload", "expires")
    VALUES (${id}, ${now}, ${now}, '1'::jsonb, ${expires})
    ON CONFLICT ("id") DO UPDATE SET
      "updatedAt" = ${now},
      "payload" = CASE WHEN "ApiCache"."expires" <= ${now} THEN '1'::jsonb
        ELSE to_jsonb(("ApiCache"."payload" #>> '{}')::integer + 1) END,
      "expires" = CASE WHEN "ApiCache"."expires" <= ${now} THEN ${expires} ELSE "ApiCache"."expires" END
    WHERE "ApiCache"."expires" <= ${now} OR ("ApiCache"."payload" #>> '{}')::integer < ${limit}
    RETURNING "id"`;
  return rows.length === 1;
}
let localDay = "",
  localCount = 0;
export async function allowSerperRequest(now = new Date()) {
  const limit = Number(process.env.SERPER_DAILY_LIMIT ?? "250");
  if (!Number.isSafeInteger(limit) || limit <= 0) return false;
  if (process.env.DATABASE_URL) {
    try {
      return await reserveDailyCredit("serper-budget:v1", limit, now);
    } catch {
      return false;
    } // Keep local directory available; don't call paid services without a shared bound.
  }
  if (process.env.VERCEL || process.env.NODE_ENV === "production") return false;
  const day = now.toISOString().slice(0, 10);
  if (day !== localDay) {
    localDay = day;
    localCount = 0;
  }
  if (localCount >= limit) return false;
  localCount++;
  return true;
}
