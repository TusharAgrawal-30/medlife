# MedLife HTTP API

All paths below start with /api. JSON success responses contain data and an ISO asOf response timestamp. Failure responses contain error. Status codes include 400 invalid input, 401 missing session, 403 forbidden, 404 missing record, 413 oversized input, 429 rate limit and 503 unavailable. Responses are private and uncached. Send application/json and the configured Origin on mutations, including DELETE. Browser sessions use HTTP-only cookies. Use the UI or a same-origin client.

## Public reads

| Method and path | Purpose |
| --- | --- |
| GET /medicines, /medicines/search?q=, /schemes, /pharmacies | Reviewed catalogue lists. Search requires a nonempty term on /medicines/search. |
| GET /{kind}/categories | Distinct categories |
| GET /{kind}/{id} | Detail snapshot including source and verification date |
| GET /medicines/{id}/alternatives | Reviewed records that have not changed since comparison review |
| GET /medicines/{id}/prices | Current reviewed pack price, if recorded |
| GET /medicines/{id}/label | Matched US label, cached for up to one hour |
| GET /medicines/rx?q= | RxNorm concepts |
| GET /availability?q= | Serper product discovery |
| GET /pharmacies/nearby?q= | Google Places city or PIN search |
| POST /pharmacies/nearby | Numeric latitude and longitude after permission |

Kind means medicines, schemes or pharmacies. Catalogue parameters include q (name, generic or region), category, manufacturer, region, authority, sort (asc or desc) and page (1–5000, 12 results per page). Location searches on local records use region. Populate it with city and PIN for pharmacies. Source details are returned in source.url. Timestamps on prices and inventory represent provider observations. The response timestamp is not a verification time.

## Accounts

| Method and path | Body or result |
| --- | --- |
| POST /auth/register, /auth/login | email and password |
| POST /auth/confirm | token_hash and type (email or recovery) |
| POST /auth/forgot | email |
| POST /auth/reset | password, requires session |
| POST /auth/logout | empty object |
| GET, PATCH /user/profile | Current profile, PATCH accepts name only |
| GET, PATCH /user/preferences | Current preference, PATCH accepts language (en, hi, kn) |
| GET, POST /saved/medicines, /saved/schemes | Paginated saves or add by catalogue id |
| DELETE /saved/medicines/{id}, /saved/schemes/{id} | Remove by catalogue ID for this session only |
| GET /dashboard/stats, /dashboard/activity, /dashboard/analytics | Same personal summary with counts and five latest saves |

## Administration

| Method and path | Operation |
| --- | --- |
| GET /admin/{kind}, /admin/{kind}/{id} | Include unpublished records. Optional status DRAFT, PUBLISHED or ARCHIVED |
| POST /admin/{kind}, PATCH /admin/{kind}/{id} | Full record upsert, defaults to draft. Add ?publish after verification |
| DELETE /admin/{kind}/{id} | Archive |
| GET /admin/users | Paginated profiles. q filters display name |
| PATCH /admin/users/{id} | role USER or ADMIN and boolean active |
| POST /admin/import | JSON array or JSON-encoded CSV string. Add ?preview for validation |
| POST /admin/sync | Run configured data.gov.in import |
| GET /admin/logs | Audit, provider and synchronization entries by page |
| GET /admin/analytics | Counts, configured flags, recent sync and daily series |
| GET /cron | Scheduler only. Authorization header must equal Bearer followed by one space and CRON_SECRET |

## Record format

The authoritative validator is [catalog.ts](../src/services/catalog.ts). Supply an array of 1–100 records or a CSV with exactly the corresponding headers. Quote JSON in the details column using CSV escaping. HTTP bodies are limited to 500,000 characters. Stable IDs are global, 1–96 letters, numbers, underscores or hyphens. Avoid reserved IDs categories, search, rx and nearby. The last duplicate within one batch wins. Existing IDs are skipped on import. Explicit admin edits replace a complete snapshot and rebuild related rows. Any validation error aborts the batch.

| Field | Meaning |
| --- | --- |
| id, kind, name, category, source | Required strings. Source is a full HTTPS URL |
| region, authority, manufacturer, generic | Optional strings. Use Central Govt or State Govt for the authority filter |
| details.summary | Text |
| details.translations | Object keyed by hi or kn with name and summary, optional eligibility, benefits, documents and instructions |
| details.strength, form, ingredients | Publication requires these and generic for medicines. Ingredients is an ordered string array. Include complete formulation and release characteristics |
| details.warnings, alternatives | String arrays. Alternatives hold existing published IDs. Publish targets first. Match exact ingredients, strength and form and verify clinical relevance manually |
| details.matchedClinicalRxcui | Optional digits. Set only after confirming the exact ingredient, strength, route, release and formulation in RxNorm. Never infer from a brand name |
| details.price | Integer paise, nonempty pack and ISO UTC verifiedAt. Price differences require equal pack and observation date |
| details.eligibility, benefits, documents | String arrays |
| details.instructions, application | Text and HTTPS application link. Scheme sources and applications require gov.in or nic.in domains |
| details.address, phone, hours | Pharmacy strings |
| details.inventory | Authorized pharmacy array of productId, boolean available, ISO UTC verifiedAt and optional price. Requires details.authorizedInventory set to true |

The administrator is responsible for source authorization. Store a source that substantiates the complete record. Do not use unconfirmed search results as inventory or extrapolate prices between pack sizes.
