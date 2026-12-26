import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(9000);
  await p.goto(process.env.APP_URL || "http://localhost:5173");
  await p.waitForSelector(".welcome");
  assert.equal(await p.locator("#viewer").count(), 0);
  await p.click('[aria-label="Next design"]');
  assert.equal(await p.locator(".carousel b").innerText(), "Ridgeline");
  for (const width of [320, 390, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 820 });
    for (let i = 0; i < 2; i++) {
      await p.click(".welcome .lang");
      await p.evaluate(() => document.fonts.ready);
      assert(
        await p
          .locator(".intro")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        String(width),
      );
    }
  }
  await p.click(".actions .launch");
  await p.waitForSelector("#viewer canvas");
  assert.equal(new URL(p.url()).pathname, "/builder");
  const input = p.getByLabel("Width number", { exact: true });
  await input.fill("137");
  await input.press("Enter");
  await p.click(".builder-home");
  await p.waitForSelector(".intro");
  await p.click(".actions .launch");
  await p.waitForSelector("#viewer canvas");
  assert.equal(await input.inputValue(), "137");
  await p.goBack();
  await p.waitForSelector(".intro");
  await p.goForward();
  await p.waitForSelector("#viewer canvas");
  assert.equal(await input.inputValue(), "137");
  await p.click(".builder-home");
  const links = p.locator("#bikes li a");
  const names = await links.allTextContents();
  assert.equal(names.length, 6);
  const direct = await links.first().getAttribute("href");
  for (const name of names) {
    await p.getByRole("link", { name, exact: true }).click();
    await p.waitForFunction(
      (value) => document.querySelector("#motorcycle")?.value === value,
      name,
    );
    await p.click(".builder-home");
  }
  await p.goto(new URL(direct, p.url()).href);
  await p.waitForFunction(
    (value) => document.querySelector("#motorcycle")?.value === value,
    names[0],
  );
  assert.deepEqual(errors, []);
  console.log("PASS welcome page, language, navigation and unsaved edits");
} finally {
  await browser.close();
}
