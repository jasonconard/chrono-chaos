import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
} from "three/webgpu";

type Span = readonly [from: number, to: number];

/** Une boîte d'une seule couleur, posée d'un bord à l'autre sur chaque axe (m) */
export function tintedBox(x: Span, y: Span, z: Span, hex: string) {
  const geometry = new BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]);
  geometry.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
  return tint(geometry, hex);
}

/** Peint tous les sommets */
export function tint(geometry: BufferGeometry, hex: string): BufferGeometry {
  const { r, g, b } = new Color(hex);
  const { count } = geometry.getAttribute("position");
  const color = Array.from({ length: count }, () => [r, g, b]).flat();
  geometry.setAttribute("color", new Float32BufferAttribute(color, 3));
  geometry.deleteAttribute("uv");
  return geometry;
}
