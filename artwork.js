import { contours } from "d3-contour";
import { textPaths, orient } from "./lettering";

export async function traceLogo(file) {
  if (!file || file.size > 5242880)
    throw Error("Choose a PNG, JPEG, WebP or SVG under 5 MB.");
  const image = new Image(),
    url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    const scale = 220 / Math.max(image.naturalWidth, image.naturalHeight);
    const c = document.createElement("canvas"),
      w = (c.width = Math.max(1, Math.round(image.naturalWidth * scale))),
      h = (c.height = Math.max(1, Math.round(image.naturalHeight * scale)));
    const ctx = c.getContext("2d");
    ctx.drawImage(image, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    const transparent = data.some((v, i) => i % 4 === 3 && v < 80);
    const mask = Array.from({ length: w * h }, (_, i) => {
      const [r, g, b, a] = data.subarray(4 * i, 4 * i + 4);
      return transparent
        ? a / 255
        : 1 - (r * 0.299 + g * 0.587 + b * 0.114) / 255;
    });
    const polygons = contours().size([w, h]).thresholds([0.5])(mask)[0]
      .coordinates;
    const paths = polygons.flatMap((poly) =>
      poly.map((p, i) => orient(p, i === 0)),
    );
    const count = paths.reduce((sum, p) => sum + p.length, 0);
    if (count < 6 || mask.every((v) => v >= 0.5))
      throw Error("Use a transparent background or a dark logo on white.");
    if (count > 7500 || paths.length > 100)
      throw Error("Too much detail. Choose a simpler logo.");
    return { name: file.name, paths };
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Artwork coordinates are millimeters from the center, with Y pointing down.
export function layout(s) {
  const both = s.logo && s.text,
    side = s.placement !== "Center";
  return ["logo", "text"]
    .filter((key) => s[key])
    .map((key) => {
      const paths = key === "text" ? textPaths(s.text, s.font) : s.logo.paths;
      const all = paths.flat(),
        xs = all.map((p) => p[0]),
        ys = all.map((p) => p[1]);
      const x0 = Math.min(...xs),
        y0 = Math.min(...ys),
        w = Math.max(...xs) - x0,
        h = Math.max(...ys) - y0;
      const width = s.width * (both ? (key === "logo" ? 0.2 : 0.44) : 0.59);
      const factor = Math.min(width / w, (s.length * (side ? 0.37 : 0.16)) / h);
      const initial = {
        x: both ? (key === "logo" ? -0.25 : 0.115) : 0,
        y: side ? 0 : -0.355,
        angle: 0,
        scale: 1,
      };
      const pose = s[key + "Pose"] || initial;
      return {
        key,
        initial,
        pose,
        w: w * factor,
        h: h * factor,
        paths: paths.map((r) =>
          r.map(([x, y]) => [
            (x - x0 - w / 2) * factor,
            (y - y0 - h / 2) * factor,
          ]),
        ),
      };
    });
}
export function transformed(item, s, reverse) {
  const { x, y, angle, scale } = item.pose,
    r = (angle * Math.PI) / 180,
    c = Math.cos(r),
    d = Math.sin(r);
  return item.paths.map((path) =>
    path
      .map(([u, v]) => [
        x * s.width + scale * (u * c - v * d) * (reverse ? -1 : 1),
        -y * s.length - scale * (u * d + v * c),
      ])
      .reverse(),
  );
}
