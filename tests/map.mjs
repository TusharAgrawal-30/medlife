import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.TEST_URL || "http://localhost:3218";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [375, 1440]) {
    const p = await browser.newPage({
      viewport: { width, height: 880 },
      geolocation: { latitude: 12.97, longitude: 77.59 },
      permissions: ["geolocation"],
    });
    p.setDefaultTimeout(15000);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    let tile = false;
    p.on("response", (res) => {
      if (res.url().startsWith("https://tile.openstreetmap.org/") && res.ok())
        tile = true;
    });
    await p.goto(base + "/availability");
    const wait = p.waitForResponse(
      (r) =>
        r.url().includes("/api/pharmacies/nearby") &&
        r.request().method() === "POST",
    );
    await p.getByRole("button", { name: "Use my location" }).click();
    const { data } = await (await wait).json();
    assert.ok(data.length > 20);
    await p.locator(".mapSurface .locationDot").waitFor();
    await p.locator(".shopCluster").first().waitFor();
    await p.getByText("Show pin", { exact: true }).nth(2).click();
    const pin = p.locator(".shopPin").filter({ hasText: /^3$/ });
    await pin.waitFor();
    await pin.click();
    if (width === 1440) {
      const popup = p.waitForEvent("popup");
      await p.locator(".mapChoice a").click();
      const directions = await popup;
      await directions.waitForLoadState("domcontentloaded");
      console.log(
        "Directions page",
        await directions.title(),
        directions.url(),
      );
      await directions.close();
    }
    const url = new URL(await p.locator(".mapChoice a").getAttribute("href"));
    assert.equal(url.origin, "https://www.openstreetmap.org");
    assert.equal(
      url.searchParams.get("route"),
      "12.97000,77.59000;" + data[2].lat + "," + data[2].lon,
    );
    await p.getByText("Fit all", { exact: true }).click();
    await p.getByText(/Show more pharmacies/).click();
    assert.equal(
      await p.locator(".nearby .directoryCards article").count(),
      40,
    );
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    console.log(
      width,
      data.length,
      "pins, selection, directions and list passed. Tiles loaded:",
      tile,
    );
    assert.deepEqual(errors, []);
    assert.ok(tile);
    await p.close();
  }
} finally {
  await browser.close();
}
