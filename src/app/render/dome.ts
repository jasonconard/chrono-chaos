import {
  BackSide,
  Color,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
} from "three/webgpu";

/** Hauteur (-1 à 1) et couleur */
export type Stop = readonly [at: number, color: string];

/** Un ciel en dégradé, du sol au zénith */
export function dome(stops: readonly Stop[]): Mesh {
  const geometry = new SphereGeometry(150, 20, 12);
  const position = geometry.getAttribute("position");
  const colors: number[] = [];
  const low = new Color();
  const high = new Color();
  for (let i = 0; i < position.count; i++) {
    const h = position.getY(i) / 150;
    const next = Math.max(
      1,
      stops.findIndex(([at]) => at >= h - 1e-6),
    );
    const [a, from] = stops[next - 1]!;
    const [b, to] = stops[next]!;
    low.set(from).lerp(high.set(to), (h - a) / (b - a));
    colors.push(low.r, low.g, low.b);
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return new Mesh(
    geometry,
    new MeshBasicMaterial({
      ...{ vertexColors: true, side: BackSide, depthWrite: false, fog: false },
    }),
  );
}
