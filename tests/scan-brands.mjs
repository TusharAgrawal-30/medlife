import assert from "node:assert/strict";
import { chromium } from "playwright";

// Render labels to pixels so these tests run the real OCR worker, without
// committing any photos or relying on a product image service.
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await p.goto(
    (process.env.TEST_URL || "http://localhost:3000") + "/medicines",
    { waitUntil: "networkidle" },
  );
  const scanner = p.locator(".scanPack");
  const labels = [
    "Ascoril LS Syrup",
    "Omez 20mg Capsule",
    "Monocef 500mg Injection",
    "Asthalin 100mcg Inhaler",
    "Refresh Tears Eye Drop",
    "Azee 250 Tablet",
    "Levolin 0.31mg Respules",
    "Candid Lotion",
    "Cetzine Syrup",
    "Dolo 650",
    "Random gibberish",
  ];
  for (const label of labels) {
    const bytes = await p.evaluate((label) => {
      const c = document.createElement("canvas");
      c.width = 1100;
      c.height = 330;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = "#174c80";
      ctx.font = "bold 74px Arial";
      ctx.fillText(label, 40, 150, 1010);
      ctx.font = "32px Arial";
      ctx.fillText("For sale in India", 40, 230);
      return c.toDataURL().split(",")[1];
    }, label);
    await scanner.locator('input[type="file"]').setInputFiles({
      name: "pack.png",
      mimeType: "image/png",
      buffer: Buffer.from(bytes, "base64"),
    });
    const status = scanner.locator("[role=status]");
    await status.filter({ hasText: /Reading/ }).waitFor();
    await status
      .filter({ hasText: /Reading/ })
      .waitFor({ state: "hidden", timeout: 60000 });
    if (label === "Random gibberish") {
      assert.match(await status.innerText(), /Text detected/);
      assert.match(
        await scanner.locator(".scanWords").innerText(),
        /gibberish/i,
      );
      assert.equal(
        await scanner.locator(".scanWords [aria-pressed=true]").count(),
        0,
      );
    } else {
      const expected = label === "Dolo 650" ? label + " mg" : label;
      const button = scanner.locator(":scope > .row").getByRole("button", {
        name: expected,
        exact: true,
      });
      assert.equal(await button.count(), 1, await scanner.innerText());
      assert.equal(
        await p.getByLabel("Medicine name", { exact: true }).inputValue(),
        "",
      );
      await button.click();
      const title = label === "Dolo 650" ? label + " Tablet" : label;
      await p
        .locator(".directoryCards h3")
        .filter({ hasText: title })
        .first()
        .waitFor({ timeout: 8000 });
      assert.equal(
        await p.locator(".directoryCards h3").first().innerText(),
        title,
      );
    }
    console.log(label, "passed");
  }
} finally {
  await browser.close();
}
