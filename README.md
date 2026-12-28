# MedLife

MedLife helps people in India explore reviewed medicines, compare matching formulations, check public benefit criteria and find pharmacies. Public directories work without login. An account adds private bookmarks, a dashboard and preferences. Administrators review source records before publication.

**Medical disclaimer.** Information is educational. Consult a qualified doctor or pharmacist before changing treatment. An official authority decides scheme eligibility. Confirm stock and price with the pharmacy.

## Run locally

Use Node 22.23 or a compatible newer LTS and npm. Run these commands from the repo root. Copy the environment template only on first setup.

```sh
npm ci
cp -n .env.example .env
npm run dev
```

Open [localhost](http://localhost:3000). The shell can run with empty credentials. Disconnected directories and account services report unavailability. To enable them, configure the environment below, migrate a **development** project and restart the server. Prisma CLI and the import command read .env. Keep the same values for Next.js and avoid conflicting overrides.

## Supabase and API credentials

| Variable | Obtain and configure |
| --- | --- |
| DATABASE_URL | Create a dedicated [Supabase](https://supabase.com/dashboard) project. In Connect copy the transaction pooler PostgreSQL URL, usually port 6543. Use its project-qualified user, encode the database password and append `?pgbouncer=true&connection_limit=1&sslmode=require` with the appropriate query separator. |
| DIRECT_URL | Copy the direct PostgreSQL connection on port 5432 for migrations. Use the session pooler if the host cannot reach IPv6. Enable TLS. Keep both database URLs server-only. |
| NEXT_PUBLIC_SUPABASE_URL | Project URL from the project's Connect panel. |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Copy the publishable key from project API keys. No service-role key is used. |
| NEXT_PUBLIC_APP_URL | Exact browser origin without a trailing slash, e.g. `http://localhost:3000`. Writes enforce this origin. Use HTTPS in production. |
| OPENFDA_API_KEY | Optional. Request a key through [openFDA authentication](https://open.fda.gov/apis/authentication/) and copy the issued key. |
| SERPER_API_KEY | Create a [Serper](https://serper.dev/) account and copy the dashboard API key for product discovery. |
| DATA_GOV_API_KEY | Request access through [data.gov.in](https://www.data.gov.in/), then generate a key in the account dashboard. |
| DATA_GOV_RESOURCE | UUID of an authorized API-enabled dataset. Sync accepts only the MedLife import shape. Leave unset until a compatible dataset or a reviewed field mapping is available. |
| CRON_SECRET | Generate a dedicated secret with `openssl rand -hex 32`. Required only for scheduled sync. |

[NIH RxNorm](https://lhncbc.nlm.nih.gov/RxNav/APIs/) uses no key. It returns US concepts, including clinical and branded drugs. Indian brand coverage varies. [openFDA](https://open.fda.gov/apis/drug/label/) is queried only for a reviewer-confirmed clinical RxCUI. Labels with ambiguous codes are withheld. Results from Serper are listings only. Nearby search runs on the server using local files. GPS coordinates are never stored in the database.

### Database and first administrator

```sh
npx prisma validate
npx prisma generate
npx prisma migrate deploy
```

The initial migration creates 28 tables. Listing holds the common searchable fields, source, status, verification time and validated detail snapshot. The transactional writer also maintains normalized medicine, scheme and pharmacy relationships, translations, inventory and prices. UserProfile owns preferences and saved rows. The remaining tables cover sources, API cache and operational logs. SearchHistory is unused. No search history or trending profiles are collected.

All application tables enable RLS with implicit deny for direct browser access. Prisma runs as a trusted server role that needs access to these tables. Every private handler checks the Supabase user and local role/status. Never expose that database connection to the browser. On Supabase, a migration trigger creates and removes profiles with auth accounts. Existing accounts get a profile at first authenticated access. Use a dedicated project and review trigger privileges before applying.

1. Enable email/password and email confirmation in Supabase Authentication. Set Site URL to the app origin and allow the reset URL ending in /reset. Configure SMTP for real delivery.
2. The default Supabase templates work with the site URL and /reset redirect above. Open email links in the same browser that started the request so the server can exchange the code using the PKCE cookie. If using custom SMTP and custom templates, set the confirmation email link to `{{ .SiteURL }}/confirm#token_hash={{ .TokenHash }}&type=email` and the password recovery link to `{{ .SiteURL }}/confirm#token_hash={{ .TokenHash }}&type=recovery`. Keep the fragment intact. The confirmation page exchanges it after a user click. Disable email link rewriting that breaks fragments.
3. Register at /register with at least ten password characters. Verify the address, sign in at /login and visit /dashboard. Verify the intended operator's UUID and confirmed address in Supabase Auth. Run this once in the trusted SQL editor after substituting the UUID. Check that exactly one profile was returned.

```sql
UPDATE public."UserProfile" p SET role = 'ADMIN', "updatedAt" = now()
FROM auth.users u
WHERE p.id = u.id::text AND u.id = '<verified UUID>'::uuid
  AND u.email_confirmed_at IS NOT NULL AND p.active
RETURNING p.id, p.role;
```

Refresh /admin. Only an active administrator can edit other profiles. Administrators cannot change their own role or suspension through the API. Account credentials remain managed by Supabase.

## Data workflow

```sh
npm run import -- legacy
npm run import -- legacy --apply
npm run import -- ./approved.json
npm run import -- ./approved.csv --apply
```

Without --apply the CLI validates only. The legacy dataset provides 25 **draft candidates** including online pharmacy channels. Review grouped brands individually. Legacy estimates, therapeutic substitutions and claims about inventory are excluded. Browser saves are not uploaded. Use /admin to preview batches, inspect sources, edit JSON or common fields, save drafts, verify and publish or archive. See [import contract and endpoints](docs/API.md).

Use permitted exports from [PMBI](https://janaushadhi.gov.in/), [myScheme](https://www.myscheme.gov.in/), [NHA](https://www.nha.gov.in/) or [MoHFW](https://www.mohfw.gov.in/) and authorized pharmacy feeds. Map the source fields before import. Do not scrape, assume a product listing is stock or publish legacy claims without independent review. No verified data feed ships with this repository.

## Implementation and checks

Next.js 16 App Router, React 19, TypeScript and Tailwind 4. The layout adapts [shadcn dashboard-01](https://ui.shadcn.com/blocks/dashboard-01) with a local Card component, custom sidebar, Lucide icons and Geist. React Hook Form and Sonner handle account input and feedback. TanStack Table and Recharts render administrative data. The catch-all route dispatches to Zod-validated services, Prisma 6 and Supabase SSR cookies. See [file inventory](docs/CHANGES.md).

```sh
npm run typecheck
npm run lint
npm test
npm run test:db
npm run build
npm start
# In another terminal with Chrome installed
npm run layout
```

The database test uses an ephemeral PGlite instance on 127.0.0.1 port 35439. Leave the port free. Layout checks use TEST_URL (default localhost port 3000). The automated suite does not require real account credentials.

## Deployment checklist

- [ ] Use a separate staging project. Set environment variables per Vercel environment and check the exact origin and email links. Install with npm ci and build with npm run build. Use the Node runtime.
- [ ] Back up the database and review the SQL. Run migrations in an approved release job with DIRECT_URL. Keep migrations out of preview builds.
- [ ] Test registration, confirmation, recovery, sign out, expiry, two-account isolation, suspension and admin controls on staging. Verify anonymous PostgREST access is denied.
- [ ] Review each dataset and clinical mapping with a qualified reviewer. Confirm provider credentials, attribution and billing before enabling public traffic.
- [ ] Optionally configure Vercel Cron with path /api/cron and a UTC schedule after validating the dataset. Set CRON_SECRET on the deployment. For other schedulers send the secret as a Bearer token. Check sync logs.
- [ ] Apply a distributed rate limit at the trusted edge, redact query strings in hosting logs, review consent and retention, monitor failures, test restores and review dependencies before launch.

## Current limits

The general API limiter is process-scoped; paid Serper calls also use a shared daily database counter (`SERPER_DAILY_LIMIT`, default 250; zero disables calls). Paid calls fail closed if the shared counter is unavailable on a deployment. Search terms can appear in browser URLs and infrastructure logs. Public medicine searches also query RxNorm after three characters. Pharmacy cards link to OpenStreetMap. Inventory is marked unknown after one hour. Data.gov sync reads up to 100 records and skips existing IDs. Price corrections require explicit review. There is no automatic PMBI feed, clinical matching engine, personalized eligibility decision or live stock contract. Hindi and Kannada cover directory navigation, selected labels and imported translations. Other screens include English. The UI supports a theme toggle during the current page session. ESLint 9 matches the installed Next plugins' peer ranges but is deprecated. Recheck support before release.

### Indian catalogue
Run `npm run india` for validation. On a reviewed development database use `npm run india -- --apply` to publish missing source-linked entries. Existing IDs are skipped. Recheck labels and programme rules before release. Near matches are suggestions only. The search considers up to 2,000 published names for spelling corrections.

For local demos during a database outage, run `npm run reference` in a second terminal and start Next with `MEDLIFE_REFERENCE=local npm start`. This disposable loopback database is only for public medicine and scheme lookups. Profiles, saves and administration still require hosted PostgreSQL. Use on a trusted development computer only.

### Indian medicines and schemes

Run `npm run sync:india` with the migrated database configured in .env. The command checks DIRECT_URL then DATABASE_URL before writing. It requires Python 3 and curl, downloads the [Indian Pharmaceutical Products dataset by rishgeeky](https://www.kaggle.com/datasets/rishgeeky/indian-pharmaceutical-products) through Kaggle's API, adds missing curated entries and replaces only the Indian product cache. Existing editorial decisions are preserved. Use `-- --cached` to reuse a local download. Refresh before the 90-day database cache expiry and restart the server after refreshing.

For offline development, run `npm run products` once, then `npm run reference`. In another terminal run `MEDLIFE_REFERENCE=local npm run dev`. Accounts and admin operations still require Supabase. Run `node tests/products.mjs` against the running app with Chrome installed.

The directory is a snapshot. It excludes records marked discontinued and shows unreviewed ingredient text separately from reviewed comparisons. It does not establish availability, equivalence or current prescribing information. Category filters apply only to reviewed listings.

### Jan Aushadhi Kendras

The build fetches the [community Kendra directory](https://github.com/kunal7236/kendra-data-engine). It retains outlet codes, addresses and coordinates and excludes contact names and phone columns. Refresh by rebuilding. The browser computes straight-line distance without sending the user's coordinates to MedLife. Records without usable coordinates remain searchable by text. Confirm locations through the [PMBI locator](https://www.janaushadhi.gov.in/locate-kendra). Run `node tests/kendras.mjs` to test location, PIN and scheme search with simulated coordinates.

For Vercel, use the pooled DATABASE_URL as a production secret and set NEXT_PUBLIC_APP_URL to the production origin without a trailing slash. Add the production auth callback and password reset URLs to Supabase Auth redirect settings.

### Catalogue releases and service checks

- Run `npm run india -- --apply --records-only` to insert missing source-linked records without replacing the Indian product cache. Existing IDs, including drafts and archived records, stay untouched. On Vercel a single production deployment can opt in with `--build-env MEDLIFE_SEED_RELEASE=coverage-v1`. Leave this unset for routine builds.
- The comparisons directory lists all eligible tablet records in the snapshot. Reviewed links on a detail page require a published pair, matching formulation fields and a current verification. An automatic ingredient match alone does not establish interchangeability.
- A server-only `SERPER_API_KEY` powers pharmacy listings and an optional search of myScheme pages. In Vercel, save it as a sensitive Production variable and redeploy. Use the admin service history to distinguish configuration from successful provider requests. Government directory results link out to the source and never enter the reviewed catalogue automatically.
- The stock demo uses `src/data/demo-inventory.ts`. It has fictional outlets and browser-only quantities. A reset or reload restores sample values. No sale or order is submitted.
- Detail pages use the browser Translator API for scheme guidance and a pharmacist enquiry. Available languages depend on the browser and installed models. The original text stays visible.
- Run `TEST_URL=http://127.0.0.1:3199 node tests/upgrades.mjs` against the local reference build for demo inventory, password mismatch, translation with a test model, and cross-record checks.

### Nearby pharmacy data

The API searches local snapshots within 5 km, sorted by straight-line distance. No Google key, external geocoder, or per-search provider call is required. City names use GeoNames coordinates. PIN searches estimate a centre from geotagged matches (median latitude and longitude), falling back to GeoNames postal data. Coverage, hours and positions can be incomplete or outdated. A listing does not establish stock.

- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. The derived database in [data/pharmacies.json](data/pharmacies.json) is available under the same licence. Refresh with `node scripts/pharmacies.mjs` using a single India Overpass query or supply a saved Overpass JSON path.
- [GeoNames](https://www.geonames.org/), CC BY 4.0. Rebuild the alias and median PIN index with `python3 scripts/locations.py cities5000.zip IN.zip` using [cities](https://download.geonames.org/export/dump/cities5000.zip) and [postal data](https://download.geonames.org/export/zip/IN.zip).
- The existing Jan Aushadhi directory is generated by `node scripts/kendras.mjs` before builds. Run this once before unit tests on a fresh checkout.

The availability page maps all matching outlets with Leaflet and clustered pins, with 20 cards per list page. OpenStreetMap receives tile requests for the viewport with an origin-only referrer. Directions send the GPS start and selected pharmacy to the public FOSSGIS OSRM service on demand. MedLife displays the road geometry, distance, walking, cycling and driving estimates and steps inline. No live traffic or background tracking. For public tile usage limits see https://operations.osmfoundation.org/policies/tiles/.

Serper Maps supplements the OpenStreetMap and Jan Aushadhi directories with five searches per uncached area plus three street and shop searches near Pattanagere. These use Serper credits and a centre rounded to three decimal places. Distance filters use straight-line distances from the original search point. Results are cached per area for 30 minutes in process memory. All Serper endpoints share the daily budget; review the provider account budget before public launch. Existing local results remain available if the provider cap is reached. The directory still works without a key.

### Reproducible Kendra directory and browser checks

The Kendra importer defaults to the exact upstream commit and source date in `data/kendras-source.json`. To refresh, review a newer upstream commit and set the full `KENDRA_SOURCE_REF` and `KENDRA_SOURCE_DATE` before running `npm run refresh:kendras`; update the tracked pins after review. The generated metadata distinguishes an upstream snapshot date from build time. It is not a live government directory.

For a disconnected demo, while online run the importer and copy the filtered `public/kendras.json` and `public/kendras-meta.json` to a local folder. Start the local reference server (`npm run reference`) after installing dependencies and caching the product index, then set `KENDRA_SNAPSHOT=/absolute/path/kendras.json KENDRA_SNAPSHOT_META=/absolute/path/kendras-meta.json MEDLIFE_REFERENCE=local npm run dev`. The `KENDRA_CSV` override also accepts a reviewed local CSV. An existing valid snapshot remains usable for local development if the network is unavailable. The source snapshot is not real-time stock or hours.

Run `npm test` and `npm run test:db` locally. Run `TEST_URL=https://your-preview.vercel.app npm run test:browser` against an approved public or staging deployment using synthetic fixtures. Real phone hardware and provider availability still need manual checks.
