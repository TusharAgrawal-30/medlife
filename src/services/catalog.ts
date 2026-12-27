import { z } from "zod";
import { parse } from "csv-parse/sync";
import { db, published } from "../lib/db";
import { https } from "./external";
export const kind = z.enum(["medicines", "schemes", "pharmacies"]);
export const id = z.string().regex(/^[\w-]{1,96}$/);
const text = z.string().trim().max(5000),
  list = z.array(text.min(1)).max(100);
const price = z.object({
  paise: z.int().positive().max(2147483647),
  pack: text.min(1),
  verifiedAt: z.iso.datetime(),
});
const translated = z.object({
  name: text.min(1),
  summary: text,
  eligibility: list.optional(),
  benefits: list.optional(),
  documents: list.optional(),
  instructions: text.optional(),
});
export const record = z
  .object({
    id,
    kind,
    name: text.min(1),
    source: https,
    category: text.min(1),
    region: text.default(""),
    authority: text.default(""),
    manufacturer: text.default(""),
    generic: text.default(""),
    details: z
      .object({
        summary: text.default(""),
        strength: text.default(""),
        form: text.default(""),
        ingredients: list.default([]),
        warnings: list.default([]),
        alternatives: z.array(id).default([]),
        price: price.optional(),
        matchedClinicalRxcui: z.string().regex(/^\d+$/).optional(),
        eligibility: list.default([]),
        benefits: list.default([]),
        documents: list.default([]),
        instructions: text.optional(),
        application: https.optional(),
        address: text.optional(),
        phone: text.optional(),
        hours: text.optional(),
        translations: z
          .partialRecord(z.enum(["hi", "kn"]), translated)
          .optional(),
        authorizedInventory: z.literal(true).optional(),
        inventory: z
          .array(
            z.object({
              productId: id,
              available: z.boolean(),
              verifiedAt: z.iso.datetime(),
              price: price.optional(),
            }),
          )
          .default([]),
      })
      .strict()
      .default({
        summary: "",
        strength: "",
        form: "",
        ingredients: [],
        warnings: [],
        alternatives: [],
        eligibility: [],
        benefits: [],
        documents: [],
        inventory: [],
      }),
  })
  .strict();
export function batch(input: unknown) {
  const rows =
    typeof input === "string"
      ? input.trimStart().startsWith("[")
        ? JSON.parse(input)
        : parse(input, {
            columns: true,
            skip_empty_lines: true,
            cast: (v, c) => (c.column === "details" ? JSON.parse(v) : v),
          })
      : input;
  return [
    ...new Map(
      z
        .array(record)
        .min(1)
        .max(100)
        .parse(rows)
        .map((r) => [r.id, r]),
    ).values(),
  ];
}
export async function write(
  input: unknown,
  actor: string,
  mode: "import" | "draft" | "publish" | "preview" | "seed",
) {
  const rows = batch(input);
  if (mode === "preview") return { validated: rows.length };
  return db.$transaction(
    async (tx) => {
      let changed = 0;
      for (const { id, kind, source, details: d, ...fields } of rows) {
        const old = await tx.listing.findUnique({ where: { id } });
        if (old && (mode === "import" || mode === "seed")) continue;
        if (old && old.kind !== kind) throw new SyntaxError();
        const live = mode === "publish" || mode === "seed",
          now = new Date();
        if (live) {
          if (
            (kind !== "pharmacies" && d.inventory.length) ||
            (kind !== "medicines" &&
              (d.alternatives.length || d.matchedClinicalRxcui)) ||
            (kind !== "schemes" && d.application)
          )
            throw new SyntaxError();
          if (
            kind === "pharmacies" &&
            d.inventory.length &&
            !d.authorizedInventory
          )
            throw new SyntaxError();
          if (
            kind === "schemes" &&
            [source, d.application ?? source].some(
              (url) => !/(^|\.)(gov|nic)\.in$/.test(new URL(url).hostname),
            )
          )
            throw new SyntaxError();
          if (
            kind === "medicines" &&
            (!fields.generic || !d.form || !d.strength || !d.ingredients.length)
          )
            throw new SyntaxError();
          if (
            d.inventory.some((i) => new Date(i.verifiedAt) > now) ||
            [d.price, ...d.inventory.map((i) => i.price)].some(
              (p) => p && new Date(p.verifiedAt) > now,
            )
          )
            throw new SyntaxError();
          for (const target of [
            ...d.alternatives,
            ...d.inventory.map((i) => i.productId),
          ]) {
            const other = await tx.listing.findFirst({
              where: { id: target, kind: "medicines", ...published },
            });
            if (!other || target === id) throw new SyntaxError();
            if (d.alternatives.includes(target)) {
              const match = record.shape.details.parse(other.details);
              if (
                match.form !== d.form ||
                match.strength !== d.strength ||
                JSON.stringify(match.ingredients) !==
                  JSON.stringify(d.ingredients)
              )
                throw new SyntaxError();
            }
          }
        }
        const data = {
          ...fields,
          kind,
          details: JSON.parse(JSON.stringify(d)),
          source: {
            connectOrCreate: {
              where: { url: source },
              create: { url: source },
            },
          },
          status: live ? ("PUBLISHED" as const) : ("DRAFT" as const),
          verifiedAt: live ? now : null,
        };
        if (mode === "seed") await tx.listing.create({ data: { id, ...data } });
        else
          await tx.listing.upsert({
            where: { id },
            create: { id, ...data },
            update: data,
          });
        const where = { itemId: id },
          named = (name: string) => ({
            connectOrCreate: { where: { name }, create: { name } },
          });
        const translations = {
          create: Object.entries(d.translations ?? {}).map(
            ([language, value]) => ({
              language,
              text: JSON.parse(JSON.stringify(value)),
            }),
          ),
        };
        if (kind === "medicines") {
          await tx.medicine.deleteMany({ where });
          await tx.medicine.create({
            data: {
              item: { connect: { id } },
              strength: d.strength,
              form: d.form,
              category: named(fields.category),
              manufacturer: fields.manufacturer
                ? named(fields.manufacturer)
                : undefined,
              medicineingredient: {
                create: [...new Set(d.ingredients)].map((name) => ({
                  ingredient: named(name),
                })),
              },
              medicinetranslation: translations,
              medicinealternative: {
                create: live
                  ? d.alternatives.map((targetId) => ({
                      targetId,
                      verifiedAt: now,
                    }))
                  : [],
              },
              medicineprice: { create: live && d.price ? [d.price] : [] },
            },
          });
        } else if (kind === "schemes") {
          await tx.healthcareScheme.deleteMany({ where });
          await tx.healthcareScheme.create({
            data: {
              item: { connect: { id } },
              application: d.application,
              category: named(fields.category),
              schemetranslation: translations,
              schemebenefit: { create: d.benefits.map((text) => ({ text })) },
              schemeeligibility: {
                create: d.eligibility.map((text) => ({ text })),
              },
            },
          });
        } else {
          await tx.pharmacy.deleteMany({ where });
          await tx.pharmacy.create({
            data: {
              itemId: id,
              phone: d.phone,
              pharmacylocation: {
                create: d.address ? [{ address: d.address }] : [],
              },
              pharmacyinventory: {
                create: live
                  ? d.inventory.map(({ price, ...i }) => ({
                      ...i,
                      pharmacyprice: { create: price ? [price] : [] },
                    }))
                  : [],
              },
            },
          });
        }
        changed++;
      }
      await tx.auditLog.create({
        data: {
          actor,
          action: mode + " " + rows.map((r) => r.id).join(","),
          success: true,
        },
      });
      return { changed, skipped: rows.length - changed };
    },
    { timeout: actor === "cli" ? 240000 : 30000 },
  );
}
