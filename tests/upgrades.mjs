import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.TEST_URL || "http://127.0.0.1:3199";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 375, height: 820 } });
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(base + "/availability");
  await p.locator(".stockDemo summary").click();
  await p.locator(".stockDemo button").first().click();
  await p
    .getByText(/11 packs/)
    .first()
    .waitFor();
  await p.getByText("Reset demo").click();
  await p
    .getByText(/12 packs/)
    .first()
    .waitFor();
  await p.goto(base + "/register");
  await p.locator("input[name=email]").fill("fixture@example.org");
  await p.locator("input[name=password]").fill("sample-pass-1");
  await p.locator("input[name=repeat]").fill("sample-pass-2");
  await p.getByRole("button", { name: "Create account" }).click();
  await p.getByText("Passwords do not match").waitFor();
  await p.addInitScript(() =>
    Object.defineProperty(window, "Translator", {
      value: {
        availability: async () => "available",
        create: async ({ targetLanguage }) => ({
          translate: async (text) => targetLanguage + " test " + text,
          destroy() {},
        }),
      },
    }),
  );
  await p.goto(base + "/schemes/in-telemanas");
  await p.getByText("Translate on this device").click();
  await p.getByLabel("Translate into").selectOption("ta");
  await p.getByRole("button", { name: "Translate", exact: true }).click();
  await p.getByText(/ta test Talk/).waitFor();
  const read = async (path) =>
    (await (await p.request.get(base + "/api/" + path)).json()).data;
  assert.ok(
    (await read("medicines/in-dolo-650/alternatives")).some(
      (x) => x.id === "in-crocin-650",
    ),
  );
  assert.ok(
    (await read("schemes?q=mental")).some((x) => x.id === "in-telemanas"),
  );
  const { count } = await read("india/compare");
  assert.ok(count > 500);
  console.log(
    "Demo stock, mismatched passwords, simulated translation, reviewed pair, scheme search passed. Comparison count",
    count,
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
