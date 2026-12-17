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
    (process.env.TEST_URL || "http://localhost:3011") + "/availability",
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
  await click(/Dolo 650/i);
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
