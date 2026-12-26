import { chromium } from "playwright";
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1360, height: 860 } });
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  await p.goto(new URL("/builder", process.env.APP_URL || "http://localhost:5173").href);
  await p.waitForSelector("#viewer canvas");
  await p.getByText("Individual sections").click();
  await p.getByText("Part 2", { exact: true }).click();
  const edit = async (name, value) => {
    await p.getByLabel(name + " number", { exact: true }).fill(String(value));
    await p.keyboard.press("Enter");
  };
  await edit("Part 2 Width", 82);
  await edit("Part 2 Length", 37);
  await edit("Part 2 Gap above", 12);
  const download = async (name) => {
    await p.click("#export");
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      p.click("#confirm"),
    ]);
    await file.saveAs("/tmp/" + name + ".stl");
  };
  await download("custom-parts");
  await p.getByText("Connected", { exact: true }).click();
  await edit("Bridge Thickness", 1.3);
  await download("custom-bridge");
  await p.getByText("Reset parts").click();
  await p.getByText("Separate", { exact: true }).click();
  if (await p.locator("#bike,#motor").count())
    throw Error("Unexpected motorcycle picker");
  await p.fill('input[aria-label="Horizontal number"]', "12");
  await p.keyboard.press("Enter");
  await p.fill('input[aria-label="Vertical number"]', "6");
  await p.keyboard.press("Enter");
  await p.click('[title="Undo"]');
  if ((await p.getByLabel("Vertical number").inputValue()) !== "0")
    throw Error("Undo failed");
  await p.click('[title="Redo"]');
  if ((await p.getByLabel("Vertical number").inputValue()) !== "6")
    throw Error("Redo failed");
  await p.screenshot({ path: "/tmp/test.png" });
  await p.fill("[name=labelText]", "ADV 890");
  await p.getByText("Apply", { exact: true }).click();
  for (const shape of [
    "Sport",
    "Touring",
    "Classic",
    "Shield",
    "Rally",
    "Arrow",
  ]) {
    await p.getByText(shape, { exact: true }).click({ timeout: 3000 });
    await p.click("#export");
    const [dl] = await Promise.all([
      p.waitForEvent("download", { timeout: 5000 }),
      p.click("#confirm"),
    ]);
    await dl.saveAs("/tmp/" + shape + ".stl");
    if (shape !== "Shield") {
      await p.getByRole("button", { name: "Connected", exact: true }).click();
      await p.click("#export");
      const [joined] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#confirm"),
      ]);
      await joined.saveAs("/tmp/" + shape + "-connected.stl");
      await p.getByRole("button", { name: "Separate", exact: true }).click();
    }
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.fill('input[aria-label="Width number"]', "143");
  await p.keyboard.press("Enter");
  await p.click('button[title="Blue"]');
  await p.click("#save");
  console.log(
    await p.evaluate(
      () => JSON.parse(localStorage.padforge).designs[0].design.name,
    ),
  );
  await p.reload();
  await p.waitForSelector("#viewer canvas");
  if ((await p.inputValue('input[aria-label="Width number"]')) !== "143")
    throw Error("Save failed");
  await p.screenshot({ path: "/tmp/phone.png", fullPage: true });
  await p.click("#export");
  const [file] = await Promise.all([
    p.waitForEvent("download", { timeout: 5000 }),
    p.click("#confirm"),
  ]);
  await file.saveAs("/tmp/Custom.stl");
} finally {
  await b.close();
}
