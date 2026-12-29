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
assert.equal((await search("citrizine")).suggestion, "Cetirizine");
assert.ok(matches.count > 12);
assert.ok(
  matches.items.every(
    ([name, composition]) =>
      /^cetirizine/i.test(name) || /(^|\+ )cetirizine/i.test(composition),
  ),
);
assert.ok((await search("Azithral")).count > 0);
for (const query of ["Paracetamol 500 mg", "wow", "zzzzunknown"]) {
  const response = await fetch(
    base + "/api/india/formulations?q=" + encodeURIComponent(query),
  );
  assert.ok(response.ok);
  const { data } = await response.json();
  if (query === "Paracetamol 500 mg") {
    assert.ok(data.items.length);
    assert.ok(
      data.items.every((row) =>
        /^Paracetamol \(500mg\)$/i.test(row.composition),
      ),
    );
  } else assert.equal(data.count, query === "wow" ? 1 : 0);
}
for (const query of [
  "paracetamo",
  "paracetamoil",
  "Paracetamol 650 mg Tablet",
  "Azithromycin 500 mg Tablet",
  "Lozivate-MF Ointment",
  "Ascoril LS Syrup",
  "paracetamo 650",
]) {
  const response = await fetch(
    base + "/api/india/formulations?q=" + encodeURIComponent(query),
  );
  assert.ok(response.ok);
  const { data } = await response.json();
  if (query === "paracetamo 650") {
    assert.equal(data.count, 0);
    assert.ok(!data.suggestion);
  } else if (query.startsWith("paracetamo")) {
    assert.equal(data.suggestion, "Paracetamol");
    assert.ok(
      data.count > 0 &&
        data.items.every((row) => /^Paracetamol /i.test(row.composition)),
    );
  } else {
    assert.equal(data.count, 1, query);
    assert.equal(data.items[0].form, query.split(" ").at(-1));
  }
}
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.goto(base + "/medicines?q=Dolo%20650");
  const cards = page.locator(".directoryCards article");
  await cards.first().waitFor();
  assert.equal(await cards.count(), 1);
  assert.match(await cards.first().innerText(), /Paracetamol \(650 mg\)/);
  assert.match(await cards.first().innerText(), /Dolo 650 Tablet/);
  assert.match(await cards.first().innerText(), /Micro Labs/);
  await page.goto(base + "/medicines?q=Clavum%20Cream");
  await page.getByText(/No matching medicine found/).waitFor();
  assert.equal(await cards.count(), 0);
  assert.equal(
    await page.locator(".shopLinks strong").first().innerText(),
    "Clavum Cream",
  );
  await page.goto(base + "/medicines?q=Ascoril");
  await page
    .getByLabel("Medicine brand")
    .selectOption({ label: "Ascoril LS Syrup" });
  assert.equal(await cards.count(), 1);
  await cards.first().locator("summary").click();
  let sent;
  await page.route("**/api/shop?*", (r) => {
    sent = new URL(r.request().url()).searchParams.get("q");
    return r.fulfill({ json: { data: [] } });
  });
  await page.locator(".shopGrid button").first().click();
  await page.locator(".shopChoice a").waitFor();
  assert.equal(sent, "Ascoril LS Syrup");
  assert.equal(
    new URL(
      await page.locator(".shopChoice a").getAttribute("href"),
    ).searchParams.get("name"),
    sent,
  );
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  for (const path of [
    "/alternatives?q=cetirizine",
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
