import { localListings } from "./external";
import { readFile } from "node:fs/promises";
type Point = { lat: number; lon: number };
type Shop = Point & {
  name: string;
  address?: string;
  pin?: string;
  phone?: string;
  hours?: string;
};
type Kendra = Point & {
  id: string;
  address: string;
  pin: string;
  district: string;
  state: string;
};
async function load() {
  const [geo, osm, jan] = await Promise.all([
    readFile("data/locations.json", "utf8"),
    readFile("data/pharmacies.json", "utf8"),
    readFile("public/kendras.json", "utf8").catch((error) => {
      if (error.code === "ENOENT") return "[]";
      throw error;
    }),
  ]);
  const cities: Record<string, number[]> = JSON.parse(geo);
  const { shops, updated }: { shops: Shop[]; updated: string } =
    JSON.parse(osm);
  const kendras: Kendra[] = JSON.parse(jan);
  const entries = shops.map((s) => ({
    ...s,
    source: "OpenStreetMap",
    updated: updated.slice(0, 10),
  }));
  for (const k of kendras) {
    if (!k.lat || !k.lon) continue;
    entries.push({
      name: "Jan Aushadhi Kendra · " + k.id,
      address: [k.address, k.district, k.state, k.pin].join(", "),
      pin: k.pin,
      lat: k.lat,
      lon: k.lon,
      source: "Jan Aushadhi directory",
      updated: "",
    });
  }
  return { cities, entries };
}
let directory: ReturnType<typeof load> | undefined;
function distance(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
function median(values: number[]) {
  values.sort((a, b) => a - b);
  return values[Math.floor(values.length / 2)];
}
const areaCache = new Map<string, { expires: number; shops: Shop[] }>();
async function additionalShops(center: Point) {
  if (
    !process.env.SERPER_API_KEY ||
    center.lat < 6 ||
    center.lat > 38 ||
    center.lon < 68 ||
    center.lon > 98
  )
    return [];
  const area =
    "@" + center.lat.toFixed(2) + "," + center.lon.toFixed(2) + ",15z";
  const saved = areaCache.get(area);
  if (saved && saved.expires > Date.now()) return saved.shops;
  try {
    const shops = await localListings(area);
    if (areaCache.size >= 250) areaCache.delete(areaCache.keys().next().value!);
    areaCache.set(area, { shops, expires: Date.now() + 1800000 });
    return shops;
  } catch {
    return [];
  }
}
const kendra = (name: string) =>
  /jan[\s-]*a[uw]?sh[ao]dhi|jan[\s-]*aushadhi|pmbjk/i.test(name);
export async function places(
  q: string,
  coords?: { latitude: number; longitude: number },
) {
  directory ??= load().catch((error) => {
    directory = undefined;
    throw error;
  });
  const { cities, entries } = await directory;
  const term = q.trim().toLowerCase();
  const exact = /^[1-9]\d{5}$/.test(term)
    ? entries.filter((s) => s.pin === term)
    : [];
  const city = Object.hasOwn(cities, term) ? cities[term] : undefined;
  const center = coords
    ? { lat: coords.latitude, lon: coords.longitude }
    : exact.length
      ? {
          lat: median(exact.map((s) => s.lat)),
          lon: median(exact.map((s) => s.lon)),
        }
      : city
        ? { lat: city[0], lon: city[1] }
        : null;
  if (!center) return [];
  const matches: {
    s: Shop & { source: string; updated: string };
    km: number;
  }[] = [];
  for (const s of entries) {
    if (
      Math.abs(center.lat - s.lat) > 0.046 ||
      Math.abs(center.lon - s.lon) > 0.06
    )
      continue;
    const km = distance(center, s);
    if (km <= 5) matches.push({ s, km });
  }
  if (matches.filter(({ s, km }) => km <= 1.5 && !kendra(s.name)).length < 5) {
    for (const shop of await additionalShops(center)) {
      const km = distance(center, shop);
      if (
        km > 5 ||
        matches.some(
          ({ s }) =>
            distance(s, shop) < 0.08 &&
            (s.name.toLowerCase().replace(/[^a-z0-9]/g, "") ===
              shop.name.toLowerCase().replace(/[^a-z0-9]/g, "") ||
              (kendra(s.name) && kendra(shop.name))),
        )
      )
        continue;
      matches.push({ km, s: { ...shop, source: "Serper", updated: "" } });
    }
  }
  const seen = new Set<string>();
  return matches
    .sort((a, b) => a.km - b.km)
    .filter(({ s }) => {
      const key =
        s.lat.toFixed(4) + "," + s.lon.toFixed(4) + s.name.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map(({ s, km }) => ({
      lat: s.lat,
      lon: s.lon,
      isKendra: kendra(s.name),
      displayName: { text: s.name },
      formattedAddress: s.address,
      source: s.source,
      updated: s.updated,
      nationalPhoneNumber:
        s.phone && /^\+?[\d ()-]{7,23}$/.test(s.phone) ? s.phone : undefined,
      distanceKm: km.toFixed(1),
      mapUri:
        "https://www.openstreetmap.org/?mlat=" +
        s.lat +
        "&mlon=" +
        s.lon +
        "#map=18/" +
        s.lat +
        "/" +
        s.lon,
      regularOpeningHours: s.hours
        ? { weekdayDescriptions: [s.hours] }
        : undefined,
    }));
}
