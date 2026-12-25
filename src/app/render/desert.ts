import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
} from "three/webgpu";
import { createRng } from "../sim/rng";
import { pixelTexture } from "./pixel-textures";

/** De l'horizon brûlant au bleu du soir */
export const EVENING = [
  [-1, "#f0b878"],
  [0, "#ffd9a0"],
  [0.16, "#f7bd86"],
  [0.42, "#c99aa0"],
  [1, "#6f86b8"],
] as const;

/** Un rectangle au sol, et ce qui reste plat autour */
export interface Edges {
  readonly left: number;
  readonly right: number;
  readonly back: number;
  readonly front: number;
}

/** Le désert autour d'une arène : la même matière que la rue, et des dunes au loin */
export function desert(
  { left, right, back, front }: Edges,
  flat: (x: number, z: number) => boolean = () => false,
): Mesh {
  const rng = createRng(5);
  const steps = [0, 4, 9, 16, 26, 38, 54, 74, 100, 140];
  const line = (low: number, high: number) => [
    ...steps.map((s) => low - s).reverse(),
    ...[0.25, 0.5, 0.75].map((k) => low + (high - low) * k),
    ...steps.map((s) => high + s),
  ];
  const xs = line(left, right);
  const zs = line(back, front);
  const inside = (x: number, z: number) =>
    x >= left && x <= right && z >= back && z <= front;
  const points = zs.flatMap((z) =>
    xs.flatMap((x) => {
      const gap = Math.max(left - x, x - right, back - z, z - front, 0);
      const bump = rng() * Math.min(3.2, Math.max(0, gap - 8) * 0.06);
      return [x, flat(x, z) ? 0 : bump, z];
    }),
  );
  const index: number[] = [];
  for (let j = 0; j + 1 < zs.length; j++) {
    for (let i = 0; i + 1 < xs.length; i++) {
      const a = j * xs.length + i;
      const c = a + xs.length;
      if (!inside((xs[i]! + xs[i + 1]!) / 2, (zs[j]! + zs[j + 1]!) / 2)) {
        index.push(a, c, a + 1, a + 1, c, c + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  const uv = points.filter((_, i) => i % 3 !== 1).map((v) => v / 2);
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return new Mesh(
    geometry,
    new MeshLambertMaterial({ map: pixelTexture("sand") }),
  );
}

/** Des plateaux rocheux au loin, plus pâles avec la distance ; `ground` : la hauteur de leur sol */
export function mesas(
  middle: number,
  ground: (x: number, z: number) => number = () => 0,
): Mesh {
  const rng = createRng(12);
  const points: number[] = [];
  const colors: number[] = [];
  const tone = new Color();
  const haze = new Color("#f3b987");
  for (let i = 0; i < 26; i++) {
    const turn = (i / 26 + rng() * 0.03) * Math.PI * 2;
    const far = 98 + rng() * 36;
    const wide = 7 + rng() * 11;
    const high = 13 + rng() * 17 + (far - 98) * 0.12;
    const [cx, cz] = [middle + Math.cos(turn) * far, Math.sin(turn) * far];
    const levels = [
      [1.35, -1],
      [1, high * 0.45],
      [0.86, high * 0.5],
      [0.74, high],
    ] as const;
    const sides = 7;
    const foot = ground(cx, cz);
    const at = (k: number, [r, y]: readonly [number, number]) => {
      const a = (k / sides) * Math.PI * 2 + i;
      return [
        cx + Math.cos(a) * r * wide,
        foot + y,
        cz + Math.sin(a) * r * wide,
      ];
    };
    const face = (shade: number, ...corners: number[][]) => {
      tone.set("#b4583a").multiplyScalar(shade);
      tone.lerp(haze, 0.35 + ((far - 98) / 36) * 0.35);
      for (const corner of corners) {
        points.push(...corner);
        colors.push(tone.r, tone.g, tone.b);
      }
    };
    for (let k = 0; k < sides; k++) {
      // (le soleil vient de l'ouest)
      const light = Math.cos(((k + 0.5) / sides) * Math.PI * 2 + i);
      const shade = 0.85 - light * 0.28;
      for (let n = 0; n < 3; n++) {
        const [low, top] = [levels[n]!, levels[n + 1]!];
        const [a, b, c, d] = [
          at(k, low),
          at(k + 1, low),
          at(k + 1, top),
          at(k, top),
        ];
        face(shade * (n === 1 ? 1.2 : 1), a, c, b, a, d, c);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return new Mesh(
    geometry,
    new MeshBasicMaterial({ vertexColors: true, fog: false }),
  );
}
