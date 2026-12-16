# Local upgrade inventory

Relative to the original main checkout. The four catalogue files under scripts/legacy are offline import inputs. The catch-all page and handler replace individual route files.

## Created

- `.env.example`
- `docs/API.md`
- `docs/CHANGES.md`
- `prisma/migrations/001_init/migration.sql`
- `prisma/migrations/migration_lock.toml`
- `prisma/schema.prisma`
- `scripts/import.ts`
- `scripts/legacy/indianMedicines.ts`
- `scripts/legacy/pharmacies.ts`
- `scripts/legacy/schemes.ts`
- `scripts/legacy/schemesLocalized.ts`
- `src/app/[...path]/page.tsx`
- `src/app/api/[...path]/route.ts`
- `src/app/icon.svg`
- `src/components/Account.tsx`
- `src/components/Admin.tsx`
- `src/components/Directory.tsx`
- `src/components/Frame.tsx`
- `src/components/Home.tsx`
- `src/components/api.tsx`
- `src/components/ui/card.tsx`
- `src/lib/db.ts`
- `src/services/auth.ts`
- `src/services/cache.ts`
- `src/services/catalog.ts`
- `src/services/external.ts`
- `src/services/stats.ts`
- `tests/core.test.ts`
- `tests/database.test.ts`
- `tests/layout.mjs`

## Modified

- `.gitignore`
- `README.md`
- `next.config.ts`
- `package-lock.json`
- `package.json`
- `src/app/globals.css`
- `src/app/layout.tsx`
- `src/app/page.tsx`
- `src/context/LanguageContext.tsx`
- `src/i18n/translations.ts`

## Removed or relocated

- `src/app/api/availability/route.ts`
- `src/app/api/medicines/route.ts`
- `src/app/availability/page.tsx`
- `src/app/favicon.ico`
- `src/app/medicines/page.tsx`
- `src/app/saved/page.tsx`
- `src/app/schemes/page.tsx`
- `src/components/Footer.tsx`
- `src/components/Navbar.tsx`
- `src/data/indianMedicines.ts`
- `src/data/schemes.ts`
- `src/i18n/schemesLocalized.ts`
- `src/lib/pharmacies.ts`
- `src/lib/storage.ts`

