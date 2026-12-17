// Disposable public reference database only. No user or session data.
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
const db = await PGlite.create();
await db.exec(readFileSync("prisma/migrations/001_init/migration.sql", "utf8"));
const server = new PGLiteSocketServer({
  db,
  host: "127.0.0.1",
  port: 35449,
  maxConnections: 12,
});
await server.start();
const importer = spawn(
  process.execPath,
  ["--import", "tsx", "scripts/india.ts", "--apply"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      DATABASE_URL:
        "postgresql://postgres@127.0.0.1:35449/postgres?connection_limit=1&sslmode=disable",
    },
  },
);
importer.on("exit", async (code) => {
  if (code) process.exit(1);
  await db.exec(
    `DEALLOCATE ALL; CREATE ROLE reader LOGIN; GRANT USAGE ON SCHEMA public TO reader; CREATE POLICY reference_listing ON "Listing" FOR SELECT TO reader USING (status='PUBLISHED'); CREATE POLICY reference_sources ON "DataSource" FOR SELECT TO reader USING(true); GRANT SELECT ON "Listing","DataSource" TO reader;`,
  );
  console.log("Public reference catalogue ready");
});
