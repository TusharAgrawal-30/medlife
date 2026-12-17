// Select a working connection before starting any writes. Never replay writes on failure.
import { PrismaClient } from "@prisma/client";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
let selected;
for (const variable of ["DIRECT_URL", "DATABASE_URL"]) {
  const datasourceUrl = process.env[variable];
  if (!datasourceUrl) continue;
  const client = new PrismaClient({ datasourceUrl });
  try {
    await client.$queryRaw`SELECT 1 FROM "Listing" LIMIT 1`;
    selected = datasourceUrl;
    console.log("Connected using", variable);
    break;
  } catch (error) {
    console.warn(
      variable,
      "unavailable",
      error.errorCode || error.code || error.name,
    );
  } finally {
    await client.$disconnect();
  }
}
if (!selected) {
  console.error(
    "No database connection. Check Supabase project status and network access on ports 5432 and 6543. Nothing written.",
  );
  process.exit(1);
}
if (!process.argv.includes("--cached") || !existsSync(".india-products.gz")) {
  const download = spawnSync("python3", ["scripts/products.py"], {
    stdio: "inherit",
  });
  if (download.status !== 0) process.exit(1);
}
const result = spawnSync(
  process.execPath,
  ["--import", "tsx", "scripts/india.ts", "--apply"],
  {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: selected },
  },
);
process.exitCode = result.status ?? 1;
