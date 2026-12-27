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
  const area = p.locator("#kendras:visible");
  assert.equal(await area.count(), 1);
  await area.getByText("Find Kendras near me").click();
  await area.locator("article").first().waitFor({ timeout: 45000 });
  const distances = await area.locator("article small").allTextContents();
  const nums = distances.map((d) => parseFloat(d.split("·")[1]));
  assert.ok(
    nums.length > 1 &&
      nums.every((n, i) => n <= 100 && (!i || n >= nums[i - 1])),
  );
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await area.getByRole("textbox").fill("517325");
  await area.getByText("Search Kendras").click();
  await area
    .getByText(/PMBJK00012/)
    .first()
    .waitFor();
  await p
    .locator('a[href="/schemes/in-pmbjp"]:not(#kendras a)')
    .first()
    .waitFor({ timeout: 30000 });
  console.log(
    "Kendra distance order, PIN search and scheme alias passed",
    base,
  );
} finally {
  await browser.close();
}
