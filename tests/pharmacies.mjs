import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 375, height: 820 },
    geolocation: { latitude: 12.97, longitude: 77.59 },
    permissions: ["geolocation"],
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const live = process.env.LIVE_PLACES === "1";
  if (!live) {
    await p.route("**/api/pharmacies/nearby**", (r) =>
      r.fulfill({
        json: {
          data: [
            {
              displayName: { text: "Test pharmacy" },
              lat: 12.972,
              lon: 77.59,
              source: "Fixture",
              nationalPhoneNumber: "1234567890",
              distanceKm: "1.0",
              distanceMeters: 1000,
            },
          ],
        },
      }),
    );
  }
  await p.goto(
    (process.env.TEST_URL || "http://localhost:3000") + "/availability",
  );
  const bytes = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 800;
    c.height = 240;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 800, 240);
    ctx.font = "bold 92px Arial";
    ctx.fillStyle = "black";
    ctx.fillText("Dolo 650", 90, 150);
    return c.toDataURL().split(",")[1];
  });
  await p.locator(".scanPack input").setInputFiles({
    name: "pack.png",
    mimeType: "image/png",
    buffer: Buffer.from(bytes, "base64"),
  });
  const candidate = p.getByRole("button", { name: /Dolo[- ]?650 mg/i });
  await candidate.waitFor({ timeout: 60000 });
  assert.equal(await p.locator(".scanPack article h3").count(), 0);
  await candidate.click();
  await p.locator(".scanPack article h3").waitFor({ timeout: 45000 });
  await p.getByRole("button", { name: "Find listings" }).click();
  await p
    .getByText(/Dolo 650 Tablet/i)
    .first()
    .waitFor();
  await p.locator(".shopGrid button").first().waitFor();
  assert.equal(await p.locator(".shopGrid button").count(), 4);
  await p.getByText("Use my location", { exact: true }).click();
  await p.locator(".nearby .directoryCards article").first().waitFor();
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Scan, Indian search, pharmacy cards and listings passed",
    live ? "live" : "mock location results",
  );
} finally {
  await browser.close();
}
