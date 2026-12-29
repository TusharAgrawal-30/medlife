import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { NextRequest } from "next/server";
import { GET, POST } from "../src/app/api/[...path]/route";
import { batch } from "../src/services/catalog";
import { authorize } from "../src/services/auth";
import { label, rx } from "../src/services/external";
for (const key of [
  "DATABASE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "SERPER_API_KEY",
  "CRON_SECRET",
])
  delete process.env[key];
const row = {
  id: "test",
  kind: "schemes",
  name: "Fixture",
  source: "https://example.org",
  category: "Test",
};
test("validate and deduplicate controlled imports", () => {
  assert.equal(batch([row, row]).length, 1);
  assert.equal(
    batch(
      "id,kind,name,source,category\ntest,schemes,Fixture,https://example.org,Test",
    )[0].id,
    "test",
  );
  for (const fields of [
    { source: "javascript:alert(1)" },
    { kind: "unknown" },
    { status: "PUBLISHED" },
    { details: { price: { paise: -1 } } },
  ])
    assert.throws(() => batch([{ ...row, ...fields }]));
});
test("role and suspension checks", () => {
  assert.throws(() => authorize({ active: true, role: "USER" }, true));
  assert.throws(() => authorize({ active: false, role: "ADMIN" }, false));
  authorize({ active: true, role: "ADMIN" }, true);
});
test("API validation, private access, missing credentials and CSRF", async () => {
  for (const [path, expected] of Object.entries({
    "medicines?page=-1": 400,
    "schemes?sort=invalid": 400,
    "admin/users": 503,
    "saved/medicines": 503,
    "availability?q=test": 503,
    "pharmacies/nearby": 400,
    cron: 403,
  })) {
    const result = await GET(
      new NextRequest("https://example.org/api/" + path),
    );
    assert.equal(result.status, expected, path);
    assert.equal(result.headers.get("cache-control"), "private, no-store");
  }
  assert.equal(
    (
      await POST(
        new NextRequest("https://example.org/api/auth/login", {
          method: "POST",
        }),
      )
    ).status,
    403,
  );
});
test("RxNorm concepts, provider failures and ambiguous labels", async (t) => {
  const mock = t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      drugGroup: {
        conceptGroup: [
          { tty: "SCD", conceptProperties: [{ name: "Fixture", rxcui: "1" }] },
        ],
      },
    }),
  );
  mock.mock.mockImplementationOnce(async () => {
    throw new Error("network unavailable");
  });
  assert.equal((await rx("Fixture"))[0].rxcui, "1");
  assert.equal(mock.mock.callCount(), 2);
  mock.mock.mockImplementation(async () =>
    Response.json({ results: [{ openfda: { rxcui: ["1", "2"] } }] }),
  );
  assert.equal(await label("1"), null);
  mock.mock.mockImplementation(async () => Response.json({}, { status: 403 }));
  await assert.rejects(rx("Fixture"));
});
test("Postgres migration, empty catalogue, draft isolation and save ownership", async () => {
  const pg = new PGlite();
  try {
    await pg.exec(
      readFileSync("prisma/migrations/001_init/migration.sql", "utf8"),
    );
    const search = `SELECT id FROM "Listing" WHERE status='PUBLISHED' AND "verifiedAt" IS NOT NULL AND generic ILIKE '%fixture%'`;
    assert.deepEqual((await pg.query(search)).rows, []);
    await pg.exec(`INSERT INTO "DataSource"(id,url,"updatedAt") VALUES ('s','https://example.org',now());
 INSERT INTO "Listing"(id,kind,name,category,region,authority,manufacturer,generic,details,"sourceId","updatedAt") VALUES ('m','medicines','Test','test','','','','Fixture','{}','s',now());`);
    assert.deepEqual((await pg.query(search)).rows, []);
    await pg.exec(`UPDATE "Listing" SET status='PUBLISHED',"verifiedAt"=now();
 INSERT INTO "UserProfile"(id,"updatedAt") VALUES ('a',now()),('b',now());
 INSERT INTO "SavedMedicine"(id,"userId","itemId","updatedAt") VALUES ('1','a','m',now());
 DELETE FROM "SavedMedicine" WHERE "userId"='b' AND "itemId"='m';`);
    assert.equal((await pg.query(search)).rows.length, 1);
    assert.equal(
      (await pg.query('SELECT * FROM "SavedMedicine"')).rows.length,
      1,
    );
    await assert.rejects(
      pg.exec(
        `INSERT INTO "SavedMedicine"(id,"userId","itemId","updatedAt") VALUES ('2','a','m',now())`,
      ),
    );
  } finally {
    await pg.close();
  }
});
test("listing and pharmacy boundaries, data.gov response and provider errors", async (t) => {
  const { listings, government } = await import("../src/services/external");
  process.env.SERPER_API_KEY = "test";
  process.env.DATA_GOV_API_KEY = "test";
  process.env.DATA_GOV_RESOURCE = "12345678-1234-4123-8123-123456789012";
  const mocked = t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      organic: [
        { title: "Result", link: "https://www.1mg.com/", snippet: "in stock" },
        { title: "Unsupported", link: "https://other.example.org/" },
      ],
    }),
  );
  assert.deepEqual(await listings("test"), [
    { title: "Result", link: "https://www.1mg.com/" },
  ]);
  mocked.mock.mockImplementation(async () => Response.json({ records: [row] }));
  assert.deepEqual(await government(), [row]);
  mocked.mock.mockImplementation(async () =>
    Response.json({ organic: [{ title: "Bad", link: "javascript:alert(1)" }] }),
  );
  await assert.rejects(listings("test"));
});
import { nearName } from "../src/services/match";
test("Indian medicine spelling suggestions never correct doses", () => {
  assert.ok(nearName("citrizine", "Cetirizine"));
  assert.ok(nearName("Cetrizine", "Cetirizine"));
  assert.equal(nearName("Dolo 650", "Dolo 500"), false);
  assert.equal(nearName("Cetirizine", "Levocetirizine"), false);
});

import { pharmacyLinks, schemeSearch } from "../src/services/external";
import { tabletKey } from "../src/services/products";
import { programmes, additionalMedicines } from "../scripts/coverage";
test("pharmacy links exclude unsafe, unrelated and duplicate hits", () => {
  const link = "https://www.1mg.com/drugs/example";
  assert.deepEqual(
    pharmacyLinks(
      [
        link,
        link + "?track=1",
        "http://1mg.com/a",
        "https://1mg.com.invalid/a",
        "x",
      ].map((link) => ({ title: "Example", link })),
    ),
    [{ link, title: "Example" }],
  );
});
test("programme search isolates government pages", async (t) => {
  process.env.SERPER_API_KEY = "fixture";
  try {
    t.mock.method(globalThis, "fetch", async () =>
      Response.json({
        organic: [
          {
            title: "Valid",
            snippet: "Health coverage",
            link: "https://www.myscheme.gov.in/schemes/test",
          },
          {
            title: "Health duplicate",
            link: "https://myscheme.gov.in/schemes/test/?utm=1",
          },
          {
            title: "day-nrlm",
            link: "https://myscheme.gov.in/schemes/day-nrlm",
          },
          { title: "Other", link: "https://example.com/schemes/test" },
          {
            title: "Mukhyamantri Rajshri Yojana",
            snippet: "Janani Suraksha Yojana",
            link: "https://www.myscheme.gov.in/schemes/mry",
          },
          {
            title: "Janani Suraksha Yojana (JSY)",
            link: "https://www.myscheme.gov.in/schemes/jsy1",
          },
          {
            title: "State Janani Suraksha Yojana extension",
            link: "https://www.myscheme.gov.in/schemes/extension",
          },
        ],
      }),
    );
    assert.deepEqual(
      (await schemeSearch("health")).map((r) => r.title),
      ["Valid"],
    );
    assert.deepEqual(
      (await schemeSearch("janani suraksha yojana")).map((r) => r.title),
      ["Janani Suraksha Yojana (JSY)"],
    );
    assert.equal((await schemeSearch("janani suraksha")).length, 2);
    assert.deepEqual(await schemeSearch("wow"), []);
    assert.deepEqual(await schemeSearch("health nonsense"), []);
  } finally {
    delete process.env.SERPER_API_KEY;
  }
});
test("programme fallback still checks every original word", async (t) => {
  process.env.SERPER_API_KEY = "fixture";
  try {
    const queries: string[] = [];
    t.mock.method(
      globalThis,
      "fetch",
      async (_url: string, init: RequestInit) => {
        queries.push(JSON.parse(String(init.body)).q);
        return Response.json({
          organic:
            queries.length === 1
              ? []
              : [
                  {
                    title: "Janani Suraksha Yojana (JSY)",
                    link: "https://www.myscheme.gov.in/schemes/jsy1",
                  },
                  {
                    title: "Janani Suraksha",
                    link: "https://www.myscheme.gov.in/schemes/other",
                  },
                ],
        });
      },
    );
    assert.deepEqual(
      (await schemeSearch("Janani Suraksha Yojana")).map((r) => r.title),
      ["Janani Suraksha Yojana (JSY)"],
    );
    assert.equal(queries.length, 2);
    assert.match(queries[1], /Janani Suraksha$/);
  } finally {
    delete process.env.SERPER_API_KEY;
  }
});
test("new records validate and modified or ambiguous formulations are excluded", () => {
  const rows = [...programmes, ...additionalMedicines];
  assert.equal(batch(rows).length, rows.length);
  assert.equal(tabletKey(["Example SR Tablet", "Drug (10mg)", ""]), undefined);
  assert.equal(tabletKey(["Example 20 Tablet", "Drug (10mg)", ""]), undefined);
  assert.equal(
    tabletKey(["Example Tablet", "Drug (10mg) + B (2mg)", ""]),
    undefined,
  );
});

import { stores, storeMatches } from "../src/services/shop";
test("pharmacy lookup retains the selected product and rejects other strengths or hosts", () => {
  for (const domain of Object.keys(stores)) {
    const link = "https://" + domain + "/otc/crocin-650";
    const name = "Crocin 650 Tablet";
    const title = "Buy Crocin 650mg Tablet online";
    assert.equal(storeMatches(domain, name, [{ link, title }])[0]?.link, link);
    assert.deepEqual(
      storeMatches(domain, name, [
        { link, title: "Crocin 500mg Tablet" },
        { link: "https://example.org/otc/test", title },
        { link, title: "Crocin 650mg Tablet SR" },
      ]),
      [],
    );
    assert.equal(
      storeMatches(domain, "dolo", [
        { link, title: "Buy Dolo-650 Tablet" },
        { link: link + "-2", title: "Dolo 500mg Tablet" },
      ]).length,
      2,
    );
    assert.equal(
      storeMatches(domain, "Dolo 650", [
        { link, title: "DOLO 650MG TABLET 15'S" },
      ]).length,
      1,
    );
  }
});

test("shop endpoint requires an allowlisted store and a product", async () => {
  for (const query of ["shop=example.org&q=Crocin", "shop=1mg.com"]) {
    const result = await GET(
      new NextRequest("http://localhost/api/shop?" + query),
    );
    assert.equal(result.status, 400);
  }
});

test("keyless pharmacy search handles PIN, city aliases, GPS, and unknown areas", async () => {
  const { places } = await import("../src/services/nearby");
  const gps = await places("", { latitude: 12.97, longitude: 77.59 });
  assert.ok(gps.length > 20);
  for (const shops of [
    gps,
    await places("560001"),
    await places("Bengaluru"),
    await places("Mumbai"),
  ]) {
    assert.ok(shops.length > 0);
    assert.ok(
      shops.every((s) => Number.isFinite(s.lat) && Number.isFinite(s.lon)),
    );
    assert.ok(shops.some((s) => s.source === "OpenStreetMap"));
    assert.ok(
      shops.every(
        (s, i) =>
          Number(s.distanceKm) <= 5 &&
          (!i || Number(s.distanceKm) >= Number(shops[i - 1].distanceKm)),
      ),
    );
  }
  assert.deepEqual(await places(" Bangalore "), await places("bengaluru"));
  assert.deepEqual(await places("constructor"), []);
  assert.deepEqual(await places("", { latitude: 0, longitude: 0 }), []);
});

test("driving route converts GeoJSON axes and rejects missing routes", async () => {
  const { parseRoute, formatTime, formatDistance } =
    await import("../src/components/drivingRoute");
  assert.equal(formatTime(61), "2 min");
  assert.equal(formatDistance(1580), "1.6 km");
  assert.throws(() => parseRoute({ code: "NoRoute" }));
  const trip = parseRoute({
    code: "Ok",
    routes: [
      {
        distance: 860,
        duration: 105,
        geometry: {
          type: "LineString",
          coordinates: [
            [77.59, 12.97],
            [77.6, 12.98],
          ],
        },
        legs: [
          {
            steps: [
              {
                name: "Main Road",
                distance: 860,
                maneuver: { type: "depart" },
              },
            ],
          },
        ],
      },
    ],
  });
  assert.deepEqual(trip.path[0], [12.97, 77.59]);
  assert.equal(trip.distance, "860 m");
  assert.equal(trip.time, "2 min");
});

test("sparse areas merge local pharmacies, exclude distant shops and keep Kendras separate", async (t) => {
  const { places } = await import("../src/services/nearby");
  process.env.SERPER_API_KEY = "test";
  try {
    const queries = new Set<string>();
    const calls = t.mock.method(
      globalThis,
      "fetch",
      async (_url: unknown, init?: RequestInit) => {
        const { q, ll } = JSON.parse(String(init?.body));
        queries.add(q);
        if (!ll.startsWith("@12.923,77.499,")) throw Error("unexpected area");
        if (q === "chemist") return Response.json({}, { status: 503 });
        return Response.json({
          places: [
            { title: "Example Pharmacy", latitude: 12.924, longitude: 77.499 },
            { title: "Example Pharmacy", latitude: 12.924, longitude: 77.499 },
            {
              title: "Local Medical & General Store",
              category: "Store",
              latitude: 12.9231,
              longitude: 77.499,
            },
            { title: "Far Pharmacy", latitude: 13, longitude: 78 },
            {
              title: "Cafe",
              category: "Restaurant",
              latitude: 12.924,
              longitude: 77.499,
            },
          ],
        });
      },
    );
    const lookup = () => places("", { latitude: 12.923, longitude: 77.499 });
    const [rows] = await Promise.all([lookup(), lookup()]);
    assert.equal(calls.mock.callCount(), 8);
    assert.equal(queries.size, 8);
    assert.ok([...queries].some((q) => q.includes("Pattanagere Main Road")));
    assert.equal(rows[0].displayName.text, "Local Medical & General Store");
    assert.ok(rows[0].distanceMeters <= 15);
    assert.equal(
      rows.filter((s) => s.source === "Serper" && !s.isKendra).length,
      2,
    );
    assert.ok(rows.some((s) => s.source === "OpenStreetMap" && !s.isKendra));
    assert.ok(
      rows
        .filter((s) => s.source === "Jan Aushadhi directory")
        .every((s) => s.isKendra),
    );
  } finally {
    delete process.env.SERPER_API_KEY;
  }
});

import { scanOptions } from "../src/services/scan";
test("scanner discards noise and low-confidence labels", () => {
  const vocabulary = new Set(["dolo650", "dolo500"]);
  const lines = [
    "BEVOIL Ee 2 mre &",
    "ABD ESCA 7 om i TAS |",
    "Ty re MN a een ve p",
    "EE PCs fer spi sage Bam SO anton be 2",
    "Dolo 650",
    "DOLO-650",
  ].map((text) => ({ text, confidence: 95 }));
  assert.deepEqual(
    scanOptions([...lines, { text: "Dolo 500", confidence: 30 }], vocabulary),
    ["Dolo 650"],
  );
});

import { packMatches } from "../src/services/scan";
test("pack recognition separates brand strength from unrelated pack numbers", () => {
  const labels = new Set([
    "dolo650",
    "dolo500",
    "allegra120mg",
    "brand05",
    "brand0.5",
  ]);
  const read = (text: string, confirm = false) =>
    packMatches(
      text.split("|").map((line) => ({
        words: line.split(" ").map((text) => ({ text, confidence: 90 })),
      })),
      labels,
      confirm,
    );
  assert.deepEqual(read("IP Dolo-650® |Dolo-650"), ["Dolo-650"]);
  assert.deepEqual(read("Brand 0.5mg"), ["Brand 0.5"]);
  assert.deepEqual(read("Dolo 650|Dolo 500"), ["Dolo 650", "Dolo 500"]);
  assert.deepEqual(read("Allegra|120 mc"), []);
  assert.deepEqual(read("Allegra|120 mc", true), []);
  assert.deepEqual(read("Allegra|120 mg", true), ["Allegra 120"]);
  assert.deepEqual(read("Dolo 650 mg tablets"), ["Dolo 650"]);
  for (const text of [
    "Dolo650 g.",
    "Dolo 650 g.",
    "Dolo650 tablets",
    "Dolo 650 tablets",
    "Dolo650 μg.",
    "Dolo 650 SR",
    "Dolo 650mcg",
    "Dolo 650|500 mg",
    "Dolo 650/10",
    "Dolo 650|Injection",
    "Allegra|120 TABLETS",
    "Dolo 650 mg/5ml",
    "Dolo 650 mcg",
    "Dolo",
  ])
    assert.deepEqual(read(text, true), []);
});

import { groupFormulations } from "../src/services/products";
test("formulations merge brands but preserve strengths, release types and forms", () => {
  const items = groupFormulations([
    ["First 500mg Tablet", "Ingredient (500mg)", "Company A"],
    ["Second Tablet", "Ingredient (500 mg)", "Company B"],
    ["Third 250mg Tablet", "Ingredient (250mg)", "Company A"],
    ["Fourth 500mg Capsule", "Ingredient (500mg)", "Company A"],
    ["Fifth SR 500mg Tablet", "Ingredient (500mg)", "Company A"],
    ["Sixth 500mg Tablet", "Ingredient (500mg) + Other (10mg)", "Company A"],
  ]);
  assert.equal(items.length, 5);
  assert.deepEqual(
    items
      .filter((i) => i.composition === "Ingredient (500mg)")
      .map((i) => i.form),
    ["Capsule", "Tablet", "Tablet SR"],
  );
  assert.doesNotMatch(JSON.stringify(items), /Company|First|Second/);
});

import { matchesMedicine } from "../src/services/products";
test("search respects medicine name and strength boundaries", () => {
  assert.ok(matchesMedicine("WOW 50mg Tablet", "wow"));
  assert.ok(!matchesMedicine("Wowcold Oral Drops", "wow"));
  assert.ok(matchesMedicine("Dolo 650 Tablet", "dolo650"));
  assert.ok(!matchesMedicine("Dolo 650 Tablet", "dolo65"));
  assert.ok(!matchesMedicine("Example (2.5mg)", "example2"));
  assert.ok(matchesMedicine("Cetirizine (10mg)", "cetirizine"));
});

import { topicalMatches } from "../src/services/scan";

test("topical labels require an exact catalogue form, strength and basis", () => {
  const labels = new Set([
    "topical:luliconazole 1% w/w cream",
    "topical:example 0.5% w/v gel",
  ]);
  const scan = (...lines: string[]) =>
    topicalMatches(
      lines.map((line) => ({
        words: line.split(" ").map((text) => ({ text, confidence: 90 })),
      })),
      labels,
    );
  const cream = "Luliconazole Cream IP 1 % w/w";
  assert.deepEqual(scan(cream, "30 gm", cream), ["Luliconazole 1% w/w Cream"]);
  assert.deepEqual(scan("EXAMPLE Gel 0.5% w/v"), ["Example 0.5% w/v Gel"]);
  for (const bad of ["1% w/v", "10% w/w", "30 gm", "1%", "1% w/w + other"]) {
    assert.deepEqual(scan("Luliconazole Cream IP " + bad), []);
  }
  assert.deepEqual(scan(cream, "Example Gel 0.5% w/v"), []);
  assert.deepEqual(scan("Luliconazole Lotion IP 1% w/w"), []);
});

import { printedSearches } from "../src/services/scan";
import { storeSearchUrl } from "../src/services/shop";

test("OCR suggests catalogue phrases without inventing a strength from pack size", () => {
  const vocabulary = new Set(["example", "tears", "invented"]);
  const labels = new Set([
    "examplelssyrup",
    "exampletearseyedrop",
    "example20mg",
  ]);
  const scan = (text: string, confidence = 95) =>
    printedSearches(
      [{ words: text.split(" ").map((text) => ({ text, confidence })) }],
      vocabulary,
      labels,
    );
  assert.deepEqual(scan("Example LS Syrup"), ["Example LS Syrup"]);
  assert.deepEqual(scan("Example Tears Eye Drop"), ["Example Tears Eye Drop"]);
  assert.deepEqual(scan("Example 20mg Capsule"), ["Example 20mg Capsule"]);
  assert.deepEqual(scan("Example 20 ml"), []);
  assert.deepEqual(scan("Example 20 tablets"), []);
  assert.deepEqual(scan("Example LS Syrup", 20), []);
  assert.deepEqual(scan("Invented unrelated heading"), []);
  assert.deepEqual(scan("Unknown Name"), []);
});

test("pharmacy links keep the brand, strength, and dosage form together", () => {
  const link = "https://www.1mg.com/drugs/example";
  const match = (title: string, name = "Example 1% Cream") =>
    storeMatches("1mg.com", name, [{ title, link }]).length;
  assert.equal(match("Example 1% Cream 30gm"), 1);
  assert.equal(match("Example 1% Cream 2% Combination"), 0);
  assert.equal(match("Example 1% Gel"), 0);
  assert.equal(match("Example 1 Cream"), 0);
  assert.equal(match("Example 10% Cream"), 0);
  assert.equal(match("Example 500 Capsule 15's", "Example 500 Capsule"), 1);
  assert.equal(match("Example 250 Capsule", "Example 500 Capsule"), 0);
  assert.equal(match("Example LS Syrup 100 ml", "Example LS Syrup"), 1);
  assert.equal(
    storeSearchUrl("1mg.com", "Example LS Syrup"),
    "https://www.1mg.com/search/all?name=Example%20LS%20Syrup",
  );
});

import { comparisonForm } from "../src/services/products";
test("directory comparisons require explicit strengths and unambiguous pack forms", () => {
  assert.equal(
    comparisonForm(["Example Cream", "Ingredient (1% w/w)", "Maker"]),
    "cream",
  );
  assert.equal(
    comparisonForm(["Example Shampoo", "Ingredient (2% w/v)", "Maker"]),
    "shampoo",
  );
  assert.equal(
    comparisonForm(["Example 2% Cream", "Ingredient (1% w/w)", "Maker"]),
    undefined,
  );
  assert.equal(
    comparisonForm(["Example Cream", "Ingredient (1%)", "Maker"]),
    undefined,
  );
  assert.equal(
    comparisonForm(["Example SR Capsule", "Ingredient (10mg)", "Maker"]),
    undefined,
  );
  assert.equal(
    comparisonForm(["Example Drops", "Ingredient (10mg/ml)", "Maker"]),
    undefined,
  );
});

test("OCR joins neighbouring brand fragments only with catalogue evidence", () => {
  const words = [
    { text: "Velo", confidence: 85 },
    { text: "rana", confidence: 82 },
  ];
  assert.deepEqual(
    printedSearches([{ words }], new Set(["velorana"]), new Set()),
    ["velorana"],
  );
  assert.deepEqual(printedSearches([{ words }], new Set(), new Set()), []);
});

test("Apollo fallback avoids blocked deep links without changing product matches", () => {
  assert.equal(
    storeSearchUrl("apollopharmacy.in", "Example 10 mg Tablet"),
    "https://www.apollopharmacy.in/",
  );
});

test("split labels support a search without inventing a dose or suggesting packaging text", () => {
  const line = (text: string, y0: number) => ({
    words: [{ text, confidence: 92, bbox: { y0, y1: y0 + 20 } }],
  });
  const words = new Set(["example", "sterile", "fragment"]);
  const labels = new Set(["examplepluseyedrop"]);
  const noise = Array.from({ length: 10 }, (_, i) =>
    line("fragment", 100 + i * 30),
  );
  assert.deepEqual(
    printedSearches(
      [line("Example", 0), line("Plus", 25), line("Sterile", 56), ...noise],
      words,
      labels,
    ),
    ["Example Plus"],
  );
  assert.deepEqual(printedSearches(noise, words, labels), []);
});
test("do not append half of a dosage form to a search name", () => {
  const line = (text: string, y0: number) => ({
    words: text
      .split(" ")
      .map((text) => ({ text, confidence: 93, bbox: { y0, y1: y0 + 18 } })),
  });
  const labels = new Set(["exampleeyedrop"]);
  const words = new Set(["example"]);
  assert.deepEqual(
    printedSearches([line("Example", 0), line("Eye Drops", 20)], words, labels),
    ["Example"],
  );
  const passes = ["original", "detail"].map((pass) => ({
    ...line("Example XY", 0),
    pass,
  }));
  assert.deepEqual(
    printedSearches([...passes, line("Eye Drops", 20)], words, labels),
    ["Example XY"],
  );
});

test("non-solid comparisons require concentration for every ingredient", () => {
  assert.equal(
    comparisonForm(["Example Syrup", "Ingredient (5mg)", "Maker"]),
    undefined,
  );
  assert.equal(
    comparisonForm(["Example Syrup", "Ingredient (5mg/5ml)", "Maker"]),
    "syrup",
  );
  assert.equal(
    comparisonForm([
      "Example Eye Drops",
      "Ingredient (1% w/v) + Other (5mg)",
      "Maker",
    ]),
    undefined,
  );
  assert.equal(
    comparisonForm(["Example Capsule", "Ingredient (5mg)", "Maker"]),
    "capsule",
  );
});
