import { boltCircles } from "./bolts";
import { padFinish, texturePaths, textureInset } from "./finishes";
import { adventure, firstAdventure, tread } from "./adventure";
import { layout, transformed } from "./artwork";
import * as T from "three";
import { STLExporter } from "three/addons/exporters/STLExporter.js";
import { library } from "./geometry";

const mirror = (pts) => [
  ...pts,
  ...pts
    .slice()
    .reverse()
    .filter(([x]) => x)
    .map(([x, y]) => [-x, y]),
];
export function sideOutline(shape) {
  if (shape >= firstAdventure)
    return adventure[shape - firstAdventure].sides[0];
  return [
    [
      [-78, 20],
      [-37, 45],
      [55, 41],
      [80, 18],
      [64, -27],
      [12, -44],
      [-52, -32],
    ],
    [
      [-80, 14],
      [-58, 40],
      [56, 40],
      [80, 14],
      [76, -18],
      [45, -40],
      [-60, -31],
    ],
    [
      [-80, 6],
      [-60, 32],
      [-15, 45],
      [51, 37],
      [80, 15],
      [68, -12],
      [10, -43],
      [-45, -35],
    ],
    [
      [-80, -25],
      [-70, 30],
      [-40, 44],
      [60, 44],
      [80, 25],
      [80, -25],
      [60, -44],
      [-52, -44],
    ],
    [
      [-80, 0],
      [-50, 40],
      [50, 40],
      [80, 0],
      [50, -40],
      [-50, -40],
    ],
    [
      [-80, 38],
      [55, 38],
      [82, 0],
      [55, -38],
      [-80, -38],
      [-64, 0],
    ],
  ][shape];
}
export function panels(shape) {
  if (shape >= firstAdventure) return adventure[shape - firstAdventure].center;
  if (shape === 3)
    return [
      mirror([
        [0, 0],
        [47, 0],
        [60, 18],
        [50, 125],
        [28, 167],
        [0, 184],
      ]),
    ];
  if (shape === 4)
    return [
      mirror([
        [0, 0],
        [55, 0],
        [59, 52],
        [0, 52],
      ]),
      ...[54, 49, 44, 39].map((w, i) =>
        mirror([
          [0, 60 + i * 32],
          [w, 60 + i * 32],
          [w - 4, 84 + i * 32],
          [0, 84 + i * 32],
        ]),
      ),
    ];
  if (shape === 5)
    return [
      mirror([
        [0, 0],
        [60, 0],
        [53, 44],
        [0, 65],
      ]),
      ...[48, 40, 32].map((w, i) =>
        mirror([
          [0, 75 + i * 39],
          [w, 56 + i * 39],
          [w - 4, 83 + i * 39],
          [0, 104 + i * 39],
        ]),
      ),
    ];
  const tour = shape === 1,
    classic = shape === 2;
  const head = mirror([
    [0, 0],
    [40, 0],
    [60, classic ? 6 : 14],
    [55, 38],
    [tour ? 45 : 32, 45],
    [20, 55],
    [0, 55],
  ]);
  const parts = [head];
  const widths = tour
    ? [53, 49, 45, 39]
    : classic
      ? [53, 45, 38, 31]
      : [47, 40, 34, 28];
  widths.forEach((w, i) => {
    const y = 61 + i * 32,
      d = classic ? 6 : 13;
    parts.push(
      mirror([
        [0, y],
        [19 - i * 3, y],
        [w, y - d],
        [w - 4, y + 9],
        [15 - i * 2, y + 26],
        [0, y + 26],
      ]),
    );
  });
  return parts;
}
function rounded(points, r) {
  const path = new T.Shape();
  const pts = points.map(([x, y]) => new T.Vector2(x, -y));
  pts.forEach((p, i) => {
    const towards = (q) =>
      p.clone().lerp(q, Math.min(0.46, r / p.distanceTo(q)));
    const a = towards(pts.at(i - 1)),
      b = towards(pts[(i + 1) % pts.length]);
    if (i === 0) path.moveTo(a.x, a.y);
    else path.lineTo(a.x, a.y);
    path.quadraticCurveTo(p.x, p.y, b.x, b.y);
  });
  path.closePath();
  return path;
}
// The widest ring of each bevel defines the footprint. A vertical gap is
// the minimum distance between the two profiles at a shared X coordinate.
const templates = new Map();
function sectionTemplates(shape) {
  if (templates.has(shape)) return templates.get(shape);
  const result = panels(shape).map((points) => {
    const geo = new T.ExtrudeGeometry(rounded(points, 5), {
      depth: 1.2,
      bevelSegments: 4,
      bevelSize: 1.05,
      bevelThickness: 1.05,
      curveSegments: 5,
    });
    geo.computeBoundingBox();
    const box = geo.boundingBox,
      p = geo.attributes.position,
      edges = [];
    for (let i = 0; i < p.count; i += 3) {
      for (let j = 0; j < 3; j++) {
        const a = i + j,
          b = i + ((j + 1) % 3);
        if (Math.abs(p.getZ(a)) < 1e-5 && Math.abs(p.getZ(b)) < 1e-5)
          edges.push([
            p.getX(a),
            box.max.y - p.getY(a),
            p.getX(b),
            box.max.y - p.getY(b),
          ]);
      }
    }
    geo.dispose();
    return {
      edges,
      top: -box.max.y,
      width: box.max.x - box.min.x,
      length: box.max.y - box.min.y,
    };
  });
  templates.set(shape, result);
  return result;
}
function separation(a, b) {
  let delta = -Infinity;
  for (const [x, y, u, v] of a)
    for (const [l, t, r, d] of b) {
      const min = Math.max(Math.min(x, u), Math.min(l, r)),
        max = Math.min(Math.max(x, u), Math.max(l, r));
      if (max < min) continue;
      for (const at of [min, max]) {
        const bottom =
          x === u ? Math.max(y, v) : y + ((at - x) / (u - x)) * (v - y);
        const top =
          l === r ? Math.min(t, d) : t + ((at - l) / (r - l)) * (d - t);
        delta = Math.max(delta, bottom - top);
      }
    }
  return delta;
}
export function sectionLayout(s, dimensions = s.sections) {
  const base = sectionTemplates(s.shape);
  const kx = s.width / Math.max(...base.map((p) => p.width));
  const ky = s.length / (base.at(-1).top + base.at(-1).length - base[0].top);
  const rows = [],
    profiles = [];
  base.forEach((p, i) => {
    const width = dimensions?.[i].width ?? p.width * kx,
      length = dimensions?.[i].length ?? p.length * ky;
    const sx = width / p.width,
      sy = length / p.length;
    profiles.push(p.edges.map((e) => e.map((v, j) => v * (j % 2 ? sy : sx))));
    const step = i ? separation(profiles[i - 1], profiles[i]) : 0;
    const gap =
      dimensions?.[i].gap ?? (i ? (p.top - base[i - 1].top) * ky - step : 0);
    const top = i ? rows[i - 1].top + step + gap : 0;
    rows.push({ width, length, gap, top, sx, sy, offset: p.top * sy - top });
  });
  return {
    rows,
    width: Math.max(...rows.map((p) => p.width)),
    length: rows.at(-1).top + rows.at(-1).length,
  };
}
export function adjustSections(s, sections) {
  const { width, length } = sectionLayout(s, sections);
  return { width, length, sections };
}

export function build(s, reverse = false) {
  const group = new T.Group();
  const dark = new T.MeshStandardMaterial({ color: 0x191b1e, roughness: 0.48 });
  const face = padFinish(s.finish);
  const accent = new T.MeshStandardMaterial({
    color: s.color,
    roughness: 0.38,
  });
  let section = 0;
  const add = (pts, r, z, end, b, mat) => {
    const geo = new T.ExtrudeGeometry(rounded(pts, r), {
      depth: end - z - 2 * b,
      bevelSegments: 4,
      bevelSize: b,
      bevelThickness: b,
      curveSegments: 5,
    });
    if (z === 0) {
      // ExtrudeGeometry bevels both ends. Flatten the lower rings onto the
      // widest footprint before bending, leaving the upper bevel intact.
      const positions = geo.attributes.position;
      for (let i = 0; i < positions.count; i++) {
        const height = positions.getZ(i);
        positions.setZ(i, height <= 0 ? 0 : height + b);
      }
      geo.computeVertexNormals();
    } else {
      geo.translate(0, 0, z + b);
    }
    const child = new T.Mesh(geo, mat);
    child.userData.section = section;
    child.userData.decoration = z > 0 && mat !== face;
    group.add(child);
  };
  function decorate(side, cy) {
    if (!s.text && !s.logo)
      tread(s.shape, side, cy, (points, r, bright) =>
        add(points, r, 4.3, 5, 0.18, bright ? accent : dark),
      );
  }
  if (s.placement && s.placement !== "Center") {
    const design = adventure[s.shape - firstAdventure];
    const radius = design?.radius ?? [9, 18, 33, 12, 8, 6][s.shape];
    for (const outline of design?.sides ?? [sideOutline(s.shape)]) {
      add(outline, radius, 0, 3.3, 1.05, dark);
      const mid =
        design?.sides.length > 1
          ? (Math.min(...outline.map((p) => p[1])) +
              Math.max(...outline.map((p) => p[1]))) /
            2
          : 0;
      add(
        // Keep both tiers aligned along narrow trim and heel guard recesses.
        design?.rightOnly || design?.alignTiers
          ? outline
          : outline.map(([x, y]) => [x * 0.94, mid + (y - mid) * 0.89]),
        radius,
        3,
        4.6,
        0.48,
        face,
      );
    }
    if (design) decorate(true, 0);
    else if (!s.text && !s.logo)
      for (let i = 0; i < 5; i++) {
        const x = -51 + i * 21,
          h = [13, 19, 23, 21, 15][i];
        add(
          [
            [x, -h],
            [x + 5, -h],
            [x + 15, h],
            [x + 10, h],
          ],
          2,
          4.3,
          5,
          0.18,
          accent,
        );
      }
  } else {
    panels(s.shape).forEach((p, i) => {
      section = i;
      add(p, 5, 0, 3.3, 1.05, dark);
      if (s.shape >= 3) {
        const cy =
          (Math.min(...p.map((v) => v[1])) + Math.max(...p.map((v) => v[1]))) /
          2;
        add(
          p.map(([x, y]) => [x * 0.92, cy + (y - cy) * (i ? 0.78 : 0.91)]),
          4,
          3,
          4.6,
          0.48,
          face,
        );
        if (s.shape >= firstAdventure) decorate(false, cy);
        else if (i && !s.logo && !s.text) {
          const y = s.shape === 4 ? cy : cy + 9;
          add(
            [
              [-15, y - 2],
              [15, y - 2],
              [12, y + 2],
              [-12, y + 2],
            ],
            1,
            4.3,
            5,
            0.18,
            accent,
          );
        }
        return;
      }
      const cy = i ? 74 + (i - 1) * 32 : 26;
      add(
        p.map(([x, y]) => [x * 0.94, cy + (y - cy) * (i ? 0.83 : 0.91)]),
        4,
        3,
        4.6,
        0.48,
        face,
      );
      const stripe = i
        ? [
            [19 - i * 2, cy - 10],
            [p[2][0] - 3, cy - (s.shape === 2 ? 15 : 21)],
            [p[2][0] - 4, cy - (s.shape === 2 ? 10 : 15)],
            [19 - i * 2, cy - 7],
          ]
        : [
            [27, 5],
            [39, 5],
            [55, s.shape === 2 ? 9 : 16],
            [53, 25],
            [49, s.shape === 2 ? 13 : 19],
          ];
      if (!s.text && !s.logo)
        for (const side of [-1, 1])
          add(
            stripe.map(([x, y]) => [side * x, y]),
            0.9,
            4.3,
            5,
            0.18,
            accent,
          );
    });
    section = 0;
    if (s.shape < firstAdventure && !s.text && !s.logo)
      for (let j = 0; j < 3; j++) {
        const x = j * 6 - 11;
        add(
          [
            [x + 7, 17],
            [x + 11, 17],
            [x + 3, 33],
            [x - 1, 33],
          ],
          0.45,
          4.3,
          5,
          0.15,
          accent,
        );
      }
  }
  const segmented = s.placement === "Center" && panels(s.shape).length > 1;
  const rows = segmented ? sectionLayout(s).rows : [];
  if (segmented) {
    for (const child of group.children) {
      const { sx, sy, offset } = rows[child.userData.section];
      child.geometry.scale(sx, sy, 1);
      child.geometry.translate(0, offset, 0);
    }
  }
  group.userData = { design: s, reverse, accent, face, dark };
  // Overhanging artwork must never change the pad's physical dimensions.
  const box = new T.Box3();
  for (const child of group.children) {
    if (!child.userData.decoration) box.expandByObject(child);
  }
  const size = box.getSize(new T.Vector3()),
    center = box.getCenter(new T.Vector3());
  // Add the spine before the solid union and surface projection. Its underside
  // is flush with the panels and its width is independent of pad scaling.
  if (segmented && s.connected) {
    const zScale = s.thickness / (s.text || s.logo ? 4.6 : 5);
    const height = s.bridgeThickness / zScale;
    const bevel = Math.min(0.35, height * 0.24);
    const half = (s.bridgeWidth * size.x) / (2 * s.width) - bevel;
    const start = rows[0].length * 0.55;
    const end = rows.at(-1).top + rows.at(-1).length * 0.65;
    add(
      [
        [-half, start],
        [half, start],
        [half, end],
        [-half, end],
      ],
      3,
      0,
      height,
      bevel,
      dark,
    );
  }
  group.children.forEach((m) => {
    m.geometry.translate(-center.x, -center.y, 0);
    m.geometry.scale(
      s.width / size.x,
      s.length / size.y,
      s.thickness / (s.text || s.logo ? 4.6 : 5),
    );
  });
  return group;
}

// Union before bending so material boundaries share vertices and each
// segment has a closed underside. Preserve face origins for preview colors.
export function printableMesh(group) {
  const materials = [],
    byId = new Map();
  const { Mesh, Manifold } = library,
    parts = [];
  try {
    const { design: s, reverse, accent, dark } = group.userData;
    const keep = (obj) => {
      parts.push(obj);
      return obj;
    };
    const body = [],
      decorations = [];
    for (const child of group.children) {
      const a = child.geometry.attributes.position;
      const mesh = new Mesh({
        numProp: 3,
        vertProperties: a.array,
        triVerts: Uint32Array.from({ length: a.count }, (_, i) => i),
      });
      const raw = new Manifold(mesh.merge());
      const part = keep(raw.asOriginal());
      raw.delete();
      if (!materials.includes(child.material)) materials.push(child.material);
      const index = materials.indexOf(child.material);
      byId.set(part.originalID(), index);
      if (child.userData.decoration) decorations.push({ part, index });
      else body.push(part);
    }
    let base = keep(Manifold.union(body));
    if (
      s.placement === "Right" &&
      adventure[s.shape - firstAdventure]?.rightOnly
    ) {
      group.userData.stock = keep(base.slice(0.001)).toPolygons();
      for (const { x, y, diameter } of boltCircles(s)) {
        const r = diameter / 2;
        const cylinder = keep(Manifold.cylinder(s.thickness + 2, r, r, 96));
        const cutter = keep(cylinder.translate([x, -y, -1]));
        const tool = keep(cutter.asOriginal());
        byId.set(tool.originalID(), materials.indexOf(dark));
        base = keep(base.subtract(tool));
      }
      // Discard any slivers isolated by a cut crossing a corner.
      const pieces = base.decompose().map(keep);
      if (pieces.length > 1)
        base = pieces.reduce((a, b) => (a.volume() > b.volume() ? a : b));
    }
    // Base contact outline includes bridges and gaps, before tank projection.
    group.userData.marks = [];
    group.userData.relief = [];
    group.userData.footprint = keep(base.slice(0.001)).toPolygons();
    const faceZ = s.text || s.logo ? s.thickness : (s.thickness * 4.6) / 5;
    // Slice after sizing each section. Keep a physical rim around the
    // printable face, including along panel gaps and rounded corners.
    const surface = keep(base.slice(faceZ - 0.001));
    const top = keep(surface.offset(-0.75));
    group.userData.outlines = top
      .toPolygons()
      .map((ring) => ring.map(([x, y]) => [x, -y]));
    let solid = base;
    if (decorations.length) {
      const mask = keep(top.extrude(s.thickness + 1));
      const pieces = [base];
      for (const { part, index } of decorations) {
        const clipped = keep(part.intersect(mask));
        if (clipped.isEmpty()) continue;
        const detail = keep(clipped.asOriginal());
        byId.set(detail.originalID(), index);
        pieces.push(detail);
      }
      solid = keep(Manifold.union(pieces));
    }
    if (s.text || s.logo) {
      const cuts = [];
      const pieces = [base];
      if (!materials.includes(accent)) materials.push(accent);
      for (const item of layout(s)) {
        const paths = transformed(item, s, reverse);
        // The left grip is reflected after bending. Pre-flip each mark about its own center.
        if (reverse) paths.forEach((p) => p.reverse());
        const art = keep(new library.CrossSection(paths));
        const clean = keep(art.simplify(0.035));
        const clipped = keep(top.intersect(clean));
        if (clipped.area() < 0.01) {
          group.userData.missing = item.key;
          continue;
        }
        const engraved = s[item.key + "Mode"] === "Engraved";
        group.userData.marks.push({ engraved, rings: clipped.toPolygons() });
        const amount = s[item.key + "Amount"];
        // Cut through any overlapping relief. Heights and depths share the pad face datum.
        const tool = keep(clipped.extrude(amount + (engraved ? 2.1 : 0.1)));
        const placed = keep(
          tool.translate([0, 0, s.thickness - (engraved ? amount : 0.1)]),
        );
        const part = keep(placed.asOriginal());
        byId.set(part.originalID(), materials.indexOf(accent));
        if (engraved) cuts.push(part);
        else pieces.push(part);
      }
      if (pieces.length > 1) solid = keep(Manifold.union(pieces));
      for (const cut of cuts) solid = keep(solid.subtract(cut));
    }

    // Include the template's own raised ribs even with the Matte finish.
    if (decorations.length && !s.text && !s.logo)
      group.userData.relief = keep(solid.slice(faceZ + 0.01)).toPolygons();
    if (s.textureHeight > 0 && s.finish !== "Matte") {
      const z = faceZ;
      const faceSlice = keep(solid.slice(z - 0.01));
      const raised = keep(solid.slice(z + 0.01));
      const exposed = keep(faceSlice.subtract(raised));
      const inset = keep(exposed.offset(-textureInset(s)));
      const paths = texturePaths(s, inset.toPolygons());
      if (paths.length) {
        const pattern = keep(new library.CrossSection(paths));
        group.userData.relief = group.userData.relief.concat(
          pattern.toPolygons(),
        );
        const texture = keep(pattern.extrude(s.textureHeight + 0.05));
        const placed = keep(texture.translate([0, 0, z - 0.05]));
        const relief = keep(placed.asOriginal());
        byId.set(relief.originalID(), materials.indexOf(dark));
        solid = keep(solid.add(relief));
      }
    }
    if (solid.status() !== "NoError") throw Error(solid.status());
    const refined = solid.refineToLength(2);
    parts.push(refined);
    const { vertProperties, triVerts, runIndex, runOriginalID } =
      refined.getMesh();
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(vertProperties, 3));
    geo.setIndex(new T.BufferAttribute(triVerts, 1));
    const uv = new Float32Array((vertProperties.length / 3) * 2);
    for (let i = 0; i < uv.length / 2; i++) {
      uv[2 * i] = vertProperties[i * 3];
      uv[2 * i + 1] = vertProperties[i * 3 + 1];
    }
    geo.setAttribute("uv", new T.BufferAttribute(uv, 2));
    runOriginalID.forEach((id, i) => {
      if (!byId.has(id)) throw Error("Missing material for pad face");
      geo.addGroup(runIndex[i], runIndex[i + 1] - runIndex[i], byId.get(id));
    });
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, materials);
    mesh.userData.missing = group.userData.missing;
    mesh.userData.original = vertProperties.slice();
    return mesh;
  } finally {
    parts.forEach((p) => p.delete());
  }
}

// The preview's axis and camera orient the bike for display. Only serialize
// local millimetre coordinates so orbiting cannot change the print.
export function exportPad(meshes) {
  if (!meshes?.length) throw Error("No printable tank surface");
  const local = new T.Group();
  meshes.forEach((mesh) => {
    const copy = new T.Mesh(mesh.geometry, mesh.material);
    if (meshes.length > 1) copy.applyMatrix4(mesh.matrix);
    local.add(copy);
  });
  local.updateMatrixWorld(true);
  return new Blob([new STLExporter().parse(local, { binary: true })], {
    type: "model/stl",
  });
}
