import { originalLabel } from "@/i18n/messages";
import { places } from "@/services/nearby";
import { trustedOrigin } from "@/services/requestOrigin";
import { statedForm, storeMatches, stores } from "@/services/shop";
import {
  scanWords,
  brandProducts,
  products,
  comparisons,
  scanLabels,
  formulations,
} from "@/services/products";
import { nearName } from "@/services/match";
import { cachedLabel } from "@/services/cache";
import { NextRequest } from "next/server";
import { z } from "zod";
import { catalogue, db, published } from "@/lib/db";
import { auth, current, Failure } from "@/services/auth";
import { personal, stats } from "@/services/stats";
import { kind, id, write, record } from "@/services/catalog";
import {
  schemeSearch,
  government,
  label,
  listings,
  rx,
} from "@/services/external";
const limits = new Map<string, number>();
let until = 0;
const missing = () => {
  throw new Failure(404, "Record unavailable");
};
async function sync(actor: string) {
  if (
    !process.env.DATA_GOV_API_KEY?.trim() ||
    !z.uuid().safeParse(process.env.DATA_GOV_RESOURCE).success
  )
    throw new Failure(
      503,
      "Configure a data.gov.in key and compatible resource before syncing.",
    );
  let success = false;
  try {
    const report = await write(await government(), actor, "import");
    success = true;
    return report;
  } finally {
    await db.syncLog.create({
      data: { action: "data.gov.in", actor, success },
    });
  }
}
async function dispatch(req: NextRequest) {
  const url = req.nextUrl,
    method = req.method,
    get = method === "GET",
    post = method === "POST";
  const path = url.pathname.slice(5),
    [root, a, b, c] = path.split("/");
  const token = req.headers.get("x-vercel-forwarded-for") ?? "local";
  if (Date.now() > until) {
    limits.clear();
    until = Date.now() + 60000;
  }
  const bucket = token + (root === "auth" ? "auth" : "api"),
    count = (limits.get(bucket) ?? 0) + 1;
  limits.set(bucket, count);
  if (count > (root === "auth" ? 12 : 150))
    throw new Failure(429, "Please try again shortly");
  if (path === "cron" && get) {
    if (
      !process.env.CRON_SECRET ||
      req.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET
    )
      throw new Failure(403, "Access denied");
    return sync("cron");
  }
  if (
    !get &&
    (!trustedOrigin(req.headers.get("origin")) ||
      !req.headers.get("content-type")?.startsWith("application/json"))
  )
    throw new Failure(403, "Invalid origin or content type");
  async function body() {
    const raw = await req.text();
    if (raw.length > 500000) throw new Failure(413, "File too large");
    return JSON.parse(raw);
  }
  const filter = z.string().trim().max(120).default("");
  const { q, page, category, manufacturer, region, authority, sort, status } = z
    .object({
      q: filter,
      page: z.coerce.number().int().min(1).max(30000).default(1),
      category: filter,
      manufacturer: filter,
      region: filter,
      authority: filter,
      sort: z.enum(["asc", "desc"]).default("asc"),
      status: z.enum(["DRAFT", "ARCHIVED", "PUBLISHED"]).optional(),
    })
    .parse(Object.fromEntries(url.searchParams));
  const paging = { take: 12, skip: (page - 1) * 12 };
  if (root === "auth" && post) return auth(a, await body());
  if (["availability", "medicines/rx", "medicines/search"].includes(path) && !q)
    throw new SyntaxError();
  if (path === "india/programmes" && get && q) return schemeSearch(q);
  if (path === "shop" && get) {
    const domain = url.searchParams.get("shop") ?? "";
    if (!q || !Object.hasOwn(stores, domain)) throw new SyntaxError();
    const results = await listings(q, domain);
    const matches = storeMatches(domain, q, results);
    if (matches.length || !/[0-9]/.test(q) || statedForm.test(q))
      return matches;
    const more = await listings(
      / tablets?$/i.test(q) ? q.replace(/ tablets?$/i, "") : q + " tablet",
      domain,
    );
    return storeMatches(domain, q, more);
  }
  if (path === "availability" && get && q) return listings(q);
  if (path === "india/brands" && get) return brandProducts(q, page, sort);
  if (path === "india/formulations" && get) return formulations(q, page, sort);
  if (path === "india/scan-words" && get) return scanWords();
  if (path === "india/labels" && get) return scanLabels();
  if (path === "india/compare" && get)
    return comparisons(
      q,
      page,
      manufacturer,
      sort,
      url.searchParams.get("checked") === "1",
      url.searchParams.get("pairs") === "1",
    );
  if (path === "india/products" && get) {
    try {
      return await products(q, page, manufacturer, sort);
    } catch {
      throw new Failure(503, "Indian product index unavailable.");
    }
  }
  if (path === "medicines/rx" && get && q) return rx(q);
  if (path === "pharmacies/nearby") {
    if (post)
      return places(
        "",
        z
          .object({
            latitude: z.number().min(-90).max(90),
            longitude: z.number().min(-180).max(180),
          })
          .parse(await body()),
      );
    if (get && q) return places(q);
    throw new SyntaxError();
  }
  if (root === "user" || root === "saved" || root === "dashboard") {
    const user = await current(),
      userId = user.id;
    if (path === "user/preferences") {
      if (get) return db.userPreferences.findUnique({ where: { userId } });
      if (method === "PATCH") {
        const { language } = z
          .object({ language: z.enum(["en", "hi", "kn"]) })
          .parse(await body());
        return db.userPreferences.upsert({
          where: { userId },
          create: { userId, language },
          update: { language },
        });
      }
    }
    if (path === "user/profile") {
      if (get) return user;
      if (method === "PATCH")
        return db.userProfile.update({
          where: { id: userId },
          data: z
            .object({ name: z.string().trim().min(1).max(70) })
            .strict()
            .parse(await body()),
        });
    }
    if (
      root === "dashboard" &&
      get &&
      ["stats", "activity", "analytics"].includes(a)
    )
      return personal(userId);
    if (root !== "saved") return missing();
    const type = z.enum(["medicines", "schemes"]).parse(a),
      med = type === "medicines";
    if (get) {
      const args = {
        ...paging,
        where: { userId, item: published },
        include: { item: { include: { source: true } } },
        orderBy: { createdAt: "desc" as const },
      };
      return (
        med
          ? await db.savedMedicine.findMany(args)
          : await db.savedScheme.findMany(args)
      ).map((r) => r.item);
    }
    if (post) {
      const itemId = z.object({ id }).parse(await body()).id;
      if (
        !(await db.listing.findFirst({
          where: { id: itemId, kind: type, ...published },
        }))
      )
        return missing();
      const create = { itemId, userId },
        args = { where: { userId_itemId: create }, create, update: {} };
      return med ? db.savedMedicine.upsert(args) : db.savedScheme.upsert(args);
    }
    if (method === "DELETE") {
      const where = { userId, itemId: id.parse(b) };
      return med
        ? db.savedMedicine.deleteMany({ where })
        : db.savedScheme.deleteMany({ where });
    }
    return missing();
  }
  const adminPage = url.searchParams.get("pagination") === "cursor";
  const admin = root === "admin",
    actor = admin ? (await current(true)).id : "";
  // Fetch one extra row so a full final page never links to an empty page.
  if (admin && adminPage) paging.take++;
  function pageResult<T>(rows: T[]) {
    return admin && adminPage
      ? { items: rows.slice(0, 12), hasNext: rows.length > 12 }
      : rows;
  }
  if (admin) {
    if (a === "check-openfda" && post) {
      await label("617312");
      return true;
    }
    if (a === "analytics" && get) return stats();
    if (a === "sync" && post) return sync(actor);
    if (a === "logs" && get) {
      const args = { ...paging, orderBy: { createdAt: "desc" as const } };
      return {
        audit: await db.auditLog.findMany(args),
        api: await db.apiRequestLog.findMany(args),
        sync: await db.syncLog.findMany(args),
      };
    }
    if (a === "users") {
      if (get)
        return pageResult(
          await db.userProfile.findMany({
            ...paging,
            where: { name: { contains: q, mode: "insensitive" } },
            orderBy: [{ createdAt: "desc" }, { id: "asc" }],
          }),
        );
      if (method === "PATCH" && b !== actor) {
        const data = z
          .object({ role: z.enum(["USER", "ADMIN"]), active: z.boolean() })
          .strict()
          .parse(await body());
        await db.$transaction([
          db.userProfile.update({ where: { id: id.parse(b) }, data }),
          db.auditLog.create({
            data: {
              actor,
              action: "account " + b + " " + JSON.stringify(data),
              success: true,
            },
          }),
        ]);
        return true;
      }
      throw new Failure(403, "Cannot change own access");
    }
    if (a === "import" && post)
      return write(
        await body(),
        actor,
        url.searchParams.has("preview") ? "preview" : "import",
      );
  }
  if (!process.env.DATABASE_URL)
    throw new Failure(503, "The verified catalogue is not connected yet.");
  const type = kind.parse(admin ? a : root),
    key = admin ? b : a,
    sub = admin ? c : b;
  if (!get) {
    if (!admin) throw new Failure(403, "Access denied");
    if (method === "DELETE") {
      await db.$transaction([
        db.listing.update({
          where: { id: id.parse(key), kind: type },
          data: { status: "ARCHIVED" },
        }),
        db.auditLog.create({
          data: { actor, success: true, action: "archive " + key },
        }),
      ]);
      return true;
    }
    const row = record.parse(await body());
    if (
      row.kind !== type ||
      (key && key !== row.id) ||
      ["categories", "search", "nearby", "rx"].includes(row.id)
    )
      throw new SyntaxError();
    return write(
      [row],
      actor,
      url.searchParams.has("publish") ? "publish" : "draft",
    );
  }
  const listingsDb = admin || type === "pharmacies" ? db : catalogue;
  const base = { kind: type, ...(admin ? { status } : published) };
  if (key === "categories")
    return listingsDb.listing.findMany({
      where: base,
      distinct: ["category"],
      select: { category: true },
      orderBy: { category: "asc" },
    });
  if (key && key !== "search") {
    const item = await listingsDb.listing.findFirst({
      where: { ...base, id: id.parse(key) },
      include: { source: true },
    });
    if (!item) return missing();
    const d = record.shape.details.parse(item.details);
    if (!sub) return item;
    if (sub === "prices") return d.price ? [d.price] : [];
    if (sub === "label" && type === "medicines") {
      const code = d.matchedClinicalRxcui;
      return code ? cachedLabel(code, () => label(code)) : null;
    }
    if (sub === "alternatives" && type === "medicines") {
      // An explicitly verified pair is useful in either direction. Recheck both records.
      const pairs = await listingsDb.listing.findMany({
        where: {
          ...published,
          kind: type,
          NOT: { id: item.id },
          OR: [
            { id: { in: d.alternatives }, updatedAt: { lte: item.updatedAt } },
            {
              details: { path: ["alternatives"], array_contains: [item.id] },
              updatedAt: { gte: item.updatedAt },
            },
          ],
        },
        include: { source: true },
        orderBy: { name: "asc" },
      });
      return pairs.filter((row) => {
        const other = record.shape.details.parse(row.details);
        return (
          other.form === d.form &&
          other.strength === d.strength &&
          d.ingredients.length > 0 &&
          JSON.stringify(other.ingredients) === JSON.stringify(d.ingredients)
        );
      });
    }
    return missing();
  }
  const contains = (v: string) => ({
    contains: v.replace(/[\\%_]/g, "\\$&"),
    mode: "insensitive" as const,
  });
  const lookup = (terms: string[]) =>
    listingsDb.listing.findMany({
      ...paging,
      where: {
        ...base,
        category: category || undefined,
        manufacturer: contains(manufacturer),
        region: contains(type === "schemes" ? originalLabel(region) : region),
        authority: authority || undefined,
        OR: terms.flatMap((term) => [
          { name: contains(term) },
          { generic: contains(term) },
          { region: contains(term) },
          ...(type === "schemes"
            ? [
                { category: contains(term) },
                ...(/[\u0900-\u097f\u0c80-\u0cff]/.test(term)
                  ? ["hi", "kn"].flatMap((lang) =>
                      ["name", "summary"].map((field) => ({
                        details: {
                          path: ["translations", lang, field],
                          string_contains: term,
                        },
                      })),
                    )
                  : []),
                {
                  details: {
                    path: ["summary"],
                    string_contains: term,
                    mode: "insensitive" as const,
                  },
                },
              ]
            : []),
        ]),
      },
      include: { source: true },
      orderBy: [{ name: sort }, { id: "asc" }],
    });
  const schemeAlias =
    type === "schemes" &&
    /^(?:janau?sh?adhi|janaushadi|pmbjp|जनऔषधि|ಜನಔಷಧಿ)$/i.test(
      q.replace(/[\s-]/g, ""),
    );
  const searchTerm = type === "schemes" ? originalLabel(q) : q;
  const direct = await lookup(
    schemeAlias
      ? [q, "PMBJP"]
      : searchTerm !== q && searchTerm.length <= 120
        ? [q, searchTerm]
        : [q],
  );
  if (
    admin ||
    type !== "medicines" ||
    direct.length ||
    page !== 1 ||
    !/^[a-z]{6,}$/i.test(q)
  )
    return pageResult(direct);
  const candidates = await listingsDb.listing.findMany({
    where: base,
    select: { name: true, generic: true },
    take: 2000,
    orderBy: { id: "asc" },
  });
  const names = [
    ...new Set(
      candidates
        .flatMap((row) => [row.name, row.generic])
        .filter((name) => nearName(q, name)),
    ),
  ];
  if (names.length !== 1) return [];
  return (await lookup(names))
    .filter((r) => r.generic === names[0] || r.name === names[0])
    .map((row) => ({ ...row, possibleSpelling: names[0] }));
}
async function handle(req: NextRequest) {
  const headers = { "Cache-Control": "private, no-store" };
  try {
    const data = await dispatch(req);
    if (data instanceof Response) return data;
    return Response.json({ data, asOf: new Date() }, { headers });
  } catch (e) {
    const problem =
      e instanceof Failure
        ? e
        : e instanceof SyntaxError ||
            e instanceof z.ZodError ||
            (e instanceof Error && e.name === "CsvError")
          ? new Failure(
              400,
              "Invalid request. Check fields, links and related records.",
            )
          : new Failure(
              503,
              "Service unavailable. Check configuration or try later.",
            );
    return Response.json(
      { error: problem.message },
      { status: problem.status, headers },
    );
  }
}
export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
