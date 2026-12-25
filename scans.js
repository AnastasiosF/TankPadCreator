import * as T from "three";
import { STLLoader } from "three/addons/loaders/STLLoader.js";

// Keep the scan on this device. The small catalog record can be read
// independently of the binary data, so only one tank is loaded at a time.
function transaction(mode, action) {
  return new Promise((resolve, reject) => {
    const db = indexedDB.open("padforge-tanks", 1);
    db.onupgradeneeded = () => db.result.createObjectStore("scans");
    db.onerror = () => reject(db.error);
    db.onsuccess = () => {
      const tx = db.result.transaction("scans", mode);
      const result = action(tx.objectStore("scans"));
      tx.oncomplete = () => {
        db.result.close();
        resolve(result.result);
      };
      tx.onabort = () => {
        db.result.close();
        reject(tx.error);
      };
    };
  });
}
export async function registerScan(file, title) {
  if (!file?.size || file.size > 50 * 1024 * 1024)
    throw Error("Choose a tank STL up to 50 MB.");
  const data = await file.arrayBuffer();
  let geometry;
  try {
    geometry = new STLLoader().parse(data);
    geometry.computeBoundingBox();
  } catch {
    throw Error("Cannot read this STL. Check the file format.");
  }
  const size = geometry.boundingBox.getSize(new T.Vector3());
  geometry.dispose();
  if (!(
    size.x > 140 &&
    size.x < 900 &&
    size.y > 220 &&
    size.y < 1200 &&
    size.z > 65 &&
    size.z < 750
  ))
    throw Error(
      "Check tank dimensions and STL units. Use millimeters, Z up, +Y forward.",
    );
  const id = crypto.randomUUID();
  const scan = {
    id,
    name: title.trim() + " · tank scan",
    scan: true,
    width: 100,
    length: 145,
    shift: [0, 0],
    angle: 0.45,
    side: [130, 76],
    sideCenter: [size.y * 0.21, -size.z * 0.24],
    radius: size.x * 0.37,
    scaleLength: Math.max(size.x, size.y) * 1.25,
    z: size.z * 0.85,
    y: -size.y * 0.21,
  };
  await transaction("readwrite", (store) => store.put(data, id));
  return scan;
}
export async function loadScan(spec) {
  const bytes = await transaction("readonly", (store) => store.get(spec.id));
  if (!bytes) throw Error("Scan unavailable on this device");
  const geometry = new STLLoader().parse(bytes);
  geometry.computeBoundingBox();
  const mid = geometry.boundingBox.getCenter(new T.Vector3());
  geometry.translate(
    -mid.x,
    -mid.y - spec.y,
    -geometry.boundingBox.min.z - spec.z,
  );
  geometry.computeVertexNormals();
  return new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      color: 0x42658b,
      roughness: 0.48,
      side: T.DoubleSide,
    }),
  );
}
