import { parse } from "csv-parse/sync";
import { readFile, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const url =
  "https://raw.githubusercontent.com/kunal7236/kendra-data-engine/main/data/kendra_data.csv";
const output = "public/kendras.json";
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
try {
  const records = parse(await download(), {
    columns: true,
    bom: true,
    skip_empty_lines: true,
    trim: true,
  });
  const stores = new Map();
  for (const r of records) {
    const {
      Kendra_Code: id,
      Address: address,
      State_Name: state,
      District_Name: district,
      Pin_Code: pin,
    } = r;
    if (!/^PMBJK\d+$/.test(id) || !address || !district || !state) continue;
    const lat = Number(r.Latitude),
      lon = Number(r.Longitude);
    const valid = lat >= 6 && lat <= 38 && lon >= 68 && lon <= 98;
    stores.set(id, {
      id,
      address,
      state,
      district,
      pin,
      lat: valid ? lat : null,
      lon: valid ? lon : null,
    });
  }
  if (stores.size < 10000) throw Error("Incomplete Kendra directory");
  await writeFile(output, JSON.stringify([...stores.values()]));
  console.log(
    "Kendras",
    stores.size,
    "with coordinates",
    [...stores.values()].filter((x) => x.lat).length,
  );
} catch (e) {
  if (!process.env.VERCEL && (await readFile(output, "utf8").catch(() => null)))
    console.warn("Using previous Kendra directory");
  else throw e;
}
