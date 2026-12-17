import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  const base = process.env.TEST_URL || "http://localhost:3013";
  await page.goto(base + "/medicines?q=Allegra");
  const card = page
    .locator("article")
    .filter({
      has: page.getByRole("link", { name: "Allegra 120", exact: true }),
    })
    .first();
  await card.getByText("View details", { exact: false }).click();
  await page
    .locator(".medicineProfile")
    .getByText("Sanofi India Ltd")
    .waitFor();
  assert.equal(new URL(page.url()).origin, base);
  const shops = page.locator(".shopGrid a");
  assert.equal(await shops.count(), 4);
  for (const link of await shops.all()) {
    assert.equal(await link.getAttribute("target"), "_blank");
    const url = new URL(await link.getAttribute("href"));
    if (url.search) assert.match(url.searchParams.get("name"), /Allegra 120/);
  }
  const source = page.getByRole("link", { name: /Open full page on Tata 1mg/ });
  assert.equal(await source.getAttribute("target"), "_blank");
  assert.ok((await page.locator(".medicineProfile li").count()) > 0);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  console.log(
    "Allegra details, company, comparisons, external reference and mobile width passed",
  );
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [],
        speak: (u) => {
          window.spoken = u.text;
        },
        cancel: () => {},
      },
    });
  });
  await page.goto(base + "/schemes");
  await page
    .getByRole("button", { name: "Listen", exact: true })
    .first()
    .click();
  assert.ok(await page.evaluate(() => window.spoken?.length > 5));
  console.log("Speech fallback passed with simulated empty voice list");
} finally {
  await browser.close();
}
