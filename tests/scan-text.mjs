import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  const base = process.env.TEST_URL || "http://localhost:3218";
  // A missing catalogue must not suppress or change the OCR transcript.
  await page.route("**/api/india/labels", (r) => r.abort());
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "connection", {
      value: { saveData: true, effectiveType: "4g", downlink: 10 },
    }),
  );
  const requests = [];
  page.on("request", (r) =>
    requests.push([r.method(), r.url(), r.postData()?.length]),
  );
  await page.goto(base + "/medicines", { waitUntil: "networkidle" });
  assert.ok(!requests.some(([, url]) => url.includes("pack-worker.mjs")));
  const words = page.locator(".scanWords");
  const bytes = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1000;
    c.height = 520;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#142741";
    ctx.font = "bold 56px Arial";
    [
      "Velora Syrup 100 ml",
      "Eye Drops 10 ml",
      "Batch 82746",
      "EXP 12/2029",
      "Store below 25 C",
    ].forEach((line, i) => ctx.fillText(line, 46, 77 + 96 * i));
    ctx.font = "22px Arial";
    ctx.fillText("0.25 mg/5 ml", 48, 502);
    return c.toDataURL().split(",")[1];
  });
  // Start the real picker with no image selected. All three downloads must
  // begin before selection, and recognition must reuse that same worker.
  const assets = [
    "/ocr/PP-OCRv5_mobile_det.onnx.packed",
    "/ocr/en_PP-OCRv5_mobile_rec.onnx.packed",
    "/ocr/ort-wasm-simd-threaded.wasm",
  ];
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    ...assets.map((path) => page.waitForRequest("**" + path)),
    page.getByRole("button", { name: "Choose photo" }).click(),
  ]);
  await chooser.setFiles({
    name: "scan.png",
    mimeType: "image/png",
    buffer: Buffer.from(bytes, "base64"),
  });
  const clear = page.getByRole("button", { name: "Clear scan" });
  await clear.waitFor({ timeout: 60000 });
  await page.waitForFunction(
    () => !document.querySelector(".scanText button").disabled,
    null,
    { timeout: 60000 },
  );
  const tokens = await words.getByRole("button").allTextContents();
  console.log("Transcript", tokens.join(" "));
  for (const word of [
    "Velora",
    "Syrup",
    "100",
    "Eye",
    "Drops",
    "Batch",
    "82746",
    "EXP",
    "12/2029",
    "Store",
  ])
    assert.ok(tokens.includes(word), word);
  assert.match(tokens.join(" ").replace(/\s/g, ""), /0\.25mg\/5ml/);
  for (const path of assets)
    assert.equal(requests.filter(([, url]) => url.endsWith(path)).length, 1);
  assert.ok(!requests.some(([, url]) => url.includes("eng.traineddata")));
  for (const word of ["Velora", "Syrup"])
    await words.getByRole("button", { name: word, exact: true }).click();
  assert.equal(
    await page.locator(".scanText input").inputValue(),
    "Velora Syrup",
  );
  assert.ok(
    requests.every(
      ([method, url]) =>
        method === "GET" && !/Velora|82746|scan.png|2029/i.test(url),
    ),
  );
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page
    .locator(".scanText")
    .getByRole("button", { name: "Search medicines" })
    .click();
  await page.waitForFunction(
    () =>
      document.querySelector('input[type="search"]').value === "Velora Syrup",
  );
  await page.getByText(/No matching medicine found/).waitFor();
  assert.ok(requests.every(([, url]) => !/82746|2029/.test(url)));
  await clear.click();
  assert.equal(await words.count(), 0);
  assert.equal(
    await page.getByLabel("Medicine name", { exact: true }).inputValue(),
    "",
  );
  assert.ok(
    await page.evaluate(
      () =>
        !/Velora|82746/.test(JSON.stringify([localStorage, sessionStorage])),
    ),
  );
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await words.count(), 0);
  console.log(
    "Catalogue-independent OCR, selection, clear and privacy checks passed",
  );
} finally {
  await browser.close();
}
