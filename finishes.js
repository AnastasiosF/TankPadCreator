import * as T from "three";

export function padFinish(type) {
  const carbon = type === "Stripped steel";
  return new T.MeshStandardMaterial({
    color: carbon ? 0x393e45 : type === "Matte" ? 0x34363a : 0x505359,
    roughness: carbon ? 0.39 : type === "Matte" ? 0.94 : 0.75,
    metalness: carbon ? 0.22 : 0,
    flatShading: type !== "Matte",
    envMapIntensity: 0.38,
  });
}

// Keep entire tread elements inside the inset face. The even-odd test
// handles disconnected panels and holes left by artwork and raised ribs.
function inside(rings, x, y) {
  let hit = false;
  for (const ring of rings) {
    let a = ring.at(-1);
    for (const b of ring) {
      if (
        a[1] > y !== b[1] > y &&
        x < a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])
      )
        hit = !hit;
      a = b;
    }
  }
  return hit;
}

// Nominal motif width and clear spacing in millimeters.
export const patterns = {
  "Stripped steel": [4, 0.8],
  "Rubber grain": [2.8, 1.2],
  Honeycomb: [6, 0.6],
  Diamond: [5, 1],
  Chevron: [8, 1],
};
export function patternSettings(s) {
  const [size, spacing] = patterns[s.finish] || [0, 0];
  return s.patterns?.[s.finish] ?? { size, spacing };
}
export function textureInset(s) {
  const { size } = patternSettings(s);
  // Radius of the enclosing circle, plus clearance for edges and artwork.
  return (
    size *
      (s.finish === "Honeycomb"
        ? 1 / Math.sqrt(3)
        : s.finish === "Chevron"
          ? 0.6
          : 0.51) +
    0.4
  );
}

export function texturePaths(s, rings) {
  const paths = [];
  const { size, spacing } = patternSettings(s);
  const pitch = size + spacing;
  const r = size / 2;
  const stagger = s.finish === "Honeycomb" || s.finish === "Rubber grain";
  const dy = stagger
    ? (pitch * Math.sqrt(3)) / 2
    : s.finish === "Chevron"
      ? size * 0.56 + spacing
      : pitch;
  const limit = Math.ceil(s.width / (2 * pitch));
  for (let j = -Math.ceil(s.length / (2 * dy)); j * dy <= s.length / 2; j++) {
    for (let i = -limit; i <= limit; i++) {
      const x = (i + (stagger ? (j & 1) / 2 : 0)) * pitch,
        y = j * dy;
      if (!inside(rings, x, y)) continue;
      const polygon = (n, radius, angle = 0) =>
        Array.from({ length: n }, (_, k) => {
          const a = angle + (k * 2 * Math.PI) / n;
          return [x + radius * Math.cos(a), y + radius * Math.sin(a)];
        });
      switch (s.finish) {
        case "Honeycomb": {
          const radius = size / Math.sqrt(3);
          paths.push(
            polygon(6, radius, Math.PI / 6),
            polygon(6, radius * 0.66, Math.PI / 6).reverse(),
          );
          break;
        }
        case "Diamond":
          paths.push([
            [x, y - r],
            [x + r, y],
            [x, y + r],
            [x - r, y],
          ]);
          break;
        case "Chevron":
          paths.push(
            [
              [-1, -0.56],
              [0, 0.1],
              [1, -0.56],
              [1, -0.1],
              [0, 0.56],
              [-1, -0.1],
            ].map(([u, v]) => [x + r * u, y + r * v]),
          );
          break;
        case "Stripped steel": {
          const sign = (i + j) & 1 ? -1 : 1;
          const scale = (size / 4) * Math.SQRT1_2;
          for (const d of [-0.8, 0.8]) {
            paths.push(
              [
                [-1.55, -0.5],
                [1.55, -0.5],
                [1.55, 0.5],
                [-1.55, 0.5],
              ].map(([u, v]) => [
                x + (u - sign * (v + d)) * scale,
                y + (sign * u + v + d) * scale,
              ]),
            );
          }
          break;
        }
        case "Rubber grain":
          paths.push(
            polygon(10, r * (0.83 + 0.17 * Math.sin(i * 37 + j * 17))),
          );
      }
    }
  }
  return paths;
}
