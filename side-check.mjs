import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import * as T from "three";
import { STLExporter } from "three/addons/exporters/STLExporter.js";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(7500);
  p.on("pageerror", console.error);
  await p.goto(new URL("/builder", process.env.APP_URL || "http://localhost:5173").href);
  await p.waitForSelector("#viewer canvas");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  async function save(name) {
    await p.click("#export");
    const [dl] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#confirm"),
    ]);
    const path = "/tmp/" + name + ".stl";
    await dl.saveAs(path);
    return readFile(path);
  }
  // This perforated logo exceeded the old 100-contour limit.
  const holes = Array.from(
    { length: 120 },
    (_, i) =>
      `<circle cx="${10 + 16 * (i % 12)}" cy="${10 + 16 * Math.floor(i / 12)}" r="4" fill="white"/>`,
  ).join("");
  await p.setInputFiles(".upload input", {
    name: "perforated.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="196" height="164"><rect width="196" height="164"/>${holes}</svg>`,
    ),
  });
  await p.getByText(/Logo simplified for printing/).waitFor();
  await click("Apply artwork");
  await p.click("#save");
  const savedLogo = await p.evaluate(
    () => JSON.parse(localStorage.padforge).designs[0].design.logo,
  );
  assert.equal(savedLogo.paths.length, 121);
  assert((await save("detailed-logo")).length > 84);
  await click("Remove logo");
  await click("Pair");
  await p.fill("[name=labelText]", "ADV 890");
  await click("Apply");
  await click("Classic");
  const plain = await save("text-only");
  await p.setInputFiles(".upload input", {
    name: "mark.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><path fill-rule="evenodd" d="M50 0L100 50L50 100L0 50Z M50 24L24 50L50 76L76 50Z"/></svg>',
    ),
  });
  await p.waitForSelector(".artboard");
  async function dragMark(selector, x, y) {
    const r = await p.locator(selector).boundingBox();
    await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
    await p.mouse.down();
    await p.mouse.move(r.x + r.width / 2 + x, r.y + r.height / 2 + y, {
      steps: 5,
    });
    await p.mouse.up();
  }
  for (const key of ["logo", "text"]) {
    await dragMark("[data-art=" + key + "]", 2, 5);
    await dragMark("[data-handle=resize]", 5, 4);
    await dragMark("[data-handle=rotate]", 9, 0);
  }
  await p.screenshot({ path: "/tmp/edittest.png" });
  await click("Apply artwork");
  assert(!plain.equals(await save("artwork")));

  const levels = (buf) => {
    const counts = new Map();
    for (let i = 84; i < buf.length; i += 50) {
      const z = buf.readFloatLE(i + 20).toFixed(3);
      if (
        [32, 44].every((offset) => buf.readFloatLE(i + offset).toFixed(3) === z)
      )
        counts.set(z, (counts.get(z) || 0) + 1);
    }
    return counts;
  };
  async function setAmount(label, value) {
    await p.getByLabel(label + " number").fill(value);
    await p.keyboard.press("Enter");
  }
  // With artwork the face sits at 4 mm. Measure horizontal triangles
  // on the texture tops, independently of the 0.6 mm artwork.
  assert(levels(await save("default-texture")).get("4.500") > 100);
  await setAmount("Texture height", "0.9");
  const weave = await save("carbon");
  assert(levels(weave).get("4.900") > 100);
  await p.getByLabel("Surface finish").selectOption("Rubber grain");
  const dots = await save("rubber");
  assert(levels(dots).get("4.900") > 100 && !dots.equals(weave));
  await p.getByLabel("Surface finish").selectOption("Matte");
  assert(!levels(await save("smooth")).has("4.900"));
  await p.getByLabel("Surface finish").selectOption("Stripped steel");
  await setAmount("Texture height", "0.5");
  await click("logo Engraved");
  await setAmount("logo Depth", "0.8");
  await setAmount("text Height", "1.2");
  let previous;
  for (const name of [
    "Inter",
    "Barlow Condensed",
    "Orbitron",
    "Roboto Slab",
    "Space Mono",
  ]) {
    await p.selectOption('[aria-label="Font"]', name);
    const file = await save("font-" + name);
    const z = levels(file);
    assert(z.get("3.200") > 0 && z.get("5.200") > 0, name + " relief levels");
    assert(!previous?.equals(file));
    previous = file;
  }
  await click("text Engraved");
  await setAmount("text Depth", "0.4");
  const both = levels(await save("both-engraved"));
  assert(both.get("3.200") > 0 && both.get("3.600") > 0);
  await click("logo Raised");
  const mixed = levels(await save("mixed-relief"));
  assert(mixed.get("4.800") > 0 && mixed.get("3.600") > 0);
  await p.fill('input[aria-label="Horizontal number"]', "12");
  await p.keyboard.press("Enter");
  await p.screenshot({ path: "/tmp/letter-pair.png" });
  const a = await save("paired");
  await click("Pad");
  assert.deepEqual(a, await save("isolated"));
  await click("Top");
  assert.deepEqual(a, await save("whole"));
  for (const side of ["Left", "Right"]) {
    await click(side);
    await save(side);
  }
  await click("Center");
  await click("Import a tank STL");
  const tank = new T.Mesh(new T.SphereGeometry(1, 96, 64).scale(185, 305, 155));
  const stl = new STLExporter().parse(tank, { binary: true });
  await p.fill("input[name=title]", "Test tank");
  await p.setInputFiles("input[name=file]", {
    name: "tank.stl",
    mimeType: "model/stl",
    buffer: Buffer.from(stl.buffer),
  });
  await p.click("#confirm");
  await p.waitForFunction(() =>
    document
      .querySelector("select[aria-label='Surface source']")
      ?.textContent.includes("Test tank"),
  );
  await p.waitForSelector("img[alt='Imported tank']");
  const first = await save("scan-center");
  const rect = await p.locator("#viewer").boundingBox();
  await p.mouse.move(rect.width / 2, rect.y + rect.height / 2);
  await p.mouse.down();
  await p.mouse.move(rect.width / 2 + 24, rect.y + rect.height / 2 + 6, {
    steps: 4,
  });
  await p.mouse.up();
  if (+(await p.getByLabel("Across number").inputValue()) === 0)
    throw Error("Drag failed");
  const moved = await save("scan-moved");
  assert(!first.equals(moved));
  await click("Pad");
  assert(moved.equals(await save("scan-isolated")));
  await click("Pair");
  await save("scan-pair");
  await p.click("#save");
  await p.reload();
  await p.waitForSelector("img[alt='Imported tank']");
  assert.equal(
    await p.locator("article > .locations .active").innerText(),
    "Pair",
  );
  assert.match(
    await p.locator("select[aria-label='Surface source']").innerText(),
    /Test tank/,
  );
  console.log("PASS: side exports, camera independence, tank scan and reload");
} finally {
  await browser.close();
}
