import * as T from "three";

// Rasterize the visible surface in the local tank tangent plane once per model.
// Depth samples are spaced 1 mm apart. Skip the engine and distant bodywork.
export function tankSurface(root, inverse = new T.Matrix4()) {
  const N = 401,
    half = 200,
    depth = new Float32Array(N * N).fill(-150);
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  root.updateMatrixWorld(true);
  root.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const {
      index,
      attributes: { position: p },
    } = mesh.geometry;
    for (
      let instance = 0;
      instance < (mesh.isInstancedMesh ? mesh.count : 1);
      instance++
    ) {
      const matrix = inverse.clone().multiply(mesh.matrixWorld);
      if (mesh.isInstancedMesh) {
        const transform = new T.Matrix4();
        mesh.getMatrixAt(instance, transform);
        matrix.multiply(transform);
      }
      function read(v, i) {
        return v
          .fromBufferAttribute(p, index ? index.getX(i) : i)
          .applyMatrix4(matrix);
      }
      for (let i = 0; i < (index || p).count; i += 3) {
        read(a, i);
        read(b, i + 1);
        read(c, i + 2);
        if (Math.max(a.z, b.z, c.z) < -140 || Math.min(a.z, b.z, c.z) > 100)
          continue;
        const x0 = Math.max(-half, Math.ceil(Math.min(a.x, b.x, c.x))),
          x1 = Math.min(half, Math.floor(Math.max(a.x, b.x, c.x)));
        const y0 = Math.max(-half, Math.ceil(Math.min(a.y, b.y, c.y))),
          y1 = Math.min(half, Math.floor(Math.max(a.y, b.y, c.y)));
        if (x0 > x1 || y0 > y1) continue;
        b.sub(a);
        c.sub(a);
        const det = b.x * c.y - c.x * b.y;
        if (Math.abs(det) < 1e-8) continue;
        for (let y = y0; y <= y1; y++)
          for (let x = x0; x <= x1; x++) {
            const u = ((x - a.x) * c.y - (y - a.y) * c.x) / det,
              v = ((y - a.y) * b.x - (x - a.x) * b.y) / det;
            if (u < 0 || v < 0 || u + v > 1) continue;
            const k = (y + half) * N + x + half;
            depth[k] = Math.max(depth[k], a.z + b.z * u + c.z * v);
          }
      }
    }
  });
  const sample = (x, y) => {
    if (Math.abs(x) >= half - 1 || Math.abs(y) >= half - 1) return NaN;
    const i = Math.floor(x),
      j = Math.floor(y),
      k = (j + half) * N + i + half;
    return T.MathUtils.lerp(
      T.MathUtils.lerp(depth[k], depth[k + 1], x - i),
      T.MathUtils.lerp(depth[k + N], depth[k + N + 1], x - i),
      y - j,
    );
  };
  sample.grid = depth;
  return sample;
}
export function positionPad(pad, height, { x, y, rotation }, sign = 0) {
  const r = (rotation * Math.PI) / 180,
    cos = Math.cos(r),
    sin = Math.sin(r);
  const m = pad;
  let valid = true;
  const p = m.geometry.attributes.position,
    src = m.userData.original;
  for (let i = 0; i < p.count; i++) {
    const a = src[i * 3],
      b = src[i * 3 + 1],
      u = (sign || 1) * (x + a * cos - b * sin),
      v = y + b * cos + a * sin;
    const z = height(u, v);
    if (!Number.isFinite(z) || z <= -135 || z > 95) valid = false;
    p.setXYZ(i, u, v, (Number.isFinite(z) ? z : 0) + src[i * 3 + 2]);
  }
  // Reject discontinuities at panel gaps or a jump onto another part of the bike.
  const indices = m.geometry.index.array;
  for (let i = 0; valid && i < indices.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = indices[i + j],
        b = indices[i + ((j + 1) % 3)];
      const dz = p.getZ(a) - p.getZ(b) - (src[a * 3 + 2] - src[b * 3 + 2]);
      if (
        Math.abs(dz) >
        1 + 3 * Math.hypot(p.getX(a) - p.getX(b), p.getY(a) - p.getY(b))
      )
        valid = false;
    }
  }
  p.needsUpdate = true;
  m.geometry.computeVertexNormals();
  m.geometry.computeBoundingSphere();
  return valid;
}
