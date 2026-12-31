import type { BufferGeometry } from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Shut } from "../sim/stealth";
import { tintedBox } from "./tint";

/** Une fermeture à dessiner : son bloc, et ce que c'est */
export interface Panel {
  readonly kind: Shut["kind"];
  readonly wide: number;
  readonly high: number;
}

/** Une lame de rideau, l'écart des barreaux (m) */
const SLAT = 0.11;
const GAP = 0.14;

type Box = Parameters<typeof tintedBox>;

/** Un rideau de fer : ses lames, ses glissières, et sa barre à poignée */
function curtain(w: number, h: number): Box[] {
  const out: Box[] = [
    [[-w, -w + 0.09], [0, h], [-0.09, 0.09], "#59646c"],
    [[w - 0.09, w], [0, h], [-0.09, 0.09], "#59646c"],
    [[-w, w], [h - 0.12, h], [-0.09, 0.09], "#4b555c"],
    [[-w + 0.09, w - 0.09], [0, 0.12], [-0.05, 0.05], "#d9a92b"],
    [[-0.16, 0.16], [0.04, 0.075], [-0.08, 0.08], "#23292e"],
  ];
  for (let y = 0.12, i = 0; y < h - 0.12; y += SLAT, i++) {
    const top = Math.min(y + SLAT, h - 0.12);
    const deep = i % 2 ? 0.028 : 0.042;
    const tone = i % 2 ? "#84929b" : "#a3b0b8";
    out.push([[-w + 0.09, w - 0.09], [y, top], [-deep, deep], tone]);
  }
  return out;
}

/** Une grille : de gros barreaux entre deux traverses, on voit au travers */
function grille(w: number, h: number): Box[] {
  const steel = "#3f4a54";
  const out: Box[] = [
    [[-w, -w + 0.07], [0, h], [-0.05, 0.05], steel],
    [[w - 0.07, w], [0, h], [-0.05, 0.05], steel],
    ...[0.05, h * 0.5, h - 0.09].map((y): Box => [
      [-w, w],
      [y, y + 0.07],
      [-0.04, 0.04],
      "#55626e",
    ]),
    // (une chaîne et son cadenas, au milieu)
    [[-0.09, 0.09], [h * 0.5 - 0.17, h * 0.5 - 0.02], [-0.07, 0.07], "#e0ad2c"],
  ];
  const count = Math.max(1, Math.round((2 * w - 0.14) / GAP));
  for (let i = 1; i < count; i++) {
    const x = -w + 0.07 + ((2 * w - 0.14) * i) / count;
    out.push([[x - 0.016, x + 0.016], [0, h], [-0.016, 0.016], steel]);
  }
  return out;
}

/** Une porte de service : ses panneaux, sa barre en travers et son gros cadenas */
const door = (w: number, h: number): Box[] => [
  [[-w, w], [0, h], [-0.045, 0.045], "#5d4a3c"],
  [[-w, -w + 0.08], [0, h], [-0.08, 0.08], "#39302a"],
  [[w - 0.08, w], [0, h], [-0.08, 0.08], "#39302a"],
  [[-w, w], [h - 0.09, h], [-0.08, 0.08], "#39302a"],
  [[-w * 0.72, w * 0.72], [0.18, h * 0.38], [-0.06, 0.06], "#6d5746"],
  [[-w, w], [1.02, 1.12], [-0.09, 0.09], "#8a949b"],
  [[-0.08, 0.08], [0.86, 1.03], [-0.125, 0.125], "#e0ad2c"],
];

const MAKE = { curtain, grille, door } as const;

/** Dessinée le long de x, posée au sol, centrée */
export const shutShape = ({ kind, wide, high }: Panel): BufferGeometry =>
  mergeGeometries(MAKE[kind](wide / 2, high).map((box) => tintedBox(...box)));
