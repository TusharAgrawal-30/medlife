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
    if (process.env.MOCK_ROUTES === "1") {
      await p.route("https://routing.openstreetmap.de/**", (r) => {
        const points = new URL(r.request().url()).pathname
          .split("/")
          .at(-1)
          .split(";")
          .map((x) => x.split(",").map(Number));
        const mode = r.request().url().includes("routed-foot")
          ? 2
          : r.request().url().includes("routed-bike")
            ? 1
            : 0;
        return r.fulfill({
          json: {
            code: "Ok",
            routes: [
              {
                distance: 850 + mode * 100,
                duration: 120 + mode * 120,
                geometry: { type: "LineString", coordinates: points },
                legs: [
                  {
                    steps: [
                      {
                        name: "Fixture Road",
                        distance: 850 + mode * 100,
                        maneuver: { type: "depart" },
                      },
                      { name: "", distance: 0, maneuver: { type: "arrive" } },
                    ],
                  },
                ],
              },
            ],
          },
        });
      });
    }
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
    const before = p.url();
    const profiles = [
      ["Driving", "car"],
      ["Walking", "foot"],
      ["Cycling", "bike"],
    ];
    const responses = profiles.map(([, profile]) =>
      p.waitForResponse((r) =>
        r
          .url()
          .startsWith(
            "https://routing.openstreetmap.de/routed-" + profile + "/",
          ),
      ),
    );
    await p.locator(".mapChoice button").click();
    const results = await Promise.all(responses);
    for (const [i, [mode]] of profiles.entries()) {
      const response = results[i];
      assert.ok(response.ok(), String(response.status()));
      assert.ok(
        response
          .url()
          .includes("77.59000,12.97000;" + data[2].lon + "," + data[2].lat),
      );
      const trip = (await response.json()).routes[0];
      const button = p.locator(".routeModes button").nth(i);
      await button.click();
      const summary = await button.innerText();
      assert.ok(
        summary.includes(
          trip.distance < 1000
            ? Math.round(trip.distance) + " m"
            : (trip.distance / 1000).toFixed(1) + " km",
        ),
      );
      assert.ok(
        summary.includes(Math.max(1, Math.ceil(trip.duration / 60)) + " min"),
      );
      console.log(width, summary.replaceAll("\n", " "));
      assert.equal(await p.locator("path.drivingLine").count(), 1);
      await p.getByText(mode + " directions", { exact: true }).click();
      assert.equal(
        await p.locator(".routeSummary li").count(),
        trip.legs[0].steps.length,
      );
    }
    assert.equal(p.url(), before);
    assert.equal(p.context().pages().length, 1);
    await p.getByText("Clear route", { exact: true }).click();
    await p.locator(".shopCluster").first().waitFor();
    assert.equal(await p.locator("path.drivingLine").count(), 0);
    await p.route("https://routing.openstreetmap.de/**", (r) =>
      r.fulfill({ json: { code: "NoRoute" } }),
    );
    await p
      .locator(".directoryCards article")
      .nth(3)
      .getByText("Directions", { exact: true })
      .click();
    await p.getByText(/No routes available/).waitFor();
    assert.equal(await p.locator(".routeSummary").count(), 0);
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
    if (process.env.MOCK_ROUTES !== "1") assert.ok(tile);
    await p.close();
  }
} finally {
  await browser.close();
}
