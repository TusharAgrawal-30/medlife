import { readFileSync } from "node:fs";
import { write } from "../src/services/catalog";
import { CURATED_MEDICINES } from "./legacy/indianMedicines";
import { MEDICAL_SCHEMES } from "./legacy/schemes";
import { getLocalizedScheme } from "./legacy/schemesLocalized";
import { PHARMACY_CHANNELS } from "./legacy/pharmacies";
const source = "https://github.com/Tejash-Pathak-1905/MedLife";
const legacy = [
  ...CURATED_MEDICINES.map((m) => ({
    id: "legacy-" + m.displayName.toLowerCase().replace(/\W+/g, "-"),
    kind: "medicines",
    source,
    name: m.displayName,
    generic: m.genericSalt,
    category: m.therapeuticClass,
    details: {
      summary: m.primaryUse,
      warnings: [...m.keyPrecautions, ...m.avoidIf],
    },
  })),
  ...MEDICAL_SCHEMES.map((s) => {
    function fields(lang: "en" | "hi" | "kn") {
      const t = getLocalizedScheme(s, lang);
      return {
        name: t.name,
        summary: t.plainSummary,
        eligibility: t.whoQualifies,
        benefits: t.whatsCovered,
        documents: t.requiredDocuments,
        instructions: t.howToApply,
      };
    }
    const { name, ...details } = fields("en");
    return {
      name,
      id: s.id,
      kind: "schemes",
      source: s.officialUrl,
      region: s.state,
      authority: s.authority,
      category: s.category,
      details: {
        ...details,
        application: s.officialUrl,
        translations: { hi: fields("hi"), kn: fields("kn") },
      },
    };
  }),
  ...PHARMACY_CHANNELS.map((p) => ({
    id: "channel-" + p.id,
    kind: "pharmacies",
    source: "https://" + p.domain,
    name: p.name,
    category: p.type,
  })),
];
write(
  process.argv[2] === "legacy" ? legacy : readFileSync(process.argv[2], "utf8"),
  "cli",
  process.argv.includes("--apply") ? "import" : "preview",
)
  .then(console.log)
  .catch((e) => {
    console.error(
      e.name,
      e.code,
      e.issues?.map((i: { path: string[] }) => i.path),
    );
    process.exitCode = 1;
  });
