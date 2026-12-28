import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { NextRequest } from "next/server";
test("isolated Prisma import, publication, REST search, comparisons and analytics", async () => {
  const pg = await PGlite.create();
  const server = new PGLiteSocketServer({
    db: pg,
    host: "127.0.0.1",
    port: 35439,
  });
  await pg.exec(
    readFileSync("prisma/migrations/001_init/migration.sql", "utf8"),
  );
  await server.start();
  process.env.DATABASE_URL =
    "postgresql://postgres:postgres@127.0.0.1:35439/postgres?connection_limit=1&sslmode=disable";
  const { db } = await import("../src/lib/db");
  try {
    const { reserveDailyCredit } =
      await import("../src/services/providerBudget");
    const now = new Date("2026-01-01T12:00:00Z");
    const reserved = await Promise.all(
      Array.from({ length: 7 }, () =>
        reserveDailyCredit("fixture:quota", 3, now),
      ),
    );
    assert.equal(reserved.filter(Boolean).length, 3);
    assert.equal(await reserveDailyCredit("fixture:quota", 3, now), false);
    assert.equal(
      await reserveDailyCredit(
        "fixture:quota",
        3,
        new Date("2026-01-02T00:00:00Z"),
      ),
      true,
    );
    const { write } = await import("../src/services/catalog");
    const { stats, personal } = await import("../src/services/stats");
    const { GET } = await import("../src/app/api/[...path]/route");
    async function get(path: string) {
      const res = await GET(new NextRequest("http://localhost/api/" + path));
      assert.equal(res.status, 200);
      return (await res.json()).data;
    }
    const a = {
      kind: "medicines",
      id: "a",
      source: "https://example.org",
      name: "A",
      generic: "fixture",
      category: "category",
      manufacturer: "maker",
      details: { ingredients: ["fixture"], form: "test", strength: "test" },
    };
    const b = {
      ...a,
      id: "b",
      name: "B",
      details: { ...a.details, alternatives: ["a"] },
    };
    const s = {
      id: "s",
      name: "test",
      kind: "schemes",
      category: "test",
      source: "https://nha.gov.in",
      details: {
        eligibility: ["test"],
        translations: { hi: { name: "test", summary: "test" } },
      },
    };
    const p = {
      id: "p",
      name: "test",
      kind: "pharmacies",
      category: "test",
      source: "https://example.org",
      details: {
        authorizedInventory: true,
        inventory: [
          {
            productId: "a",
            available: true,
            verifiedAt: new Date().toISOString(),
          },
        ],
      },
    };
    assert.deepEqual(await write([a, b, s, p], "test", "import"), {
      changed: 4,
      skipped: 0,
    });
    assert.deepEqual(await get("medicines"), []);
    assert.deepEqual(await write([a], "test", "import"), {
      changed: 0,
      skipped: 1,
    });
    await write([a, b, s, p], "test", "publish");
    assert.equal((await get("medicines/search?q=FiXTure")).length, 2);
    assert.equal((await get("medicines/a/alternatives"))[0].id, "b");
    assert.equal((await get("medicines/b/alternatives"))[0].id, "a");
    assert.equal((await get("schemes")).length, 1);
    assert.equal((await get("pharmacies")).length, 1);
    assert.equal((await stats()).counts.medicines, 2);
    await db.userProfile.create({
      data: { id: "one", savedmedicine: { create: { itemId: "a" } } },
    });
    assert.equal((await personal("two")).medicines, 0);
    assert.equal((await personal("one")).medicines, 1);
    await write([a], "test", "draft");
    assert.equal((await personal("one")).medicines, 0);
    assert.deepEqual(await get("medicines/b/alternatives"), []);
  } finally {
    await db.$disconnect();
    await server.stop();
    await pg.close();
  }
});
