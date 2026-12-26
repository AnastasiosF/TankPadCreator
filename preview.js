import { loadScan } from "./scans";
import * as T from "three";

import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { build, printableMesh } from "./model";
import { samplePatch, patchFrame } from "./mounts";
import { positionPad } from "./surface";

function dispose(group, materials = true) {
  group?.removeFromParent();
  group?.traverse((m) => {
    if (!m.isMesh) return;
    m.geometry.dispose();
    if (materials) {
      for (const prop of Object.values(m.material))
        if (prop?.isTexture) prop.dispose();
      m.material.dispose();
    }
  });
}

export function createPreview(el, notify, onMove, onZoom, thumbnail) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.85;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  el.append(renderer.domElement);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 1, 12000);
  camera.up.set(0, 0, 1);
  const room = new RoomEnvironment(),
    pmrem = new T.PMREMGenerator(renderer);
  const env = pmrem.fromScene(room);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.75;
  room.dispose();
  pmrem.dispose();
  scene.add(new T.HemisphereLight(0xffffff, 0xaaaabb, 1));
  const key = new T.DirectionalLight(0xffffff, 1.9);
  key.position.set(-2, -3, 5);
  scene.add(key);

  let valid = false,
    flat,
    bike,
    model,
    design,
    version = 0,
    mode = "Tank",
    zoom = 1,
    az = 0.32,
    elev = 0.94,
    geometryKey;
  const patches = [],
    samples = new Map();
  const center = new T.Vector3(),
    axis = new T.Group();
  scene.add(axis);
  const side = () => design?.placement && design.placement !== "Center";
  function draw() {
    const w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h || !flat) return;
    const mounted = mode === "Tank" && bike;
    axis.rotation.x = 0;
    flat.visible = false;
    if (bike) bike.visible = !!mounted;

    for (const { mesh, sign } of patches) {
      mesh.visible = true;
      const matrix = mounted ? patchFrame(model, sign) : new T.Matrix4();
      if (!mounted && patches.length === 2)
        matrix.makeTranslation(
          sign * (design.width * 0.55 + Math.abs(design.x) + 12),
          0,
          0,
        );
      mesh.matrix.copy(matrix);
      mesh.matrixWorldNeedsUpdate = true;
    }
    center.set(0, 0, 0);
    if (mounted && side()) {
      const [y, z] = model.sideCenter;
      center.set(
        patches.length === 2 ? 0 : patches[0].sign * (model.radius || 145),
        y,
        z,
      );
    } else if (bike && !mounted && patches.length === 1)
      center.set((patches[0].sign || 1) * design.x, design.y, 0);
    const span = mounted
      ? side()
        ? 510
        : 470
      : Math.max(
          175,
          design.length * 1.5,
          design.width * (patches.length === 2 ? 2.8 : 1.45),
        );
    const distance =
      span /
      (2 * Math.tan((Math.PI * camera.fov) / 360)) /
      Math.min(1, w / h) /
      zoom;
    camera.position
      .set(
        Math.sin(az) * Math.cos(elev),
        -Math.cos(az) * Math.cos(elev),
        Math.sin(elev),
      )
      .multiplyScalar(distance)
      .add(center);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    camera.lookAt(center);
    renderer.render(scene, camera);
  }
  function view(next) {
    mode = next;
    zoom = 1;
    onZoom(zoom);
    az =
      mode === "Top"
        ? 0
        : mode === "Pad"
          ? 0.38
          : side()
            ? (design.placement === "Right" ? 1 : -1) * 1.32
            : 0.32;
    elev = mode === "Top" ? 1.57 : mode === "Pad" ? 1.03 : side() ? 0.21 : 0.94;
    draw();
  }
  function project() {
    valid = true;
    for (const { mesh, sign } of patches) {
      if (bike && !samples.has(sign)) {
        axis.updateMatrixWorld(true);
        samples.set(sign, samplePatch(bike, model, sign));
      }
      const [dx, dy] = sign || !model ? [0, 0] : model.shift;
      // Approximate two measured edge drops with a quadratic surface.
      const manual = (x, y) =>
        -design.dropX * ((2 * x) / design.width) ** 2 -
        design.dropY * ((2 * y) / design.length) ** 2;
      const fit = positionPad(
        mesh,
        bike ? samples.get(sign) : manual,
        {
          ...design,
          x: bike ? design.x + dx : 0,
          y: bike ? design.y + dy : 0,
          rotation: bike ? design.rotation : 0,
        },
        sign,
      );
      valid = valid && fit;
    }
    const missing = patches.find((p) => p.mesh.userData.missing)?.mesh.userData
      .missing;
    if (missing) {
      valid = false;
      notify("Move the " + missing + " onto the pad to export.");
      return;
    }
    notify(valid ? "" : "Surface gap. Move or resize the pad to export.");
  }
  async function load(spec) {
    const token = ++version;
    thumbnail(null);
    dispose(bike);
    samples.clear();
    bike = null;
    valid = false;
    model = spec;
    if (!spec) {
      notify("");
      return;
    }
    notify("Loading " + spec.name + "…");
    try {
      const asset = await loadScan(spec);
      if (token !== version) {
        dispose(asset);
        return;
      }
      bike = asset;
      axis.add(bike);
      project();
      const thumb = new T.OrthographicCamera(-1260, 1260, 735, -735, 1, 7000);
      thumb.up.set(0, 0, 1);
      if (spec.scan) {
        thumb.zoom = 1900 / spec.scaleLength;
        thumb.updateProjectionMatrix();
      }
      thumb.position.set(3100, -400, 980);
      thumb.lookAt(new T.Vector3(0, -spec.y, -spec.z * 0.45));
      axis.rotation.x = 0;
      flat.visible = false;
      patches.forEach(({ mesh }) => (mesh.visible = false));
      renderer.setSize(300, 175, false);
      renderer.render(scene, thumb);
      thumbnail(renderer.domElement.toDataURL());
      renderer.setSize(el.clientWidth, el.clientHeight);
      draw();
    } catch (err) {
      console.error(err);
      notify("Tank scan unavailable. Export disabled.");
    }
  }
  function clearPads() {
    for (const { mesh } of patches) dispose(mesh, false);
    patches.length = 0;
    dispose(flat);
  }
  function update(s, spec) {
    const changed = design?.placement !== s.placement;
    design = s;
    const key = JSON.stringify([
      s.width,
      s.length,
      s.thickness,
      s.shape,
      s.connected,
      s.bolts,
      s.bridgeWidth,
      s.bridgeThickness,
      s.sections,
      s.color,
      s.finish,
      s.textureHeight,
      s.patterns,
      s.placement,
      s.text,
      s.logo,
      s.logoPose,
      s.textPose,
      s.font,
      s.textMode,
      s.logoMode,
      s.textAmount,
      s.logoAmount,
    ]);
    if (key !== geometryKey) {
      geometryKey = key;
      clearPads();
      flat = build(s);
      axis.add(flat);
      const signs = { Center: [0], Left: [-1], Right: [1], Pair: [-1, 1] }[
        s.placement
      ];
      const base = printableMesh(flat);
      for (const sign of signs) {
        const mesh =
          sign === signs.at(-1)
            ? base
            : new T.Mesh(base.geometry.clone(), base.material);
        mesh.userData.marks = flat.userData.marks;
        mesh.userData.relief = flat.userData.relief;
        mesh.userData.missing = base.userData.missing;
        mesh.userData.original = base.userData.original;
        if (sign === -1 && (s.text || s.logo)) {
          const reversed = build(s, true);
          const readable = printableMesh(reversed);
          mesh.geometry.dispose();
          mesh.geometry = readable.geometry;
          mesh.userData.missing = readable.userData.missing;
          mesh.userData.original = readable.userData.original;
          mesh.userData.marks = reversed.userData.marks;
          mesh.userData.relief = reversed.userData.relief;
          dispose(reversed);
        }
        if (sign === -1) {
          const idx = mesh.geometry.index.array;
          for (let i = 0; i < idx.length; i += 3)
            [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
        }
        mesh.matrixAutoUpdate = false;
        patches.push({ mesh, sign });
        axis.add(mesh);
      }
    }
    if (model !== spec) load(spec);
    if (bike || !spec) project();
    if (changed) view(spec ? "Tank" : "Pad");
    else draw();
  }
  const observer = new ResizeObserver(() => {
    renderer.setSize(el.clientWidth, el.clientHeight);
    draw();
  });
  observer.observe(el);
  function scale(v) {
    zoom = T.MathUtils.clamp(v, 0.45, 4);
    onZoom(zoom);
    draw();
  }
  const ray = new T.Raycaster(),
    plane = new T.Plane();
  function pointerRay(e) {
    const rect = el.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((e.clientY - rect.top) / rect.height) * 2,
      ),
      camera,
    );
  }
  let drag;
  el.onpointerdown = (e) => {
    if (drag || !flat) return;
    pointerRay(e);
    let hit, patch;
    if (mode === "Tank" && bike) {
      hit = ray.intersectObjects(
        patches.map((p) => p.mesh),
        false,
      )[0];
      patch = patches.find((p) => p.mesh === hit?.object);
      // Let a drag that starts between center segments move the whole design.
      if (!hit && !side()) {
        const candidate = patches[0];
        const normal = new T.Vector3(0, 0, 1).transformDirection(
          candidate.mesh.matrixWorld,
        );
        const surface = ray.ray.intersectPlane(
          plane.setFromNormalAndCoplanarPoint(normal, new T.Vector3()),
          new T.Vector3(),
        );
        if (surface) {
          const local = candidate.mesh.worldToLocal(surface.clone());
          if (
            Math.abs(local.x - design.x - model.shift[0]) <
              design.width * 0.35 &&
            Math.abs(local.y - design.y - model.shift[1]) < design.length * 0.5
          ) {
            patch = candidate;
            hit = { point: surface };
          }
        }
      }
    }
    if (hit)
      plane.setFromNormalAndCoplanarPoint(
        new T.Vector3(0, 0, 1).transformDirection(patch.mesh.matrixWorld),
        hit.point,
      );
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      start: design,
      patch,
      p: hit && patch.mesh.worldToLocal(hit.point.clone()),
    };
    el.setPointerCapture(e.pointerId);
  };
  el.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    if (drag.patch) {
      pointerRay(e);
      const intersection = ray.ray.intersectPlane(plane, new T.Vector3());
      if (!intersection) return;
      const p = drag.patch.mesh.worldToLocal(intersection);
      const { start, patch } = drag;
      onMove(
        {
          x: T.MathUtils.clamp(
            Math.round(start.x + (p.x - drag.p.x) * (patch.sign || 1)),
            -35,
            35,
          ),
          y: T.MathUtils.clamp(Math.round(start.y + p.y - drag.p.y), -20, 20),
        },
        false,
      );
    } else {
      az -= (e.clientX - drag.x) * 0.009;
      elev = T.MathUtils.clamp(
        elev + (e.clientY - drag.y) * 0.009,
        -1.54,
        1.569,
      );
      drag.x = e.clientX;
      drag.y = e.clientY;
      draw();
    }
  };
  el.onlostpointercapture = () => {
    if (drag?.patch) onMove({}, true);
    drag = null;
  };
  el.onwheel = (e) => {
    e.preventDefault();
    scale(zoom * Math.exp(-e.deltaY * 0.001));
  };
  return {
    update,
    view,
    zoomBy: (v) => scale(zoom + v),
    footprint: () => ({
      outline: flat.userData.footprint,
      relief: patches.map(({ mesh }) => mesh.userData.relief),
      marks: patches.map(({ mesh }) => mesh.userData.marks),
    }),
    stock: () => flat.userData.stock,
    outlines: () => flat.userData.outlines,
    current: () => {
      if ((model && !bike) || !valid) return null;
      return patches.map(({ mesh, sign }) => {
        const copy = new T.Mesh(mesh.geometry, mesh.material);
        if (model) copy.matrix.copy(patchFrame(model, sign));
        else
          copy.matrix.makeTranslation(sign * (design.width * 0.55 + 12), 0, 0);
        return copy;
      });
    },
    destroy() {
      version++;
      observer.disconnect();
      clearPads();
      dispose(bike);
      env.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
