import { z } from "zod";
import { db } from "../lib/db";
export const https = z.url({ protocol: /^https$/ });
export class Unavailable extends Error {}
const key = (v?: string) => {
  if (!v) throw new Unavailable();
  return v;
};
async function request<T>(
  action: string,
  url: string,
  schema: z.ZodType<T>,
  headers?: Record<string, string>,
  body?: object,
) {
  let success = false;
  let reason = "network";
  try {
    for (let i = 0; i < 2; i++) {
      reason = "network";
      const response = await fetch(url, {
        method: body ? "POST" : "GET",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify(body),
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      }).catch((error: unknown) => {
        if (error instanceof Error && error.name === "TimeoutError")
          reason = "timeout";
        return null;
      });
      if (!response) {
        if (body || i === 1) break;
        await new Promise((resolve) => setTimeout(resolve, 350));
        continue;
      }
      reason = "HTTP " + response.status;
      if (response.ok) {
        reason = "invalid response";
        const result = schema.parse(await response.json());
        success = true;
        return result;
      }
      if (action === "Google Maps" && response.status === 403) {
        // Google ErrorInfo may include project metadata. Keep only its reason code.
        const failure = z
          .object({
            error: z.object({
              details: z.array(z.unknown()).default([]),
              message: z.string().optional(),
            }),
          })
          .safeParse(await response.json().catch(() => null));
        if (failure.success) {
          // Some denials only describe the problem in a message containing URLs.
          const message = failure.data.error.message ?? "";
          if (/\bbilling\b/i.test(message)) reason += " BILLING";
          else if (/not authorized|restricted|blocked/i.test(message))
            reason += " RESTRICTION";
          else if (/not been used|disabled/i.test(message))
            reason += " SERVICE_DISABLED";
          for (const detail of failure.data.error.details) {
            const info = z
              .object({ reason: z.string().regex(/^[A-Z_]{3,70}$/) })
              .safeParse(detail);
            if (info.success) {
              reason += " " + info.data.reason;
              break;
            }
          }
        }
      }
      if (i === 1 || response.status < 500 || body) break;
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
    throw new Unavailable();
  } catch {
    throw new Unavailable();
  } finally {
    // Exclude request URLs, search terms, keys, coordinates and response bodies.
    if (!success && process.env.NODE_ENV === "production")
      console.warn("Provider request failed", { action, reason });
    if (process.env.DATABASE_URL)
      await db.apiRequestLog
        .create({ data: { action, success } })
        .catch(() => null);
  }
}
const str = z.string(),
  texts = z.array(str).optional();
export async function rx(q: string) {
  const data = await request(
    "RxNorm",
    "https://rxnav.nlm.nih.gov/REST/drugs.json?name=" + encodeURIComponent(q),
    z.object({
      drugGroup: z.object({
        conceptGroup: z
          .array(
            z.object({
              tty: str,
              conceptProperties: z
                .array(z.object({ name: str, rxcui: str }))
                .optional(),
            }),
          )
          .optional(),
      }),
    }),
  );
  return (
    data.drugGroup.conceptGroup
      ?.flatMap(
        (g) => g.conceptProperties?.map((p) => ({ ...p, type: g.tty })) ?? [],
      )
      .slice(0, 12) ?? []
  );
}
export async function label(rxcui: string) {
  const params = new URLSearchParams({
    search: 'openfda.rxcui:"' + rxcui + '"',
    limit: "1",
  });
  if (process.env.OPENFDA_API_KEY)
    params.set("api_key", process.env.OPENFDA_API_KEY);
  const data = await request(
    "openFDA",
    "https://api.fda.gov/drug/label.json?" + params,
    z.object({
      results: z.array(
        z.object({
          openfda: z.object({ rxcui: z.array(str) }),
          warnings: texts,
          boxed_warning: texts,
          indications_and_usage: texts,
          contraindications: texts,
          adverse_reactions: texts,
          drug_interactions: texts,
        }),
      ),
    }),
  );
  return (
    data.results.find(
      (r) => r.openfda.rxcui.length === 1 && r.openfda.rxcui[0] === rxcui,
    ) ?? null
  );
}
export async function listings(q: string, domain?: string) {
  const data = await request(
    "Serper",
    "https://google.serper.dev/search",
    z.object({ organic: z.array(z.unknown()).default([]) }),
    { "X-API-KEY": key(process.env.SERPER_API_KEY?.trim()) },
    {
      q: domain
        ? "site:" + domain + " " + q
        : q +
          " (site:1mg.com/drugs OR site:pharmeasy.in OR site:netmeds.com OR site:apollopharmacy.in)",
      gl: "in",
      hl: "en",
      num: 10,
    },
  );
  if (
    data.organic.length &&
    !data.organic.some(
      (row) => z.object({ title: str, link: https }).safeParse(row).success,
    )
  )
    throw new Unavailable();
  return pharmacyLinks(data.organic);
}
export function pharmacyLinks(results: unknown[]) {
  const seen = new Set<string>();
  return results.flatMap((raw) => {
    const item = z
      .object({ title: str.trim().min(1), link: https })
      .safeParse(raw);
    if (!item.success) return [];
    const url = new URL(item.data.link);
    if (
      url.username ||
      url.password ||
      url.port ||
      !/(^|\.)(1mg\.com|pharmeasy\.in|netmeds\.com|apollopharmacy\.in)$/.test(
        url.hostname,
      )
    )
      return [];
    const id = url.origin + url.pathname;
    if (seen.has(id)) return [];
    seen.add(id);
    return [item.data];
  });
}
export async function schemeSearch(term: string) {
  const result = await request(
    "myScheme discovery",
    "https://google.serper.dev/search",
    z.object({ organic: z.array(z.unknown()).default([]) }),
    { "X-API-KEY": key(process.env.SERPER_API_KEY?.trim()) },
    { q: "site:myscheme.gov.in/schemes/ health " + term, gl: "in", hl: "en" },
  );
  return result.organic.flatMap((row) => {
    const item = z.object({ title: str, link: https }).safeParse(row);
    if (!item.success) return [];
    const url = new URL(item.data.link);
    return ["www.myscheme.gov.in", "myscheme.gov.in"].includes(url.host) &&
      url.pathname.startsWith("/schemes/") &&
      !url.username &&
      !url.password
      ? [item.data]
      : [];
  });
}
export async function places(
  q: string,
  coords?: { latitude: number; longitude: number },
) {
  const data = await request(
    "Google Maps",
    coords
      ? "https://places.googleapis.com/v1/places:searchNearby"
      : "https://places.googleapis.com/v1/places:searchText",
    z.object({
      places: z
        .array(
          z.object({
            displayName: z.object({ text: str }),
            formattedAddress: str.optional(),
            nationalPhoneNumber: str.optional(),
            googleMapsUri: https.optional(),
            location: z
              .object({ latitude: z.number(), longitude: z.number() })
              .optional(),
            regularOpeningHours: z
              .object({ weekdayDescriptions: texts })
              .optional(),
          }),
        )
        .optional(),
    }),
    {
      "X-Goog-Api-Key": key(process.env.GOOGLE_MAPS_API_KEY),
      "X-Goog-FieldMask":
        "places.location,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.googleMapsUri,places.regularOpeningHours.weekdayDescriptions",
    },
    coords
      ? {
          includedTypes: ["pharmacy", "drugstore"],
          locationRestriction: { circle: { center: coords, radius: 5000 } },
          rankPreference: "DISTANCE",
          maxResultCount: 20,
          regionCode: "IN",
        }
      : {
          textQuery: "pharmacies in " + q + ", India",
          includedType: "pharmacy",
          strictTypeFiltering: true,
          regionCode: "IN",
        },
  );
  return (data.places ?? []).map(({ location, ...place }) => {
    if (!coords || !location) return { ...place, distanceKm: null };
    const rad = Math.PI / 180;
    const a =
      Math.sin(((location.latitude - coords.latitude) * rad) / 2) ** 2 +
      Math.cos(coords.latitude * rad) *
        Math.cos(location.latitude * rad) *
        Math.sin(((location.longitude - coords.longitude) * rad) / 2) ** 2;
    return {
      ...place,
      distanceKm: (12742 * Math.asin(Math.min(1, Math.sqrt(a)))).toFixed(1),
    };
  });
}
export async function government() {
  const id = z.uuid().parse(key(process.env.DATA_GOV_RESOURCE));
  return (
    await request(
      "data.gov.in",
      "https://api.data.gov.in/resource/" +
        id +
        "?format=json&limit=100&api-key=" +
        encodeURIComponent(key(process.env.DATA_GOV_API_KEY)),
      z.object({ records: z.array(z.record(str, z.unknown())) }),
    )
  ).records;
}
