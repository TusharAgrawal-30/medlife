import assert from "node:assert/strict";
import { chromium } from "playwright";
const base = process.env.TEST_URL || "http://localhost:3000";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Denied", "NotAllowedError");
    };
    navigator.geolocation.getCurrentPosition = (_ok, fail) =>
      fail({ code: 1, message: "Denied" });
  });
  for (const [lang, open, manual, denied, search, near, kdenied] of [
    [
      "hi",
      "दवा के पैक को स्कैन करें",
      "इसके बजाय नाम लिखें",
      "कैमरा उपलब्ध नहीं है।",
      "दवा खोजें",
      "मेरी लोकेशन इस्तेमाल करें",
      "स्थान उपलब्ध नहीं है। इसके बजाय",
    ],
    [
      "kn",
      "ಔಷಧದ ಪ್ಯಾಕ್ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ",
      "ಬದಲಾಗಿ ಹೆಸರನ್ನು ಟೈಪ್ ಮಾಡಿ",
      "ಕ್ಯಾಮೆರಾ ಲಭ್ಯವಿಲ್ಲ.",
      "ಔಷಧ ಹುಡುಕಿ",
      "ನನ್ನ ಸ್ಥಳ ಬಳಸಿ",
      "ಸ್ಥಳ ಲಭ್ಯವಿಲ್ಲ. ಬದಲಾಗಿ",
    ],
  ]) {
    await page.goto(base);
    await page.locator("header select").selectOption(lang);
    await page.getByRole("button", { name: open, exact: true }).click();
    const modal = page.getByRole("dialog");
    await modal.getByRole("status").filter({ hasText: denied }).waitFor();
    await modal.getByRole("button", { name: manual, exact: true }).click();
    await modal.waitFor({ state: "hidden" });
    await page.waitForFunction(
      (label) => document.activeElement?.getAttribute("aria-label") === label,
      search,
    );
    await page.goto(base + "/schemes");
    const cards = page.locator("main article");
    const first = cards.first();
    await first.locator("h3").waitFor();
    const script = lang === "hi" ? /[\u0900-\u097f]/ : /[\u0c80-\u0cff]/;
    for (const card of await cards.all()) {
      for (const selector of [
        "small",
        "h3",
        "button.listen",
        "button:last-child",
      ]) {
        assert.match(await card.locator(selector).first().innerText(), script);
      }
    }
    await page.locator(".filters summary").click();
    await page
      .locator(".filters select")
      .first()
      .selectOption("Adolescent health");
    await page.waitForFunction(
      () => document.querySelectorAll("main article").length === 1,
    );
    await first.locator("h3 a").click();
    await page.locator(".criterion").first().waitFor();
    assert.match(await page.locator(".criterion").first().innerText(), script);
    await page.locator(".backResults").click();
    await page.locator(".filters").waitFor({ state: "attached" });
    assert.equal(
      await page.locator(".filters select").first().inputValue(),
      "Adolescent health",
    );
    await page.goto(base + "/availability");
    const area = page.locator(".nearby:visible");
    await area.getByRole("button", { name: near, exact: true }).click();
    await area.getByRole("status").filter({ hasText: kdenied }).waitFor();
    await page.locator("form.search input").fill("517325");
    await page.locator("form.search button").click();
    await area.getByRole("button", { name: /जन औषधि|ಜನ ಔಷಧಿ/ }).click();
    await area.locator("article").first().waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  console.log(
    "Localized denials, manual search focus, PIN fallback and mobile width passed",
  );
} finally {
  await browser.close();
}
