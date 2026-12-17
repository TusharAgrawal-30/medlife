import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { db } from "../lib/db";

const prefix = "india-products-v1:";
const file = ".india-products.gz";
type Product = [string, string, string];
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

export async function syncProducts() {
  const bytes = await readFile(file);
  const chunks = [];
  for (let i = 0; i < bytes.length; i += 400000) {
    chunks.push({
      id: prefix + String(i).padStart(10, "0"),
      payload: bytes.subarray(i, i + 400000).toString("base64"),
      expires: new Date(Date.now() + 90 * 86400000),
    });
  }
  await db.$transaction([
    db.apiCache.deleteMany({ where: { id: { startsWith: prefix } } }),
    db.apiCache.createMany({ data: chunks }),
  ]);
  console.log("Synced Indian product index", chunks.length, "chunks");
}

async function load() {
  const bytes = await readFile(file).catch(async () => {
    const chunks = await db.apiCache.findMany({
      where: { id: { startsWith: prefix }, expires: { gt: new Date() } },
      orderBy: { id: "asc" },
    });
    if (!chunks.length) throw Error("Run npm run products");
    return Buffer.concat(
      chunks.map((c) => Buffer.from(String(c.payload), "base64")),
    );
  });
  const rows: Product[] = JSON.parse(
    gunzipSync(bytes, { maxOutputLength: 120000000 }).toString(),
  );
  return rows.map((row) => ({
    row,
    name: key(row[0]),
    ingredients: row[1].split(" + ").map(key),
  }));
}
let index: ReturnType<typeof load> | undefined;
export async function products(
  query: string,
  page: number,
  manufacturer = "",
  sort = "asc",
) {
  const q = key(query),
    maker = manufacturer.toLowerCase();
  if (q.length < 2) return { count: 0, items: [] };
  index ??= load().catch((e) => {
    index = undefined;
    throw e;
  });
  const groups: Product[][] = [[], [], []];
  const term = q === "citrizine" ? "cetirizine" : q;
  for (const { row, name, ingredients } of await index) {
    if (maker && !row[2].toLowerCase().includes(maker)) continue;
    if (name === term + "tablet" || name === term) groups[0].push(row);
    else if (name.startsWith(term)) groups[1].push(row);
    else if (ingredients.some((part) => part.startsWith(term)))
      groups[2].push(row);
  }
  const matches = groups.flatMap((group) =>
    sort === "desc" ? group.reverse() : group,
  );
  return {
    count: matches.length,
    items: matches.slice((page - 1) * 12, page * 12),
  };
}
