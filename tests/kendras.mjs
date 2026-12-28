import assert from "node:assert/strict";
import { chromium } from "playwright";
const base = process.env.TEST_URL || "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 375, height: 812 },
    permissions: ["geolocation"],
    geolocation: { latitude: 12.9716, longitude: 77.5946 },
  });
  await p.goto(base + "/schemes?q=jan%20ausadhi", { waitUntil: "networkidle" });
  const scheme = p.locator('a[href^="/schemes/in-pmbjp"]');
  await scheme.click();
  await p.getByRole("link", { name: /Back to schemes/ }).click();
  await scheme.waitFor();
  assert.equal(await p.getByLabel("Scheme name").inputValue(), "jan ausadhi");
  assert.equal(await p.locator("#kendras").count(), 0);
  await p.goto(base + "/availability");
  await p.getByText("Use my location", { exact: true }).click();
  await p.getByRole("button", { name: /Jan Aushadhi/ }).click();
  const cards = p.locator(".nearby article");
  await cards.first().waitFor();
  assert.ok(
    (await cards.allInnerTexts()).every((text) => /Jan Aushadhi/i.test(text)),
  );
  assert.equal(await p.locator(".stockDemo,#kendras").count(), 0);
  console.log("Scheme alias, back navigation and nearby Kendra filter passed");
} finally {
  await browser.close();
}
