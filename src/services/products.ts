import { nearName } from "./match";
import { labelKey } from "./scan";
import rx from "./rx-tablets.json";
import { readFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { db } from "../lib/db";

const prefix = "india-products-v1:";
const file = ".india-products.gz";
type Product = [string, string, string];
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9.]/g, "");
const validTerm = (value: string) => value.length >= 2 && /[a-z]/.test(value);
// Match whole name tokens while allowing a following strength or dosage form.
// Normalization otherwise makes "Wowcold" match "WOW" and "650" match "65".
export function matchesMedicine(
  raw: string,
  term: string,
  normalized = key(raw),
) {
  if (!normalized.startsWith(term)) return false;
  if (/\d$/.test(term)) return !/[\d.]/.test(normalized.charAt(term.length));
  if (!/[a-z]$/.test(term) || !/[a-z]/.test(normalized.charAt(term.length)))
    return true;
  let matched = 0;
  for (let i = 0; i < raw.length; i++) {
    if (raw[i].toLowerCase() === term[matched] && ++matched === term.length)
      return !/[a-z]/i.test(raw.charAt(i + 1));
  }
  return false;
}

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
  if (!validTerm(q)) return { count: 0, items: [] };
  const groups: Product[][] = [[], [], []];
  const term = q;
  for (const { row, name, ingredients } of await directory()) {
    if (maker && !row[2].toLowerCase().includes(maker)) continue;
    if (name === term + "tablet" || name === term) groups[0].push(row);
    else if (matchesMedicine(row[0], term, name)) groups[1].push(row);
    else if (
      ingredients.some(
        (part, i) =>
          part.startsWith(term) &&
          matchesMedicine(row[1].split(" + ")[i], term, part),
      )
    )
      groups[2].push(row);
  }
  if (groups.every((group) => !group.length) && !manufacturer) {
    const suggestion = await ingredientSuggestion(query);
    if (suggestion) return { items: [], count: 0, suggestion };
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
  if (pairsOnly && query) return directoryPairs(query, page);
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
  const term = key(query);
  if (query && !validTerm(term)) return { count: 0, items: [] };
  const featured = checkedOnly
    ? checked.filter(
        ([brand, generic]) =>
          matchesMedicine(brand, term) || matchesMedicine(generic, term),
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
    if (row[1].includes("%")) {
      const label = topicalLabel(row);
      if (label) names.add("topical:" + label);
    }
    const formulation = tabletKey(row);
    const text = labelKey(row[0]);
    if (formulation?.endsWith("mg")) {
      names.add("ingredient:" + formulation);
      if (/^[a-z]{3,}\d+(?:\.\d+)?(?:mg)?$/.test(text)) {
        names.add("tablet:" + text.replace(/mg$/, ""));
        continue;
      }
    }
    if (/^[a-z]{3,}[a-z0-9.]*$/.test(text)) names.add(text);
  }
  return (labels = Array.from(names));
}

// Preserve decimal strengths and units. Brand names are search aliases only.
const formulationKey = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9.%+]/g, "");
const formSuffix =
  /\b((?:(?:oral|nasal|eye|ear|vaginal|rectal|topical|dispersible|chewable|sublingual|effervescent|gastro-resistant|extended release|sustained release|modified release) )*(?:tablets?|capsules?|syrup|suspension|solution|drops?|injection|infusion|cream|ointment|gel|spray|inhaler|powder|lotion|patch|sachet|granules|shampoo|suppository|respules|liquid|elixir|lozenges|suspension for injection))$/i;
const modifier =
  /\b(SR|ER|CR|MR|XR|XL|DR|EC|OD|DT|MD|LA|PR|CD|IR|HFA|FT|DS|RT|Retard)\b/gi;
function topicalLabel([name, ingredients]: Product) {
  const form = name.match(formSuffix)?.[1];
  const parts = /^([a-z]+)\s*\((\d+(?:\.\d+)?)%\s*(w\/[wv])\)$/i.exec(
    ingredients,
  );
  if (
    !parts ||
    !form ||
    !/^(cream|gel|lotion|ointment)$/i.test(form) ||
    name.match(modifier)
  )
    return;
  return (
    parts[1] +
    " " +
    parts[2] +
    "% " +
    parts[3] +
    " " +
    form
  ).toLowerCase();
}

export function groupFormulations(rows: Iterable<Product>, sort = "asc") {
  const grouped = new Map<
    string,
    { composition: string; form: string; rx?: string }
  >();
  for (const row of rows) {
    const [name, ingredients] = row;
    const composition = ingredients
      .trim()
      .replace(/\s+/g, " ")
      .replace(/\s*\(/g, " (")
      .replace(/(\d)\s+(mg|mcg|ml|g)\b/gi, "$1$2");
    if (!composition || !/\d/.test(composition)) continue;
    const modifiers = name.match(modifier) ?? [];
    const dosage = name
      .replace(modifier, "")
      .replace(/\s+/g, " ")
      .trim()
      .match(formSuffix)?.[1];
    if (!dosage) continue;
    const form = [dosage, ...modifiers].join(" ");
    const id = composition.toLowerCase() + "|" + form.toLowerCase();
    const existing = grouped.get(id);
    if (!existing?.rx)
      grouped.set(id, {
        composition,
        form,
        rx: code(row),
      });
  }
  const collator = new Intl.Collator("en", {
    numeric: true,
    sensitivity: "base",
  });
  const list = [...grouped.values()].sort(
    (a, b) =>
      collator.compare(a.composition, b.composition) ||
      collator.compare(a.form, b.form),
  );
  return sort === "desc" ? list.reverse() : list;
}

let featuredFormulations: ReturnType<typeof groupFormulations> | undefined;
let ingredients: Set<string> | undefined;
// Limit comparisons to unambiguous pack names and explicit formulation data.
export function comparisonForm(row: Product) {
  if (tabletKey(row)) return "Tablet";
  const pack =
    /^(?:[a-z][a-z0-9-]*)(?:\s+(\d+(?:\.\d+)?(?:%|mg|mcg)))?\s+(cream|ointment|gel|lotion|shampoo|eye drops?|ear drops?|oral solution|oral suspension|syrup|capsule)$/i.exec(
      row[0],
    );
  const form = pack?.[2];
  if (!form || row[0].match(modifier)) return;
  const strength =
    /^[a-z][a-z -]+\s*\(\d+(?:\.\d+)?\s*(?:%\s*w\/[wv]|mg|mcg|(?:mg|mcg)\s*\/\s*(?:\d+\s*)?ml)\)$/i;
  const ingredients = row[1].split(" + ");
  if (!ingredients.every((part) => strength.test(part))) return;
  // A bare mass cannot establish a concentration for a liquid or topical.
  // Keep incomplete rows searchable but out of comparison groups.
  const capsule = /^capsule$/i.test(form);
  if (
    ingredients.some((part) =>
      capsule ? part.includes("/") : !part.includes("/"),
    )
  )
    return;
  if (ingredients.length > 1 && pack?.[1]) return;
  if (pack?.[1]) {
    const dose = row[1].split("(")[1].replace(/\s+/g, "").toLowerCase();
    if (
      !dose.startsWith(pack[1].toLowerCase()) ||
      (dose.includes("/") && !dose.includes("%"))
    )
      return;
  }
  return form.toLowerCase();
}

let pairIndex: Map<string, Product[]> | undefined;
async function directoryPairs(query: string, page: number) {
  const rows = await directory();
  if (!pairIndex) {
    const groups = new Map<string, Map<string, Product>>();
    for (const { row } of rows) {
      const form = comparisonForm(row);
      if (!form) continue;
      const key = form + "|" + row[1].toLowerCase().replace(/\s+/g, "");
      const group = groups.get(key) ?? new Map<string, Product>();
      if (!group.has(row[0].toLowerCase()))
        group.set(row[0].toLowerCase(), row);
      groups.set(key, group);
    }
    pairIndex = new Map(
      [...groups]
        .filter(([, group]) => group.size > 1)
        .map(([key, group]) => [key, [...group.values()]]),
    );
  }
  const requestedForm = query.match(formSuffix)?.[1];
  const base = requestedForm
    ? query.slice(0, -requestedForm.length).trim()
    : query;
  const term = formulationKey(base);
  const matches = [];
  if (validTerm(term))
    for (const group of pairIndex.values()) {
      const form = comparisonForm(group[0])!;
      if (
        requestedForm &&
        requestedForm.toLowerCase().replace(/s$/, "") !==
          form.toLowerCase().replace(/s$/, "")
      )
        continue;
      const row =
        group.find(
          ([name]) => formulationKey(name) === formulationKey(query),
        ) ??
        group.find(([name, composition]) =>
          [name, composition, ...composition.split(" + ")].some((value) =>
            matchesMedicine(value, term, formulationKey(value)),
          ),
        );
      if (row)
        matches.push({
          row,
          form,
          other: group.filter((item) => item !== row).slice(0, 6),
        });
    }
  matches.sort(
    (a, b) => Number(a.row[1].includes("+")) - Number(b.row[1].includes("+")),
  );
  const known = matches.length > 0 || (await brandProducts(query, 1)).count > 0;
  return {
    known,
    forms: [...new Set(matches.map((item) => item.form))],
    count: matches.length,
    items: matches.slice((page - 1) * 12, page * 12),
    suggestion: !matches.length ? await ingredientSuggestion(query) : undefined,
  };
}

async function ingredientSuggestion(query: string) {
  const term = query.trim().toLowerCase();
  if (!/^[a-z]{6,40}$/.test(term)) return;
  if (!ingredients) {
    const names = new Set<string>();
    for (const { row } of await directory()) {
      const name = /^([a-z]+)\s*\([^)]*\)$/i.exec(row[1])?.[1];
      if (name) names.add(name.toLowerCase());
    }
    ingredients = names;
  }
  if (ingredients.has(term)) return;
  const candidates = [...ingredients].filter((name) => nearName(term, name));
  if (candidates.length === 1)
    return candidates[0][0].toUpperCase() + candidates[0].slice(1);
}
export async function formulations(query: string, page: number, sort: string) {
  const rows = await directory();
  const tabletQuery = /^([a-z]+) (\d+(?:\.\d+)?) mg tablets?$/i.exec(query);
  const q = formulationKey(
    tabletQuery ? tabletQuery[1] + tabletQuery[2] + "mg" : query,
  );
  let suggestion: string | undefined;
  let list;
  if (
    /^[a-z]+ \d+(?:\.\d+)?% w\/[wv] (cream|ointment|gel|lotion)$/i.test(query)
  ) {
    const exact = rows.filter(
      ({ row }) =>
        row[1].includes("%") && topicalLabel(row) === query.toLowerCase(),
    );
    list = groupFormulations(
      exact.map(({ row }) => row),
      sort,
    );
  } else if (!query) {
    featuredFormulations ??= groupFormulations(
      rows.filter(({ row }) => code(row)).map((x) => x.row),
    );
    list =
      sort === "desc"
        ? [...featuredFormulations].reverse()
        : featuredFormulations;
  } else {
    const term = q;
    if (!validTerm(term)) return { items: [], count: 0 };
    const matches = (s: string) => matchesMedicine(s, term, formulationKey(s));
    const matching: Product[] = [];
    for (const { row } of rows) {
      const ingredient = row[1].split(" + ").some(matches);
      if (matches(row[0]) || ingredient || matches(row[1])) matching.push(row);
    }
    list = groupFormulations(matching, sort);
    // A plain ingredient query should not lead with multi-ingredient products.
    const single = list.filter(
      ({ composition }) => !composition.includes("+") && matches(composition),
    );
    if (single.length) list = single;
    if (tabletQuery) list = list.filter(({ form }) => /^tablet$/i.test(form));
    if (!list.length && /^[a-z]{6,40}$/i.test(query)) {
      suggestion = await ingredientSuggestion(query);
      if (suggestion) {
        const name = suggestion.toLowerCase();
        list = groupFormulations(
          rows
            .filter(
              ({ row }) =>
                !row[1].includes("+") && matchesMedicine(row[1], name),
            )
            .map((r) => r.row),
          sort,
        );
      }
    }
  }
  return {
    items: list.slice((page - 1) * 12, page * 12),
    count: list.length,
    suggestion,
  };
}

// Keep actual packs separate. An ingredient search can return many brands,
// but a brand query must not expand into unrelated products of the same salt.
export async function brandProducts(query: string, page: number, sort = "asc") {
  const rows = await directory();
  const start = (page - 1) * 12;
  const result = (items: Product[], count: number, suggestion?: string) => ({
    items,
    count,
    suggestion,
  });
  if (!query) {
    const slice =
      sort === "desc"
        ? rows
            .slice(
              Math.max(0, rows.length - start - 12),
              Math.max(0, rows.length - start),
            )
            .reverse()
        : rows.slice(start, start + 12);
    return result(
      slice.map((r) => r.row),
      rows.length,
    );
  }
  const text = query.trim().replace(/\bcreame$/i, "Cream");
  const form = text.match(formSuffix)?.[1];
  const base = form ? text.slice(0, -form.length).trim() : text;
  const term = formulationKey(base);
  if (!validTerm(term)) return result([], 0);
  const exact: Product[] = [],
    brands: Product[] = [],
    single: Product[] = [],
    combined: Product[] = [];
  const full = formulationKey(text);
  const prefix = key(base);
  // Keep brand word boundaries while allowing spaces before a strength.
  const firstName = base.match(/^[a-z]+/i)?.[0].toLowerCase();
  const plainMg = /^([a-z]+)\s*(\d+(?:\.\d+)?)\s*mg$/i.exec(base);
  const tabletAlias =
    plainMg && (!form || /^tablet$/i.test(form))
      ? key(plainMg[1] + plainMg[2] + "tablet")
      : undefined;
  const formPattern =
    form && new RegExp("\\b" + form.replace(/s$/i, "") + "s?\\b", "i");
  for (const { row, name, ingredients: parts } of rows) {
    const [brand, composition] = row;
    if (formPattern && !formPattern.test(brand)) continue;
    const normalized =
      term.includes("%") || term.includes("+") ? formulationKey(brand) : name;
    const brandStart =
      !firstName ||
      brand.slice(0, firstName.length).toLowerCase() === firstName;
    if (
      brandStart &&
      (normalized === full ||
        (tabletAlias === name &&
          tabletKey(row)?.endsWith(" " + plainMg?.[2] + "mg")))
    )
      exact.push(row);
    else if (brandStart && matchesMedicine(brand, term, normalized))
      brands.push(row);
    else if (parts.some((part) => part.startsWith(prefix))) {
      if (form && (/^tablets?$/i.test(form) || term.includes("%"))) {
        const listed = brand.match(formSuffix)?.[1];
        if (
          listed?.toLowerCase().replace(/s$/, "") !==
            form.toLowerCase().replace(/s$/, "") ||
          brand.match(modifier)
        )
          continue;
      }
      const found = composition
        .split(" + ")
        .some((part) => matchesMedicine(part, term, formulationKey(part)));
      if (found) (composition.includes("+") ? combined : single).push(row);
    }
  }
  const seen = new Set<string>();
  const matches = [...exact, ...brands, ...single, ...combined].filter(
    (row) => {
      const id = JSON.stringify(row);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    },
  );
  if (!matches.length && !form && /^[a-z]{6,40}$/i.test(text)) {
    const suggestion = await ingredientSuggestion(text);
    if (suggestion) return result([], 0, suggestion);
  }
  if (sort === "desc") matches.reverse();
  return result(matches.slice(start, start + 12), matches.length);
}

// Download once on demand. The photo and unconfirmed OCR stay in the browser.
let searchWords: string[] | undefined;
export async function scanWords() {
  if (searchWords) return searchWords;
  const words = new Set<string>();
  for (const { row } of await directory()) {
    for (const value of [row[0], ...row[1].split(" + ")]) {
      const first = value.trim().match(/^[a-z]{4,}(?=\b|\d)/i)?.[0];
      if (first) words.add(first.toLowerCase());
    }
  }
  return (searchWords = Array.from(words));
}
