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
  for (const [lang, open, manual, denied, search, near, kdenied, find] of [
    [
      "hi",
      "दवा के पैक को स्कैन करें",
      "इसके बजाय नाम लिखें",
      "कैमरा उपलब्ध नहीं है।",
      "दवा खोजें",
      "आसपास के केंद्र खोजें",
      "स्थान उपलब्ध नहीं है। इसके बजाय",
      "केंद्र खोजें",
    ],
    [
      "kn",
      "ಔಷಧದ ಪ್ಯಾಕ್ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ",
      "ಬದಲಾಗಿ ಹೆಸರನ್ನು ಟೈಪ್ ಮಾಡಿ",
      "ಕ್ಯಾಮೆರಾ ಲಭ್ಯವಿಲ್ಲ.",
      "ಔಷಧ ಹುಡುಕಿ",
      "ಹತ್ತಿರದ ಕೇಂದ್ರಗಳನ್ನು ಹುಡುಕಿ",
      "ಸ್ಥಳ ಲಭ್ಯವಿಲ್ಲ. ಬದಲಾಗಿ",
      "ಕೇಂದ್ರ ಹುಡುಕಿ",
    ],
  ]) {
    await page.goto(base);
    await page.getByRole("combobox", { name: "Language" }).selectOption(lang);
    await page.getByRole("button", { name: open, exact: true }).click();
    const modal = page.getByRole("dialog");
    await modal.getByRole("status").filter({ hasText: denied }).waitFor();
    await modal.getByRole("button", { name: manual, exact: true }).click();
    await modal.waitFor({ state: "hidden" });
    await page.waitForFunction(
      (label) => document.activeElement?.getAttribute("aria-label") === label,
      search,
    );
    await page.goto(base + "/schemes?q=jan%20ausadhi");
    const area = page.locator("#kendras:visible");
    await area.getByRole("button", { name: near, exact: true }).click();
    await area.getByRole("status").filter({ hasText: kdenied }).waitFor();
    await area.getByRole("textbox").fill("517325");
    await area.getByRole("button", { name: find, exact: true }).click();
    await area
      .getByText(/PMBJK00012/)
      .first()
      .waitFor({ timeout: 45000 });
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
