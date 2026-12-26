// Positions are fractions of the original guard bounds, positive Y down.
// Diameter is in mm, independent of changes to the guard's aspect ratio.
export const defaultBolts = [
  { x: -6 / 155, y: -61 / 135, diameter: 44 },
  { x: -20 / 155, y: 62 / 135, diameter: 42 },
];

export function boltCircles(s) {
  return (s.bolts ?? defaultBolts).map(({ x, y, diameter }) => ({
    x: x * s.width,
    y: y * s.length,
    diameter,
  }));
}
