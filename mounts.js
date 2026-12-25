import * as T from "three";
import { tankSurface } from "./surface";

// Bike space is right, forward, up. Each patch has a local XY plane
// whose positive Z axis points away from the contacted tank surface.
export function patchFrame(spec, sign) {
  if (!sign) return new T.Matrix4().makeRotationX(spec.angle);
  const [forward, up] = spec.sideCenter || [90, -95];
  return new T.Matrix4()
    .makeBasis(
      new T.Vector3(0, sign, 0),
      new T.Vector3(0, 0, 1),
      new T.Vector3(sign, 0, 0),
    )
    .setPosition(sign * (spec.radius || 145), forward, up);
}
export function samplePatch(bike, spec, sign) {
  const frame = patchFrame(spec, sign);
  return tankSurface(bike, frame.clone().invert());
}
