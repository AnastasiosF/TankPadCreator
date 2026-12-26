import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";

// Shared STL vertex coordinates identify connected pieces after the solid union.
function checkMesh(file, expected) {
  const parent = new Map(),
    edges = new Map();
  function root(v) {
    if (!parent.has(v)) parent.set(v, v);
    while (parent.get(v) !== v) {
      parent.set(v, parent.get(parent.get(v)));
      v = parent.get(v);
    }
    return v;
  }
  assert.equal(file.length, 84 + 50 * file.readUInt32LE(80));
  let baseWalls = 0;
  for (let offset = 96; offset < file.length; offset += 50) {
    const z = [8, 20, 32].map((i) => file.readFloatLE(offset + i));
    if (Math.min(...z) === 0 && Math.max(...z) > 0) {
      // A vertical sidewall has a horizontal normal at the bed.
      assert(
        Math.abs(file.readFloatLE(offset - 4)) < 0.001,
        "Rounded bottom edge",
      );
      baseWalls++;
    }
    const pts = [0, 12, 24].map((i) =>
      file.toString("hex", offset + i, offset + i + 12),
    );
    for (let i = 0; i < 3; i++) {
      const a = pts[i],
        b = pts[(i + 1) % 3];
      parent.set(root(a), root(b));
      const edge = a < b ? a + b : b + a;
      edges.set(edge, (edges.get(edge) || 0) + 1);
    }
  }
  assert(baseWalls > 0);
  assert.deepEqual(new Set(edges.values()), new Set([2]));
  assert.equal(new Set([...parent.keys()].map(root)).size, expected);
}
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
  const picker = p.locator("#motorcycle");
  const bikes = ["Honda Africa Twin","Suzuki V-Strom 800DE","Yamaha Ténéré 700","KTM 890 Adventure","CFMOTO 450MT","Royal Enfield Himalayan 450"];
  assert.deepEqual(await picker.locator("option").allTextContents(), ["Universal shapes", ...[...bikes].sort((a,b)=>a.localeCompare(b,"en"))]);
  for (const placement of ["Center", "Pair"]) {
    await p.getByRole("button", { name: placement, exact: true }).click();
    for (let i = 0; i < 6; i++) {
      await picker.selectOption(bikes[i]);
      assert.equal(await p.locator(".adv button").count(), i===1 && placement==="Pair" ? 7 : 1);
      assert.equal(await p.locator("#shapes").count(),0);
      const center = placement === "Center";
      const [width, length] = (
        center
          ? [
              [134, 230],
              [95, 140],
              [142, 218],
              [128, 213],
              [147, 221],
              [139, 215],
            ]
          : [
              [240, 90],
              [145, 70],
              [240, 90],
              [222, 120],
              [222, 100],
              [210, 108],
            ]
      )[i];
      for (const [label, expected] of [
        [center ? "Width" : "Length", width],
        [center ? "Length" : "Height", length],
        ["Thickness", 3],
        ["Texture height", center ? 0.6 : 0.8],
      ]) {
        assert.equal(
          Number(
            await p.getByLabel(label + " number", { exact: true }).inputValue(),
          ),
          expected,
        );
      }
      await p.click("#export");
      const [dl] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#confirm"),
      ]);
      checkMesh(
        await readFile(await dl.path()),
        placement === "Pair" ? (i === 0 ? 4 : 2) : [3, 2, 1, 4, 3, 2][i],
      );
      console.log(placement, i);
    }
  }
  await picker.selectOption(bikes[1]);
  for (const [name, length, height, count] of [
    ["Painted tank · front", 190, 80, 2],
    ["Painted tank · seat end", 140, 70, 2],
    ["Painted tank side", 205, 82, 2],
    ["Upper side trim", 250, 46, 2],
    ["Lower side panel", 210, 78, 2],
    ["Right heel guard", 155, 135, 1],
  ]) {
    await p.locator(".adv button").filter({hasText:name}).click();
    assert.equal(+await p.getByLabel("Length number",{exact:true}).inputValue(),length);
    assert.equal(+await p.getByLabel("Height number",{exact:true}).inputValue(),height);
    await p.click("#export");
    const [download] = await Promise.all([p.waitForEvent("download"),p.click("#confirm")]);
    const file = await readFile(await download.path());
    checkMesh(file, count);
    if (name === "Right heel guard") {
      // Flat STL coordinates in mm, relative to the center of the guard.
      for (const [cx, cy] of [[-6, 61], [-20, -62]]) {
        let nearest = Infinity;
        for (let offset = 96; offset < file.length; offset += 50) {
          for (let v = offset; v < offset + 36; v += 12) {
            nearest = Math.min(nearest, Math.hypot(
              file.readFloatLE(v) - cx, file.readFloatLE(v + 4) - cy,
            ));
          }
        }
        assert(nearest > 17 && nearest < 25, "Bolt relief radius " + nearest);
      }
    }
    console.log(name);
  }
  await p.getByRole("button", { name: "Center", exact: true }).click();
  await picker.selectOption("");
  await p.getByRole("button", { name: "Shield", exact: true }).click();
  const number = async (label, value) => {
    const input = p.getByLabel(label + " number", { exact: true });
    await input.fill(String(value));
    await input.press("Enter");
  };
  await number("Width", 70);
  await number("Length", 110);
  const finish = p.getByLabel("Surface finish");
  const density = p.getByLabel("Pattern density");
  async function triangles() {
    await p.click("#export");
    const [dl] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#confirm"),
    ]);
    const file = await readFile(await dl.path());
    checkMesh(file, 1);
    return file.readUInt32LE(80);
  }
  for (const name of [
    "Honeycomb",
    "Diamond",
    "Hex studs",
    "Snake skin",
    "Chevron",
  ]) {
    await finish.selectOption(name);
    if (name !== "Honeycomb")
      assert.equal(await density.inputValue(), "Extra dense");
    await density.selectOption("Standard");
    const standard = await triangles();
    await density.selectOption("Extra dense");
    const dense = await triangles();
    assert(dense > standard, name);
    console.log(name, standard, dense);
  }
  await number("Pattern Size", 7);
  await number("Pattern Spacing", 1.3);
  await finish.selectOption("Diamond");
  assert.equal(await density.inputValue(), "Extra dense");
  await finish.selectOption("Chevron");
  assert.equal(await density.inputValue(), "Custom");
  assert.equal(
    await p.getByLabel("Pattern Spacing number").inputValue(),
    "1.3",
  );
  assert.equal(await p.getByLabel("Pattern Size number").inputValue(), "7");
  await density.selectOption("Dense");
  await finish.selectOption("Matte");
  await finish.selectOption("Rubber grain");
  await p.click("#save");
  await p.reload();
  assert.equal(await density.inputValue(), "Dense");
  await finish.selectOption("Chevron");
  assert.equal(await density.inputValue(), "Dense");
  await density.selectOption("Custom");
  assert.equal(await p.getByLabel("Pattern Size number").inputValue(), "7");
} finally {
  await browser.close();
}
