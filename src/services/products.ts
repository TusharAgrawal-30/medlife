import { labelKey } from "./scan";
import rx from "./rx-tablets.json";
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
function directory() {
  index ??= load().catch((e) => {
    index = undefined;
    throw e;
  });
  return index;
}
export async function products(
  query: string,
  page: number,
  manufacturer = "",
  sort = "asc",
) {
  const q = key(query),
    maker = manufacturer.toLowerCase();
  if (q.length < 2) return { count: 0, items: [] };
  const groups: Product[][] = [[], [], []];
  const term = q === "citrizine" ? "cetirizine" : q;
  for (const { row, name, ingredients } of await directory()) {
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

// Directory comparisons only. Exclude combinations and modified forms.
export function tabletKey([name, composition]: Product) {
  const dose = /^([a-z][a-z ]*)\s*\((\d+(?:\.\d+)?)\s*(mg|mcg)\)$/i.exec(
    composition,
  );
  const label = /^([a-z]{3,})\s*(?:(\d+(?:\.\d+)?)\s*(mg|mcg)?)? Tablet$/i.exec(
    name,
  );
  if (
    !dose ||
    !label ||
    /plus$|forte$|[sx]r$|cr$|mr$|xl$|retard$/i.test(label[1])
  )
    return;
  if (label[2] && label[2] !== dose[2]) return;
  if (label[3] && label[3].toLowerCase() !== dose[3].toLowerCase()) return;
  return dose[1].trim().toLowerCase() + " " + dose[2] + dose[3].toLowerCase();
}
const codes: Record<string, string> = rx;
function code(row: Product) {
  const k = tabletKey(row);
  return k && row[2].trim() && /\dmg Tablet$/i.test(row[0])
    ? codes[k]
    : undefined;
}
let checked: Product[] = [];
let comparable: Product[] | undefined;
let groups: Map<string, Product[]> | undefined;
export async function comparisons(
  query: string,
  page: number,
  manufacturer = "",
  sort = "asc",
  checkedOnly = false,
  pairsOnly = false,
) {
  const rows = await directory();
  if (!groups) {
    const map = new Map<string, Product[]>();
    for (const { row } of rows) {
      const k = tabletKey(row);
      if (!k) continue;
      const group = map.get(k) ?? [];
      if (!group.some((r) => r[0] === row[0])) group.push(row);
      map.set(k, group);
    }
    comparable = [...map.values()]
      .filter((g) => g.length > 1)
      .flat()
      .sort((a, b) => a[0].localeCompare(b[0]));
    const byDose = new Map<string, Product[]>();
    for (const row of comparable) {
      const id = code(row);
      if (!id) continue;
      const list = byDose.get(id) ?? [];
      list.push(row);
      byDose.set(id, list);
    }
    checked = comparable.filter(
      (row) => (byDose.get(code(row) ?? "")?.length ?? 0) > 1,
    );
    groups = map;
  }
  const term = key(query) === "citrizine" ? "cetirizine" : key(query);
  if (pairsOnly && term) {
    const best = new Map<string, Product>();
    for (const row of comparable ?? []) {
      const brand = key(row[0]);
      if (!brand.startsWith(term) && !key(row[1]).startsWith(term)) continue;
      const k = tabletKey(row)!;
      if (!best.has(k) || brand === term || brand === term + "tablet")
        best.set(k, row);
    }
    const items = [...best.values()]
      .slice((page - 1) * 12, page * 12)
      .map((row) => ({
        row,
        other: groups!
          .get(tabletKey(row)!)!
          .filter((x) => x[0] !== row[0])
          .slice(0, 6),
      }));
    return { items, count: best.size };
  }
  const featured = checkedOnly
    ? checked.filter(
        ([brand, generic]) =>
          key(brand).includes(term) || key(generic).includes(term),
      )
    : (comparable ?? []);
  const matches =
    query && !checkedOnly
      ? await products(query, page, manufacturer, sort)
      : null;
  const list =
    matches?.items ??
    (manufacturer
      ? featured.filter((x) =>
          x[2].toLowerCase().includes(manufacturer.toLowerCase()),
        )
      : featured);
  const start = (page - 1) * 12;
  const items = matches
    ? list
    : sort === "desc"
      ? list
          .slice(
            Math.max(0, list.length - start - 12),
            Math.max(0, list.length - start),
          )
          .reverse()
      : list.slice(start, start + 12);
  return {
    count: matches?.count ?? list.length,
    items: items.map((row) => {
      const k = tabletKey(row);
      const other = k
        ? groups
            ?.get(k)
            ?.filter(
              (x) => x[0] !== row[0] && (!checkedOnly || code(x) === code(row)),
            )
            .slice(0, 6)
        : [];
      return { row, rx: code(row), other: other ?? [] };
    }),
  };
}

let labels: string[] | undefined;
export async function scanLabels() {
  if (labels) return labels;
  const names = new Set<string>();
  for (const { row } of await directory()) {
    const formulation = tabletKey(row);
    if (formulation?.endsWith("mg")) names.add("ingredient:" + formulation);
    const text = labelKey(row[0]);
    if (/^[a-z]{3,}[a-z0-9.]*$/.test(text)) names.add(text);
  }
  return (labels = Array.from(names));
}
