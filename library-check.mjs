import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 375, height: 790 } });
  p.setDefaultTimeout(7500);
  p.on("pageerror", console.error);
  await p.goto(new URL("/builder", process.env.APP_URL || "http://localhost:5173").href);
  await p.waitForSelector("#viewer canvas");
  await p.evaluate(() =>
    localStorage.setItem(
      "padforge",
      JSON.stringify({ name: "Original", width: 123 }),
    ),
  );
  await p.reload();
  const open = () => p.click("#load");
  const button = (name) => p.getByRole("button", { name, exact: true }).click();
  const cards = p.locator(".design-grid section");
  const card = (name) =>
    cards.filter({ has: p.getByRole("heading", { name, exact: true }) });
  const action = (name, label) =>
    card(name).getByRole("button", { name: label, exact: true }).click();
  const submit = async (name) => {
    await p.fill("[name=designName]", name);
    await p.click(".library form .primary");
  };
  await open();
  await card("Original").waitFor();
  await p.locator(".design-grid img").evaluate((img) => img.decode());
  await button("Save as");
  await submit("original");
  await p.locator(".library [role=alert]").waitFor();
  await submit("Touring 1");
  await p.getByLabel("Width number", { exact: true }).fill("135");
  await p.keyboard.press("Enter");
  await p.click("#save");
  await open();
  await action("Touring 1", "Duplicate");
  await submit("Spare");
  await action("Spare", "Rename");
  await submit("Αθήνα");
  assert.equal(await cards.count(), 3);
  assert(
    await p.locator(".library").evaluate((d) => d.scrollWidth <= d.clientWidth),
  );
  await action("Αθήνα", "Delete");
  await button("Cancel");
  await action("Αθήνα", "Delete");
  await p.click(".library form .primary");
  assert.equal(await cards.count(), 2);
  await action("Original", "Load");
  assert.equal(
    await p.getByLabel("Width number", { exact: true }).inputValue(),
    "123",
  );
  await p.reload();
  await open();
  await action("Touring 1", "Load");
  assert.equal(
    await p.getByLabel("Width number", { exact: true }).inputValue(),
    "135",
  );
  console.log("PASS library");
} finally {
  await browser.close();
}
