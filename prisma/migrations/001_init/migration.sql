-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "Status" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "Kind" AS ENUM ('medicines', 'schemes', 'pharmacies');

-- CreateTable
CREATE TABLE "UserProfile" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "name" TEXT NOT NULL DEFAULT '',
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "UserProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataSource" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "url" TEXT NOT NULL,

    CONSTRAINT "DataSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Listing" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "kind" "Kind" NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "authority" TEXT NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "generic" TEXT NOT NULL,
    "details" JSONB NOT NULL,
    "status" "Status" NOT NULL DEFAULT 'DRAFT',
    "verifiedAt" TIMESTAMP(3),
    "sourceId" TEXT NOT NULL,

    CONSTRAINT "Listing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPreferences" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "language" TEXT NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "UserPreferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SearchHistory" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "query" TEXT NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "SearchHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavedMedicine" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,

    CONSTRAINT "SavedMedicine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavedScheme" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,

    CONSTRAINT "SavedScheme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MedicineCategory" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "MedicineCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Manufacturer" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "Manufacturer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActiveIngredient" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "ActiveIngredient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SchemeCategory" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "SchemeCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Medicine" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "strength" TEXT NOT NULL,
    "form" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "manufacturerId" TEXT,

    CONSTRAINT "Medicine_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HealthcareScheme" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "application" TEXT,
    "itemId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,

    CONSTRAINT "HealthcareScheme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pharmacy" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "phone" TEXT,
    "itemId" TEXT NOT NULL,

    CONSTRAINT "Pharmacy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MedicineIngredient" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "parentId" TEXT NOT NULL,
    "ingredientId" TEXT NOT NULL,

    CONSTRAINT "MedicineIngredient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MedicineAlternative" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "verifiedAt" TIMESTAMP(3) NOT NULL,
    "parentId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,

    CONSTRAINT "MedicineAlternative_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MedicinePrice" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "paise" INTEGER NOT NULL,
    "pack" TEXT NOT NULL,
    "verifiedAt" TIMESTAMP(3) NOT NULL,
    "parentId" TEXT NOT NULL,

    CONSTRAINT "MedicinePrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MedicineTranslation" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "language" TEXT NOT NULL,
    "text" JSONB NOT NULL,
    "parentId" TEXT NOT NULL,

    CONSTRAINT "MedicineTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SchemeTranslation" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "language" TEXT NOT NULL,
    "text" JSONB NOT NULL,
    "parentId" TEXT NOT NULL,

    CONSTRAINT "SchemeTranslation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SchemeEligibility" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "text" TEXT NOT NULL,
    "parentId" TEXT NOT NULL,

    CONSTRAINT "SchemeEligibility_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SchemeBenefit" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "text" TEXT NOT NULL,
    "parentId" TEXT NOT NULL,

    CONSTRAINT "SchemeBenefit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PharmacyLocation" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "address" TEXT NOT NULL,
    "parentId" TEXT NOT NULL,

    CONSTRAINT "PharmacyLocation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PharmacyInventory" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "available" BOOLEAN NOT NULL,
    "verifiedAt" TIMESTAMP(3) NOT NULL,
    "parentId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,

    CONSTRAINT "PharmacyInventory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PharmacyPrice" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "paise" INTEGER NOT NULL,
    "pack" TEXT NOT NULL,
    "verifiedAt" TIMESTAMP(3) NOT NULL,
    "parentId" TEXT NOT NULL,

    CONSTRAINT "PharmacyPrice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApiCache" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "payload" JSONB NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApiCache_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApiRequestLog" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "action" TEXT NOT NULL,
    "success" BOOLEAN NOT NULL,
    "actor" TEXT,

    CONSTRAINT "ApiRequestLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SyncLog" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "action" TEXT NOT NULL,
    "success" BOOLEAN NOT NULL,
    "actor" TEXT,

    CONSTRAINT "SyncLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "action" TEXT NOT NULL,
    "success" BOOLEAN NOT NULL,
    "actor" TEXT,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DataSource_url_key" ON "DataSource"("url");

-- CreateIndex
CREATE INDEX "Listing_kind_status_name_idx" ON "Listing"("kind", "status", "name");

-- CreateIndex
CREATE INDEX "Listing_kind_category_idx" ON "Listing"("kind", "category");

-- CreateIndex
CREATE INDEX "Listing_sourceId_idx" ON "Listing"("sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "UserPreferences_userId_key" ON "UserPreferences"("userId");

-- CreateIndex
CREATE INDEX "UserPreferences_userId_idx" ON "UserPreferences"("userId");

-- CreateIndex
CREATE INDEX "SearchHistory_userId_idx" ON "SearchHistory"("userId");

-- CreateIndex
CREATE INDEX "SavedMedicine_userId_idx" ON "SavedMedicine"("userId");

-- CreateIndex
CREATE INDEX "SavedMedicine_itemId_idx" ON "SavedMedicine"("itemId");

-- CreateIndex
CREATE UNIQUE INDEX "SavedMedicine_userId_itemId_key" ON "SavedMedicine"("userId", "itemId");

-- CreateIndex
CREATE INDEX "SavedScheme_userId_idx" ON "SavedScheme"("userId");

-- CreateIndex
CREATE INDEX "SavedScheme_itemId_idx" ON "SavedScheme"("itemId");

-- CreateIndex
CREATE UNIQUE INDEX "SavedScheme_userId_itemId_key" ON "SavedScheme"("userId", "itemId");

-- CreateIndex
CREATE UNIQUE INDEX "MedicineCategory_name_key" ON "MedicineCategory"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Manufacturer_name_key" ON "Manufacturer"("name");

-- CreateIndex
CREATE UNIQUE INDEX "ActiveIngredient_name_key" ON "ActiveIngredient"("name");

-- CreateIndex
CREATE UNIQUE INDEX "SchemeCategory_name_key" ON "SchemeCategory"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Medicine_itemId_key" ON "Medicine"("itemId");

-- CreateIndex
CREATE INDEX "Medicine_itemId_idx" ON "Medicine"("itemId");

-- CreateIndex
CREATE INDEX "Medicine_categoryId_idx" ON "Medicine"("categoryId");

-- CreateIndex
CREATE INDEX "Medicine_manufacturerId_idx" ON "Medicine"("manufacturerId");

-- CreateIndex
CREATE UNIQUE INDEX "HealthcareScheme_itemId_key" ON "HealthcareScheme"("itemId");

-- CreateIndex
CREATE INDEX "HealthcareScheme_itemId_idx" ON "HealthcareScheme"("itemId");

-- CreateIndex
CREATE INDEX "HealthcareScheme_categoryId_idx" ON "HealthcareScheme"("categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "Pharmacy_itemId_key" ON "Pharmacy"("itemId");

-- CreateIndex
CREATE INDEX "Pharmacy_itemId_idx" ON "Pharmacy"("itemId");

-- CreateIndex
CREATE INDEX "MedicineIngredient_parentId_idx" ON "MedicineIngredient"("parentId");

-- CreateIndex
CREATE INDEX "MedicineIngredient_ingredientId_idx" ON "MedicineIngredient"("ingredientId");

-- CreateIndex
CREATE UNIQUE INDEX "MedicineIngredient_parentId_ingredientId_key" ON "MedicineIngredient"("parentId", "ingredientId");

-- CreateIndex
CREATE INDEX "MedicineAlternative_parentId_idx" ON "MedicineAlternative"("parentId");

-- CreateIndex
CREATE INDEX "MedicineAlternative_targetId_idx" ON "MedicineAlternative"("targetId");

-- CreateIndex
CREATE UNIQUE INDEX "MedicineAlternative_parentId_targetId_key" ON "MedicineAlternative"("parentId", "targetId");

-- CreateIndex
CREATE INDEX "MedicinePrice_parentId_idx" ON "MedicinePrice"("parentId");

-- CreateIndex
CREATE INDEX "MedicineTranslation_parentId_idx" ON "MedicineTranslation"("parentId");

-- CreateIndex
CREATE UNIQUE INDEX "MedicineTranslation_parentId_language_key" ON "MedicineTranslation"("parentId", "language");

-- CreateIndex
CREATE INDEX "SchemeTranslation_parentId_idx" ON "SchemeTranslation"("parentId");

-- CreateIndex
CREATE UNIQUE INDEX "SchemeTranslation_parentId_language_key" ON "SchemeTranslation"("parentId", "language");

-- CreateIndex
CREATE INDEX "SchemeEligibility_parentId_idx" ON "SchemeEligibility"("parentId");

-- CreateIndex
CREATE INDEX "SchemeBenefit_parentId_idx" ON "SchemeBenefit"("parentId");

-- CreateIndex
CREATE INDEX "PharmacyLocation_parentId_idx" ON "PharmacyLocation"("parentId");

-- CreateIndex
CREATE INDEX "PharmacyInventory_parentId_idx" ON "PharmacyInventory"("parentId");

-- CreateIndex
CREATE INDEX "PharmacyInventory_productId_idx" ON "PharmacyInventory"("productId");

-- CreateIndex
CREATE UNIQUE INDEX "PharmacyInventory_parentId_productId_key" ON "PharmacyInventory"("parentId", "productId");

-- CreateIndex
CREATE INDEX "PharmacyPrice_parentId_idx" ON "PharmacyPrice"("parentId");

-- CreateIndex
CREATE INDEX "ApiRequestLog_createdAt_idx" ON "ApiRequestLog"("createdAt");

-- CreateIndex
CREATE INDEX "SyncLog_createdAt_idx" ON "SyncLog"("createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "Listing" ADD CONSTRAINT "Listing_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "DataSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserPreferences" ADD CONSTRAINT "UserPreferences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SearchHistory" ADD CONSTRAINT "SearchHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedMedicine" ADD CONSTRAINT "SavedMedicine_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedMedicine" ADD CONSTRAINT "SavedMedicine_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedScheme" ADD CONSTRAINT "SavedScheme_userId_fkey" FOREIGN KEY ("userId") REFERENCES "UserProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavedScheme" ADD CONSTRAINT "SavedScheme_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Medicine" ADD CONSTRAINT "Medicine_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Medicine" ADD CONSTRAINT "Medicine_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "MedicineCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Medicine" ADD CONSTRAINT "Medicine_manufacturerId_fkey" FOREIGN KEY ("manufacturerId") REFERENCES "Manufacturer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HealthcareScheme" ADD CONSTRAINT "HealthcareScheme_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HealthcareScheme" ADD CONSTRAINT "HealthcareScheme_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "SchemeCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pharmacy" ADD CONSTRAINT "Pharmacy_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicineIngredient" ADD CONSTRAINT "MedicineIngredient_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Medicine"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicineIngredient" ADD CONSTRAINT "MedicineIngredient_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "ActiveIngredient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicineAlternative" ADD CONSTRAINT "MedicineAlternative_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Medicine"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicineAlternative" ADD CONSTRAINT "MedicineAlternative_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicinePrice" ADD CONSTRAINT "MedicinePrice_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Medicine"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MedicineTranslation" ADD CONSTRAINT "MedicineTranslation_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Medicine"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchemeTranslation" ADD CONSTRAINT "SchemeTranslation_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "HealthcareScheme"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchemeEligibility" ADD CONSTRAINT "SchemeEligibility_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "HealthcareScheme"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SchemeBenefit" ADD CONSTRAINT "SchemeBenefit_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "HealthcareScheme"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PharmacyLocation" ADD CONSTRAINT "PharmacyLocation_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Pharmacy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PharmacyInventory" ADD CONSTRAINT "PharmacyInventory_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Pharmacy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PharmacyInventory" ADD CONSTRAINT "PharmacyInventory_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PharmacyPrice" ADD CONSTRAINT "PharmacyPrice_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "PharmacyInventory"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- All access is through the server. No direct PostgREST access, even for signed-in users.
ALTER TABLE "Listing" ADD CONSTRAINT listing_verification CHECK
  (status <> 'PUBLISHED' OR "verifiedAt" IS NOT NULL);
ALTER TABLE "MedicinePrice" ADD CONSTRAINT positive_price CHECK (paise > 0);
ALTER TABLE "PharmacyPrice" ADD CONSTRAINT positive_store_price CHECK (paise > 0);
CREATE INDEX listing_created ON "Listing" ("createdAt");
CREATE INDEX profile_created ON "UserProfile" ("createdAt");

-- Optional Supabase Auth lifecycle integration. Local PostgreSQL has no auth schema.
DO $$
BEGIN
 IF to_regclass('auth.users') IS NOT NULL THEN
   CREATE FUNCTION public.medlife_account() RETURNS trigger LANGUAGE plpgsql
   SECURITY DEFINER SET search_path = '' AS $body$
   BEGIN
     IF TG_OP = 'DELETE' THEN
       DELETE FROM public."UserProfile" WHERE id = OLD.id::text;
       RETURN OLD;
     END IF;
     INSERT INTO public."UserProfile"(id,"updatedAt") VALUES (NEW.id::text,now())
       ON CONFLICT DO NOTHING;
     RETURN NEW;
   END $body$;
   REVOKE EXECUTE ON FUNCTION public.medlife_account() FROM PUBLIC;
   CREATE TRIGGER medlife_profile AFTER INSERT OR DELETE ON auth.users
     FOR EACH ROW EXECUTE FUNCTION public.medlife_account();
 END IF;
END $$;
ALTER TABLE "UserProfile" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DataSource" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Listing" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserPreferences" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SearchHistory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SavedMedicine" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SavedScheme" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MedicineCategory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Manufacturer" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ActiveIngredient" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SchemeCategory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Medicine" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "HealthcareScheme" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Pharmacy" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MedicineIngredient" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MedicineAlternative" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MedicinePrice" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MedicineTranslation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SchemeTranslation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SchemeEligibility" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SchemeBenefit" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PharmacyLocation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PharmacyInventory" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PharmacyPrice" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ApiCache" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ApiRequestLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SyncLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;
