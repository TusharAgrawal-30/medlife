import { parse } from "csv-parse/sync";
import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const pinned = JSON.parse(await readFile("data/kendras-source.json", "utf8"));
const sourceRef = process.env.KENDRA_SOURCE_REF || pinned.sourceRef;
if (!/^[a-f0-9]{40}$/.test(sourceRef))
  throw Error("Pin KENDRA_SOURCE_REF to a full commit SHA");
const sourceDate =
  process.env.KENDRA_SOURCE_DATE ||
  (sourceRef === pinned.sourceRef ? pinned.sourceDate : null);
if (sourceDate && !/^\d{4}-\d{2}-\d{2}$/.test(sourceDate))
  throw Error("Invalid Kendra source date");
const url = `https://raw.githubusercontent.com/kunal7236/kendra-data-engine/${sourceRef}/data/kendra_data.csv`;
const output = "public/kendras.json";
const metadata = "public/kendras-meta.json";
async function download() {
  if (process.env.KENDRA_CSV) return readFile(process.env.KENDRA_CSV, "utf8");
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw Error(String(response.status));
    return await response.text();
  } catch {
    return execFileSync("curl", ["-fsSL", "--max-time", "60", url], {
      encoding: "utf8",
      maxBuffer: 16000000,
    });
  }
}
function filtered(records) {
  const stores = new Map();
  for (const r of records) {
    const { id, address, state, district, pin } = r;
    if (
      typeof id !== "string" ||
      !/^PMBJK\d+$/.test(id) ||
      ![address, state, district].every(
        (v) => typeof v === "string" && v.trim(),
      )
    )
      continue;
    const lat = Number(r.lat),
      lon = Number(r.lon);
    const valid = lat >= 6 && lat <= 38 && lon >= 68 && lon <= 98;
    stores.set(id, {
      id,
      address,
      state,
      district,
      pin: typeof pin === "string" ? pin : "",
      lat: valid ? lat : null,
      lon: valid ? lon : null,
    });
  }
  if (stores.size < 10000) throw Error("Incomplete Kendra directory");
  return [...stores.values()];
}
try {
  let stores, meta;
  if (process.env.KENDRA_SNAPSHOT) {
    stores = filtered(
      JSON.parse(await readFile(process.env.KENDRA_SNAPSHOT, "utf8")),
    );
    meta = process.env.KENDRA_SNAPSHOT_META
      ? JSON.parse(await readFile(process.env.KENDRA_SNAPSHOT_META, "utf8"))
      : {};
    meta = {
      source: pinned.source,
      sourceRef:
        typeof meta.sourceRef === "string" &&
        /^[a-f0-9]{40}$/.test(meta.sourceRef)
          ? meta.sourceRef
          : null,
      sourceDate:
        typeof meta.sourceDate === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(meta.sourceDate)
          ? meta.sourceDate
          : null,
      generatedAt:
        typeof meta.generatedAt === "string" &&
        !isNaN(Date.parse(meta.generatedAt))
          ? meta.generatedAt
          : null,
    };
  } else {
    const records = parse(await download(), {
      columns: true,
      bom: true,
      skip_empty_lines: true,
      trim: true,
    });
    stores = filtered(
      records.map((r) => ({
        id: r.Kendra_Code,
        address: r.Address,
        state: r.State_Name,
        district: r.District_Name,
        pin: r.Pin_Code,
        lat: r.Latitude,
        lon: r.Longitude,
      })),
    );
    meta = {
      source: pinned.source,
      sourceRef: process.env.KENDRA_CSV ? null : sourceRef,
      sourceDate: process.env.KENDRA_CSV
        ? process.env.KENDRA_SOURCE_DATE || null
        : sourceDate,
      generatedAt: new Date().toISOString(),
    };
  }
  await writeFile(output, JSON.stringify(stores));
  await writeFile(metadata, JSON.stringify(meta));
  console.log(
    "Kendras",
    stores.length,
    "with coordinates",
    stores.filter((x) => x.lat).length,
    "source date",
    meta.sourceDate || "unknown",
  );
} catch (e) {
  if (
    !process.env.VERCEL &&
    !process.env.KENDRA_CSV &&
    !process.env.KENDRA_SNAPSHOT
  ) {
    try {
      filtered(JSON.parse(await readFile(output, "utf8")));
      console.warn("Using previous Kendra directory");
    } catch {
      throw e;
    }
  } else throw e;
}
