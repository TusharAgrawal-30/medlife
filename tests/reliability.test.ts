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
