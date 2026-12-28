import assert from "node:assert/strict";
import { chromium } from "playwright";
const base = process.env.TEST_URL || "http://localhost:3000";
const search = async (q) => {
  const response = await fetch(
    base + "/api/india/products?q=" + encodeURIComponent(q),
  );
  assert.ok(response.ok);
  return (await response.json()).data;
};
assert.equal((await search("Cetzine")).items[0][0], "Cetzine Tablet");
const matches = await search("cetirizine");
assert.deepEqual(matches, await search("citrizine"));
assert.ok(matches.count > 12);
assert.ok(
  matches.items.every(
    ([name, composition]) =>
      /^cetirizine/i.test(name) || /(^|\+ )cetirizine/i.test(composition),
  ),
);
assert.ok((await search("Azithral")).count > 0);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  for (const path of [
    "/alternatives?q=citrizine",
    "/medicines?q=Cetzine",
    "/schemes",
  ]) {
    await page.goto(base + path);
    await page
      .getByText(
        path.startsWith("/alternatives")
          ? /Compare \d+ other brand/
          : path === "/schemes"
            ? /Janani Suraksha Yojana/
            : /Indian medicines\s*·/,
      )
      .first()
      .waitFor({ timeout: 10000 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      path,
    );
    console.log(path, "passed");
  }
} finally {
  await browser.close();
}
