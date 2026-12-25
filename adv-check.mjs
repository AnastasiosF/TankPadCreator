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
  for (let offset = 96; offset < file.length; offset += 50) {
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
  await p.goto(process.env.APP_URL || "http://localhost:5173");
  await p.waitForSelector("#viewer canvas");
  for (const placement of ["Center", "Pair"]) {
    await p.getByRole("button", { name: placement, exact: true }).click();
    for (let i = 0; i < 5; i++) {
      await p.locator(".adv button").nth(i).click();
      await p.click("#export");
      const [dl] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#confirm"),
      ]);
      checkMesh(
        await readFile(await dl.path()),
        placement === "Pair" ? (i === 0 ? 4 : 2) : [3, 2, 1, 4, 3][i],
      );
      console.log(placement, i);
    }
  }
} finally {
  await browser.close();
}
