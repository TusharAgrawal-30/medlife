import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      "/",
      "/medicines",
      "/alternatives",
      "/schemes",
      "/availability",
      "/login",
      "/dashboard",
      "/admin",
    ]) {
      const response = await page.goto(
        (process.env.TEST_URL || "http://localhost:3000") + path,
        { waitUntil: "networkidle" },
      );
      assert.ok(response.ok(), path);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        width + path,
      );
    }
    console.log(width, "passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
