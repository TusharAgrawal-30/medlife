import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 800;
      canvas.height = 240;
      const ctx = canvas.getContext("2d");
      const stream = canvas.captureStream(10);
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 800, 240);
      ctx.font = "bold 92px Arial";
      ctx.fillStyle = "black";
      ctx.fillText("Dolo 650", 90, 150);
      window.track = stream.getVideoTracks()[0];
      return stream;
    };
  });
  const response = await page.goto(
    (process.env.TEST_URL || "http://localhost:3011") +
      (process.env.HOME_SCAN ? "/" : "/availability"),
  );
  assert.match(response.headers()["permissions-policy"], /camera=\(self\)/);
  const click = (name) => page.getByRole("button", { name }).click();
  await click("Scan medicine pack");
  for (let i = 0; i < 2; i++) {
    await page.getByText(/Centre the printed/).waitFor();
    await click("Capture photo");
    await page.waitForFunction(() => window.track.readyState === "ended");
    if (!i) await click("Retake");
  }
  await click("Read label");
  const candidate = page.getByRole("button", { name: /Dolo[- ]?650 mg/i });
  await candidate.waitFor({ timeout: 60000 });
  assert.equal(await page.locator(".scanPack article h3").count(), 0);
  await candidate.click();
  await page.locator(".scanPack article h3").waitFor();
  if (process.env.HOME_SCAN) {
    const box = page.getByRole("dialog");
    await box
      .getByRole("heading", { name: "Dolo 650 Tablet", exact: true })
      .waitFor();
    await box.locator("details[open] li").first().waitFor();
    assert.ok(
      !(
        await box.locator("details[open] li strong").allTextContents()
      ).includes("Dolo 650 Tablet"),
    );
    assert.ok(
      (await box.locator("details li").allTextContents()).every((x) =>
        x.includes("Paracetamol (650mg)"),
      ),
    );
    assert.ok(await box.evaluate((el) => el.scrollWidth <= el.clientWidth));
    await click("Close");
    const response = await page.request.get(
      new URL("/api/india/compare", page.url()).href,
    );
    const { data } = await response.json();
    assert.ok(data.count > 500);
    console.log(
      "Home scan, matching tablet details and expanded listings passed",
    );
  } else
    assert.equal(
      await page.getByLabel("Medicine name", { exact: true }).inputValue(),
      "Dolo 650",
    );
  console.log(
    "Camera preview, retake, stream shutdown and label recognition passed",
  );
} finally {
  await browser.close();
}
