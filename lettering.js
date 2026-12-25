import * as T from "three";
import opentype from "opentype.js";
import fontURL from "@fontsource/inter/files/inter-latin-700-normal.woff?url";

import barlow from "@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff?url";
import orbitron from "@fontsource/orbitron/files/orbitron-latin-700-normal.woff?url";
import slab from "@fontsource/roboto-slab/files/roboto-slab-latin-700-normal.woff?url";
import mono from "@fontsource/space-mono/files/space-mono-latin-700-normal.woff?url";
import dejavu from "dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf?url";
const urls = {
  "DejaVu Sans": dejavu,
  Inter: fontURL,
  "Barlow Condensed": barlow,
  Orbitron: orbitron,
  "Roboto Slab": slab,
  "Space Mono": mono,
};
export const fontNames = Object.keys(urls);
const fonts = Object.fromEntries(
  await Promise.all(
    fontNames.map(async (name) => {
      const bytes = await (await fetch(urls[name])).arrayBuffer();
      const font = opentype.parse(bytes);
      const face = new FontFace("Pad " + name, bytes);
      document.fonts.add(await face.load());
      return [name, font];
    }),
  ),
);
export const supported = (value, name = "Inter") =>
  [...value].every((c) => fonts[name].charToGlyphIndex(c) !== 0);
export function textPaths(value, name = "Inter") {
  const font = fonts[name];
  const path = new T.ShapePath();
  for (const c of font.getPath(value, 0, 0, 100, { kerning: true }).commands) {
    switch (c.type) {
      case "M":
        path.moveTo(c.x, -c.y);
        break;
      case "L":
        path.lineTo(c.x, -c.y);
        break;
      case "Q":
        path.quadraticCurveTo(c.x1, -c.y1, c.x, -c.y);
        break;
      case "C":
        path.bezierCurveTo(c.x1, -c.y1, c.x2, -c.y2, c.x, -c.y);
        break;
      case "Z":
        path.currentPath.closePath();
    }
  }
  return path.toShapes().flatMap((shape) =>
    [shape, ...shape.holes].map((ring, i) =>
      orient(
        ring.getPoints(8).map((p) => [p.x, -p.y]),
        i === 0,
      ),
    ),
  );
}
export function orient(points, outer) {
  const area = points.reduce((sum, [x, y], i) => {
    const [u, v] = points[(i + 1) % points.length];
    return sum + x * v - y * u;
  }, 0);
  return area > 0 === outer ? points : points.reverse();
}
