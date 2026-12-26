import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { inflateSync } from "node:zlib";

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 375, height: 790 } });
  p.setDefaultTimeout(7500);
  p.on("pageerror", console.error);
  await p.goto(new URL("/builder", process.env.APP_URL || "http://localhost:5173").href);
  const button = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.selectOption("#motorcycle","Suzuki V-Strom 800DE");
  await button("Right");
  await p
    .locator(".adv button")
    .filter({ hasText: "Right heel guard" })
    .click();
  const edit = () => p.click("#editBolts");
  await edit();
  const input = (label) =>
    p.getByLabel("Bolt " + label + " number", { exact: true });
  for (const [selector, label] of [
    [".bolt-center", "X"],
    [".bolt-size", "Diameter"],
  ]) {
    const handle = p.locator(selector).first();
    const before = Number(await input(label).inputValue());
    const { x, y, width, height } = await handle.boundingBox();
    await p.mouse.move(x + width / 2, y + height / 2);
    await p.mouse.down();
    await p.mouse.move(x + width / 2 + 6, y + height / 2 + 3, { steps: 4 });
    await p.mouse.up();
    assert(Number(await input(label).inputValue()) > before);
  }
  const settings = [
    [-12, -46, 32],
    [-22, 44, 28],
  ];
  for (const [i, values] of settings.entries()) {
    await button("Bolt " + (i + 1));
    if (i) assert.equal(await input("Diameter").inputValue(), "42");
    for (const [idx, label] of ["X", "Y", "Diameter"].entries()) {
      await input(label).fill(String(values[idx]));
      await input(label).press("Enter");
    }
  }
  await p.click(".bolt-editor .primary");
  await p.click("#save");
  await p.reload();
  assert.equal(await p.inputValue("#motorcycle"),"Suzuki V-Strom 800DE");
  await edit();
  await button("Bolt 2");
  assert.equal(await input("Y").inputValue(), "44");
  await button("Cancel");
  async function download(selector) {
    await p.click(selector);
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#confirm"),
    ]);
    return readFile(await file.path());
  }
  const stl = await download("#export");
  const vertices = [];
  for (let i = 96; i < stl.length; i += 50)
    for (let j = i; j < i + 36; j += 12)
      vertices.push([stl.readFloatLE(j), -stl.readFloatLE(j + 4)]);
  const pdf = await PDFDocument.load(await download("#fitPdf"));
  const stream = inflateSync(
    pdf.getPages()[0].node.Contents().lookup(0).getContents(),
  ).toString();
  const outline = stream.split("W\nn\n")[1].split("\nQ")[0];
  const points = [...outline.matchAll(/^([-\d.]+) ([-\d.]+) [ml]$/gm)].map(
    ([, x, y]) => [+x, +y],
  );
  for (const [x, y, d] of settings) {
    for (const data of [vertices, points]) {
      const ds = data.map(([a, b]) => Math.hypot(a - x, b - y));
      assert(ds.every((r) => r >= d / 2 - 0.03));
      assert(ds.filter((r) => Math.abs(r - d / 2) < 0.03).length >= 50);
    }
  }
  console.log("PASS independent bolt controls, reload, STL and PDF");
} finally {
  await browser.close();
}
