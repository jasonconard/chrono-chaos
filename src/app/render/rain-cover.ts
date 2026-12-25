import type { Block } from "../sim/room";

/** Côté d'une case (m) ; chacune est centrée sur un demi-mètre rond, donc sur un mur */
export const CELL = 0.5;

/** Ce qu'une goutte touche en premier : la hauteur du dessus de la carte, case par case */
export interface Cover {
  /** Le milieu de la première case (m) */
  readonly low: readonly [x: number, z: number];
  readonly wide: number;
  readonly deep: number;
  /** En mètres ; le tour est au ras du sol */
  readonly tops: Float32Array;
}

/** La hauteur d'un bloc à cet endroit : une rampe est plus basse d'un côté */
function heightOf({ min, max, rise }: Block, x: number, z: number): number {
  if (!rise) {
    return max[1];
  }
  const k = rise[0] === "x" ? 0 : 2;
  const share = ((k ? z : x) - min[k]) / (max[k] - min[k]);
  return min[1] + (max[1] - min[1]) * (rise[1] === "+" ? share : 1 - share);
}

/** Le dessus d'une arène, d'après ses blocs : ce qui arrête les pas arrête l'eau */
export function coverOf(all: readonly Block[]): Cover {
  // (l'eau passe entre des barreaux)
  const blocks = all.filter(({ open, edge }) => !open && !edge);
  const reach = (k: 0 | 2): [low: number, count: number] => {
    const low = Math.min(0, ...blocks.map(({ min }) => min[k]));
    const high = Math.max(0, ...blocks.map(({ max }) => max[k]));
    const first = Math.floor(low / CELL) - 1;
    return [first * CELL, Math.ceil(high / CELL) + 2 - first];
  };
  const [[x0, wide], [z0, deep]] = [reach(0), reach(2)];
  const tops = new Float32Array(wide * deep);
  for (const block of blocks) {
    const { min, max } = block;
    const span = (low: number, high: number, from: number) => [
      Math.ceil((low - from) / CELL - 1e-6),
      Math.floor((high - from) / CELL + 1e-6),
    ];
    const [a0, a1] = span(min[0], max[0], x0) as [number, number];
    const [b0, b1] = span(min[2], max[2], z0) as [number, number];
    for (let b = b0; b <= b1; b++) {
      for (let a = a0; a <= a1; a++) {
        const at = b * wide + a;
        const top = heightOf(block, x0 + a * CELL, z0 + b * CELL);
        tops[at] = Math.max(tops[at]!, top);
      }
    }
  }
  return { low: [x0, z0], wide, deep, tops };
}

/** Le même calcul que la carte graphique (rain.ts), pour les tests */
export function topAt(
  { low, wide, deep, tops }: Cover,
  x: number,
  z: number,
): number {
  const at = (v: number, from: number, count: number) =>
    Math.min(count - 1, Math.max(0, Math.floor((v - from) / CELL + 0.5)));
  return tops[at(z, low[1], deep) * wide + at(x, low[0], wide)]!;
}
