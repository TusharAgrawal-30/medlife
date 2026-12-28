import test from "node:test";
import assert from "node:assert/strict";
import { trustedOrigin } from "../src/services/requestOrigin";
import { allowSerperRequest } from "../src/services/providerBudget";
test("preview writes accept only deployment and configured origins", () => {
  process.env.NEXT_PUBLIC_APP_URL = "https://app.example.test";
  process.env.VERCEL_ENV = "preview";
  process.env.VERCEL_URL = "medlife-preview.vercel.app";
  process.env.VERCEL_BRANCH_URL = "medlife-branch.vercel.app";
  assert.equal(trustedOrigin("https://app.example.test"), true);
  assert.equal(trustedOrigin("https://medlife-preview.vercel.app"), true);
  assert.equal(trustedOrigin("https://medlife-branch.vercel.app"), true);
  assert.equal(trustedOrigin("https://attacker.vercel.app"), false);
  assert.equal(trustedOrigin(null), false);
  process.env.VERCEL_ENV = "production";
  assert.equal(trustedOrigin("https://medlife-preview.vercel.app"), true);
  assert.equal(trustedOrigin("https://medlife-branch.vercel.app"), false);
});
test("optional paid provider fails closed without shared counter in production", async () => {
  delete process.env.DATABASE_URL;
  process.env.VERCEL = "1";
  process.env.SERPER_DAILY_LIMIT = "250";
  assert.equal(await allowSerperRequest(), false);
  process.env.SERPER_DAILY_LIMIT = "0";
  assert.equal(await allowSerperRequest(), false);
});

import { ingredientMatches } from "../src/services/scan";
test("generic tablet headings require an exact directory strength and unit", () => {
  const labels = new Set([
    "ingredient:paracetamol 500mg",
    "ingredient:paracetamol 650mg",
  ]);
  const scan = (...lines: string[]) =>
    ingredientMatches(
      lines.map((line) => ({
        words: line.split(" ").map((text) => ({ text, confidence: 92 })),
      })),
      labels,
    );
  const heading = "Paracetamol Tablets IP 500mg";
  assert.deepEqual(scan(heading, "Dosage 500 mg to 1000 mg", heading), [
    "Paracetamol 500",
  ]);
  assert.deepEqual(scan("Paracetamol Tablet I.P. 500 mg"), ["Paracetamol 500"]);
  for (const text of [
    "Paracetamol Tablets IP 500",
    "Paracetamol Tablets 500 mcg",
    "Paracetamol Tablets 500 units",
    "Paracetamol Tablets IP 5000mg",
    "Paracetamol Tablets 500 tablets",
    "Ibuprofen + " + heading,
    heading + " SR",
    heading + "/5ml",
  ])
    assert.deepEqual(scan(text), []);
  assert.deepEqual(scan(heading, "Paracetamol Tablets 650mg"), []);
  assert.deepEqual(scan(heading, "Sustained release"), []);
});
