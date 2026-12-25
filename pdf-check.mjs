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
  const p = await browser.newPage();
  await p.goto(process.env.APP_URL || "http://localhost:5173");
  p.on("pageerror", console.error);
  p.on("console", (msg) => {
    if (msg.type() === "error") console.error(msg.text());
  });
  const preset = p.locator(".adv button").nth(1);
  await preset.click();
  async function check(name, count, marks = 0) {
    await p.click("#fitPdf");
    const [download] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#confirm"),
    ]);
    const pages = (
      await PDFDocument.load(await readFile(await download.path()))
    ).getPages();
    assert.equal(pages.length, count);
    let first;
    for (const page of pages) {
      const stream = inflateSync(
        page.node.Contents().lookup(0).getContents(),
      ).toString();
      const layers = stream.split("W\nn\n")[1].split("\nQ\nQ")[0].split("\nQ");
      assert.equal(layers.length - 2, marks);
      assert(layers[1].includes("0.35 0.42 0.48 rg"));
      assert(layers[1].match(/ m\n/g).length > 20);
      if (marks === 2) {
        assert(layers[2].includes("0.08 0.09 0.11 rg"));
        assert(layers[3].includes("0.7 0.7 0.7 rg"));
      }
      const cut = stream.split("W\nn\n")[1]?.split("\nQ")[0];
      const mm = 72 / 25.4;
      assert.equal(page.getWidth(), (count === 1 ? 210 : 297) * mm);
      assert.equal(page.getHeight(), (count === 1 ? 297 : 210) * mm);
      assert(cut.includes(mm + " 0 0 -" + mm + " 0 0 cm"));
      assert.equal(cut.match(/ m\n/g).length, name === "center" ? 2 : 1);
      const points = [...cut.matchAll(/^([-\d.]+) ([-\d.]+) [ml]$/gm)].map(
        ([, x, y]) => [+x, +y],
      );
      const dimensions =
        count === 1 ? [110, 140] : [count === 2 ? 190 : 300, 105];
      dimensions.forEach((value, axis) => {
        const coords = points.map((point) => point[axis]);
        assert(
          Math.abs(Math.max(...coords) - Math.min(...coords) - value) < 0.01,
        );
      });
      if (first && count === 2)
        assert.deepEqual(
          points,
          first.map(([x, y]) => [-x, y]),
        );
      first = points;
    }
  }
  await check("center", 1);
  const button = (name) => p.getByRole("button", { name, exact: true }).click();
  await button("Connected");
  await p.getByLabel("Surface finish").selectOption("Honeycomb");
  await check("bridge", 1);
  await button("Pair");
  await preset.click();
  await check("pair", 2);
  await p.click("#save");
  await button("Center");
  await p.click("#load");
  await button("Load");
  assert.equal(
    await p.getByLabel("Length number", { exact: true }).inputValue(),
    "190",
  );
  await p.click('[title="Undo"]');
  assert.equal(
    await p.getByLabel("Width number", { exact: true }).inputValue(),
    "110",
  );
  await p.click("#load");
  await button("Load");
  await p.getByLabel("Length number", { exact: true }).fill("300");
  await p.keyboard.press("Enter");
  await check("tiles", 4);
  await p.click("#language");
  await p.getByText("Ζεύγος", { exact: true }).waitFor();
  await p.fill('[name="labelText"]', "Αθήνα 800");
  await p.getByRole("button", { name: "Εφαρμογή", exact: true }).click();
  assert.equal(await p.getByLabel("Γραμματοσειρά").inputValue(), "DejaVu Sans");
  await check("tiles", 4, 1);
  await p.locator(".upload input").setInputFiles({
    name: "mark.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><path d="M5 5H95V28H30V95H5Z"/></svg>',
    ),
  });
  await p.getByText("Εφαρμογή γραφικών", { exact: true }).click();
  await p.click('[aria-label="logo Engraved"]');
  await check("tiles", 4, 2);
  await p.click("#save");
  await p.reload();
  await p.getByText("Ζεύγος", { exact: true }).waitFor();
  assert.equal(await p.inputValue('[name="labelText"]'), "Αθήνα 800");
  await p.click("#export");
  const [stl] = await Promise.all([
    p.waitForEvent("download"),
    p.click("#confirm"),
  ]);
  assert.match(stl.suggestedFilename(), /\.stl$/);
  for (const width of [320, 375, 430, 550, 761, 1200]) {
    await p.setViewportSize({ width, height: 800 });
    const box = await p.locator("#export").boundingBox();

    assert(box.x + box.width <= width, String(width));
  }
} finally {
  await browser.close();
}
