import { db, published } from "../lib/db";
export async function personal(userId: string) {
  const where = { userId, item: published },
    include = { item: { select: { id: true, name: true, kind: true } } },
    orderBy = { createdAt: "desc" as const };
  const [medicines, schemes, m, s] = await Promise.all([
    db.savedMedicine.count({ where }),
    db.savedScheme.count({ where }),
    db.savedMedicine.findMany({ where, include, orderBy, take: 5 }),
    db.savedScheme.findMany({ where, include, orderBy, take: 5 }),
  ]);
  return {
    medicines,
    schemes,
    recent: [...m, ...s]
      .sort((a, b) => +b.createdAt - +a.createdAt)
      .slice(0, 5),
  };
}
export async function stats() {
  const [
    services,
    publishedSchemes,
    users,
    medicines,
    schemes,
    pharmacies,
    live,
    pending,
    failures,
    logs,
    trend,
  ] = await Promise.all([
    Promise.all(
      [
        "Serper",
        "myScheme discovery",
        "Google Maps",
        "data.gov.in",
        "RxNorm",
        "openFDA",
      ].map(async (action) => ({
        action,
        last: await db.apiRequestLog.findFirst({
          where: { action },
          orderBy: { createdAt: "desc" },
          select: { createdAt: true, success: true },
        }),
      })),
    ),
    db.listing.count({ where: { kind: "schemes", ...published } }),
    db.userProfile.count(),
    db.listing.count({ where: { kind: "medicines" } }),
    db.listing.count({ where: { kind: "schemes" } }),
    db.listing.count({ where: { kind: "pharmacies" } }),
    db.listing.count({ where: { kind: "medicines", ...published } }),
    db.listing.count({ where: { status: "DRAFT" } }),
    db.apiRequestLog.count({ where: { success: false } }),
    db.syncLog.findMany({ take: 8, orderBy: { createdAt: "desc" } }),
    db.$queryRaw`SELECT to_char(bucket,'MM-DD') AS "day",
 (select count(*)::int from "UserProfile" where "createdAt">=bucket AND "createdAt"<bucket+interval '1 day') users,
 (select count(*)::int from "Listing" where "createdAt">=bucket AND "createdAt"<bucket+interval '1 day' and kind='medicines') medicines,
 (select count(*)::int from "Listing" where "createdAt">=bucket AND "createdAt"<bucket+interval '1 day' and kind='schemes') schemes,
 (select count(*)::int from "ApiRequestLog" where "createdAt">=bucket AND "createdAt"<bucket+interval '1 day' and success) requests,
 (select count(*)::int from "ApiRequestLog" where "createdAt">=bucket AND "createdAt"<bucket+interval '1 day' and not success) failures,
 (select count(*)::int from "SyncLog" where "createdAt">=bucket AND "createdAt"<bucket+interval '1 day') syncs
 FROM generate_series(current_date-13,current_date,'1 day') AS dates(bucket) order by bucket`,
  ]);
  return {
    services,
    failureHistory: await db.apiRequestLog.groupBy({
      by: ["action"],
      where: { success: false },
      _count: { _all: true },
      _max: { createdAt: true },
    }),
    counts: {
      publishedSchemes,
      users,
      medicines,
      schemes,
      pharmacies,
      live,
      pending,
      failures,
    },
    logs,
    trend,
    configured: [
      "SERPER_API_KEY",
      "GOOGLE_MAPS_API_KEY",
      "OPENFDA_API_KEY",
      "DATA_GOV_API_KEY",
      "DATA_GOV_RESOURCE",
      "CRON_SECRET",
    ].map((name) => ({ name, ready: Boolean(process.env[name]?.trim()) })),
  };
}
