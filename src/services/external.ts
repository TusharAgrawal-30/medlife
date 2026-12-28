import { z } from "zod";
import { db } from "../lib/db";
import { allowSerperRequest } from "./providerBudget";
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
    if (
      url.startsWith("https://google.serper.dev/") &&
      !(await allowSerperRequest())
    ) {
      reason = "provider budget unavailable or exhausted";
      throw new Unavailable();
    }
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
  const words = (text: string): string[] =>
    text
      .normalize("NFKC")
      .toLowerCase()
      .match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  const terms = words(term);
  if (!terms.length) return [];
  const seen = new Set<string>();
  async function discover(query: string) {
    const result = await request(
      "myScheme discovery",
      "https://google.serper.dev/search",
      z.object({ organic: z.array(z.unknown()).default([]) }),
      { "X-API-KEY": key(process.env.SERPER_API_KEY?.trim()) },
      {
        q: "site:myscheme.gov.in/schemes/ health " + query,
        gl: "in",
        hl: "en",
      },
    );
    return result.organic.flatMap((row) => {
      const item = z
        .object({
          title: str.trim().min(1),
          link: https,
          snippet: str.nullish(),
        })
        .safeParse(row);
      if (!item.success) return [];
      const { title, link, snippet } = item.data;
      const url = new URL(link);
      if (
        !["www.myscheme.gov.in", "myscheme.gov.in"].includes(url.host) ||
        !/^\/schemes\/[^/]+\/?$/.test(url.pathname) ||
        url.username ||
        url.password
      )
        return [];
      const slug = url.pathname.split("/")[2];
      const tokens = new Set(words([title, slug, snippet].join(" ")));
      if (!terms.every((word) => tokens.has(word)) || seen.has(slug)) return [];
      seen.add(slug);
      return [{ title, link }];
    });
  }
  const matches = await discover(term);
  // Serper can omit full names when the query ends in a generic suffix.
  // Shorten only the provider query. Keep the original terms for filtering.
  const shorter = term.replace(/\s+(?:yojana|scheme)$/i, "");
  if (
    shorter !== term &&
    terms.length >= 3 &&
    !matches.some(({ title }) =>
      terms.every((word) => words(title).includes(word)),
    )
  ) {
    matches.push(...(await discover(shorter)));
  }
  // Full titles often include a trailing acronym. Other schemes may mention
  // them in passing, so only use description matches for broader topics.
  const phrase = terms.join(" ");
  const exact = matches.filter(
    ({ title }) =>
      words(title).join(" ") === phrase ||
      words(title.replace(/\s*\([A-Z][A-Z0-9-]{1,14}\)$/, "")).join(" ") ===
        phrase,
  );
  if (exact.length) return exact;
  const named = matches.filter(({ title }) => {
    const tokens = new Set(words(title));
    return terms.every((word) => tokens.has(word));
  });
  return named.length ? named : matches;
}
export async function localListings(ll: string, query: string) {
  const result = await request(
    "Serper",
    "https://google.serper.dev/maps",
    z.object({ places: z.array(z.unknown()) }),
    { "X-API-KEY": key(process.env.SERPER_API_KEY?.trim()) },
    { q: query, ll, gl: "in", hl: "en" },
  );
  return result.places.flatMap((raw) => {
    const item = z
      .object({
        title: str.trim().min(1),
        latitude: z.number(),
        longitude: z.number(),
        address: str.nullish(),
        phoneNumber: str.nullish(),
        category: str.nullish(),
      })
      .safeParse(raw);
    if (!item.success) return [];
    const p = item.data;
    if (
      !/\b(?:pharmac(?:y|ies)|chemists?|medical(?:s|[ -]*(?:(?:and|&)[ -]*general[ -]*)?(?:stores?|shops?|hall))|drug[ -]*stores?)\b/i.test(
        (p.category ?? "") + " " + p.title,
      ) &&
      !/\bmedical$/i.test(p.title.trim())
    )
      return [];
    return [
      {
        lat: p.latitude,
        lon: p.longitude,
        name: p.title,
        address: p.address ?? undefined,
        phone: p.phoneNumber ?? undefined,
      },
    ];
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
