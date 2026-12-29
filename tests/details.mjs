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
      has: page.getByRole("heading", {
        name: "Allegra 120mg Tablet",
        exact: true,
      }),
    })
    .first();
  await card.getByText("View details", { exact: false }).click();
  await page
    .locator(".medicineProfile")
    .getByText("Sanofi India Ltd")
    .waitFor();
  assert.equal(new URL(page.url()).origin, base);
  const shops = page.locator(".shopGrid button");
  assert.equal(await shops.count(), 4);
  assert.match(
    await page.locator(".shopLinks strong").first().innerText(),
    /Allegra 120/,
  );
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
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Previous", exact: true }).waitFor();
  const secondPage = page.locator('.directoryCards a[href*="page=2"]').first();
  const title = await secondPage.innerText();
  await secondPage.click();
  await page.getByRole("link", { name: /Back to schemes/ }).click();
  await secondPage.waitFor();
  assert.equal(await secondPage.innerText(), title);
  await page.locator(".filters summary").click();
  await page.getByLabel("Sort", { exact: true }).selectOption("desc");
  await page.getByLabel("Scheme name").fill("mental");
  await page.locator("form.search button").click();
  await page.locator('a[href^="/schemes/in-telemanas?"]').click();
  await page.getByRole("link", { name: /Back to schemes/ }).click();
  await page.locator('a[href^="/schemes/in-telemanas?"]').waitFor();
  assert.equal(await page.getByLabel("Scheme name").inputValue(), "mental");
  assert.equal(
    await page.getByLabel("Sort", { exact: true }).inputValue(),
    "desc",
  );
  assert.equal(await page.locator('a[href*="myscheme.gov.in"]').count(), 1);
  await page.route("**/api/india/programmes**", (r) =>
    r.fulfill({ json: { data: [] } }),
  );
  await page.getByLabel("Government programme topic").fill("wow");
  await page.getByText("Search myScheme", { exact: true }).click();
  await page.getByText(/No matching myScheme programmes/).waitFor();
  for (const [section, message] of [
    ["schemes", /No matches found/],
    ["medicines", /No matching medicine found/],
    ["alternatives", /No matching tablet comparison/],
  ]) {
    await page.goto(base + "/" + section + "?q=zzzzunknown");
    await page.getByText(message).waitFor();
    assert.equal(await page.locator("article").count(), 0);
  }
  console.log(
    "Speech, scheme search restoration, single directory link and empty results passed",
  );
} finally {
  await browser.close();
}
