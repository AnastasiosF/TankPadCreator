import * as T from "three";

export function padFinish(type) {
  const carbon = type === "Carbon fiber";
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

export function texturePaths(s, rings) {
  const paths = [];
  const carbon = s.finish === "Carbon fiber";
  const pitch = carbon ? 4.8 : 4;
  const dy = carbon ? pitch : (pitch * Math.sqrt(3)) / 2;
  const limit = Math.ceil(s.width / (2 * pitch));
  for (let j = -Math.ceil(s.length / (2 * dy)); j * dy <= s.length / 2; j++) {
    for (let i = -limit; i <= limit; i++) {
      const x = (i + (carbon ? 0 : (j & 1) / 2)) * pitch,
        y = j * dy;
      if (!inside(rings, x, y)) continue;
      if (carbon) {
        // Alternating diagonal bundles with a printable channel between strands.
        const sign = (i + j) & 1 ? -1 : 1;
        for (const d of [-0.8, 0.8]) {
          paths.push(
            [
              [-1.55, -0.5],
              [1.55, -0.5],
              [1.55, 0.5],
              [-1.55, 0.5],
            ].map(([u, v]) => [
              x + (u - sign * (v + d)) * Math.SQRT1_2,
              y + (sign * u + v + d) * Math.SQRT1_2,
            ]),
          );
        }
      } else {
        const radius = 1.15 + 0.24 * Math.sin(i * 37 + j * 17);
        paths.push(
          Array.from({ length: 10 }, (_, k) => {
            const a = (k * Math.PI) / 5;
            return [x + radius * Math.cos(a), y + radius * Math.sin(a)];
          }),
        );
      }
    }
  }
  return paths;
}
