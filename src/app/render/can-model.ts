import {
  Color,
  Float32BufferAttribute,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Vector2,
} from "three/webgpu";

/** Le contour d'une canette, de bas en haut : rayon et hauteur (m) */
const PROFILE: readonly (readonly [number, number])[] = [
  ...([
    [0, -0.052],
    [0.024, -0.056],
    [0.031, -0.046],
    [0.033, -0.04],
  ] as const),
  ...([
    [0.033, -0.026],
    [0.033, 0.022],
    [0.033, 0.04],
    [0.026, 0.053],
  ] as const),
  ...([
    [0.027, 0.057],
    [0.024, 0.054],
    [0, 0.053],
  ] as const),
];
const LIFT = 0.045;
const [METAL, BODY, BAND] = ["#c9d2d8", "#0f9c94", "#ffd23a"];

/** De métal en haut et en bas, une bande claire au milieu ; le nom du maillage est `W_can` */
export function canModel(): Mesh {
  const shape = new LatheGeometry(
    PROFILE.map(([r, y]) => new Vector2(r, y)),
    12,
  ).toNonIndexed();
  // (elle dépasse du poing)
  shape.translate(0, LIFT, 0);
  const at = shape.getAttribute("position");
  const colors: number[] = [];
  for (let i = 0; i < at.count; i += 3) {
    const y = (at.getY(i) + at.getY(i + 1) + at.getY(i + 2)) / 3 - LIFT;
    const tone = y < -0.041 || y > 0.04 ? METAL : y < -0.02 ? BAND : BODY;
    const { r, g, b } = new Color(tone);
    for (let k = 0; k < 3; k++) {
      colors.push(r, g, b);
    }
  }
  shape.setAttribute("color", new Float32BufferAttribute(colors, 3));
  const can = new Mesh(
    shape,
    new MeshStandardMaterial({
      ...{ vertexColors: true, roughness: 0.45, metalness: 0.15 },
    }),
  );
  can.name = "W_can";
  return can;
}
