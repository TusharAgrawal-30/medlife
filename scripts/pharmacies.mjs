// Manual snapshot refresh. No Overpass calls during builds or user searches.
import { readFile, writeFile } from "node:fs/promises";
const query =
  '[out:json][timeout:160];area["ISO3166-1"="IN"]["admin_level"="2"]->.country;(nwr["amenity"="pharmacy"]["name"](area.country);nwr[shop=chemist][name](area.country);nwr[shop=pharmacy][name](area.country);nwr[healthcare=pharmacy][name](area.country););out tags center;';
const data = process.argv[2]
  ? JSON.parse(await readFile(process.argv[2], "utf8"))
  : await fetch("https://overpass.private.coffee/api/interpreter", {
      method: "POST",
      headers: {
        "User-Agent": "MedLife/1.0 (https://medlife-seven.vercel.app)",
      },
      body: new URLSearchParams({ data: query }),
      signal: AbortSignal.timeout(200000),
    }).then((r) => r.json());
if (data.remark || !(data.elements?.length > 6000))
  throw Error("Incomplete pharmacy snapshot");
const items = new Map(data.elements.map((e) => [e.type + e.id, e]));
for (const path of process.argv.slice(3)) {
  const extra = JSON.parse(await readFile(path, "utf8"));
  for (const e of extra.elements)
    if (e.tags?.name?.trim()) items.set(e.type + e.id, e);
}
const shops = [...items.values()].map((e) => {
  const t = e.tags,
    { lat, lon } = e.center ?? e;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !t.name?.trim())
    throw Error("Invalid pharmacy");
  return {
    name: t.name.trim(),
    lat,
    lon,
    pin: t["addr:postcode"],
    address:
      ["housenumber", "street", "suburb", "city", "postcode"]
        .map((k) => t["addr:" + k])
        .filter(Boolean)
        .join(", ") || undefined,
    phone: (t["contact:phone"] || t.phone)?.split(";")[0],
    hours: t.opening_hours,
  };
});
await writeFile(
  "data/pharmacies.json",
  JSON.stringify({ updated: data.osm3s.timestamp_osm_base, shops }),
);
