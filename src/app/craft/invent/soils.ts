import { ERAS, type Era, type Place, type Rect } from "../blueprint";
import type { Sketch } from "./sketch";

/** Le sol des chemins, pour qu'on les voie sur celui de la carte */
const TRACKS: Readonly<Record<Era, Era>> = {
  ...{ town: "planet", castle: "alley", tower: "alley" },
  ...{ alley: "tower", planet: "town", manor: "town" },
};
/** Un bord sur deux déborde ou s'efface : un chemin n'a pas de bord droit */
const FRAYED = 0.5;
/** L'herbe : au-dessus de ce seuil, trois vagues font une tache */
const PATCH = { some: 0.8, wild: 0.2 } as const;

/** Peint les chemins, et fait pousser l'herbe par taches */
export function painted(sketch: Sketch, soil: Era): void {
  const { dice, ground, roads, trails, paint, grass, landmark } = sketch;
  const track = 1 + ERAS.indexOf(TRACKS[soil]);
  const dab = (x: number, z: number) => {
    const cell = { x, z, w: 1, d: 1 };
    const heart = landmark && Math.hypot(landmark.x - x, landmark.z - z) < 8;
    if (sketch.empty(cell) || heart) {
      paint.fill(cell, track);
    }
  };
  roads.forEach((road) => pave(sketch, road, dab));
  trails.forEach(([from, to]) => tread(sketch, from, to, dab));
  const [a, b, c] = [dice.next(), dice.next(), dice.next()].map((v) => 6 * v);
  const least = sketch.wild ? PATCH.wild : PATCH.some;
  for (let j = 1; j < ground.d - 1; j++) {
    for (let i = 1; i < ground.w - 1; i++) {
      const wave =
        Math.sin(i / 4.6 + a!) +
        Math.sin(j / 4.1 + b!) +
        Math.sin((i + j) / 6 + c!);
      const cell = { x: i, z: j, w: 1, d: 1 };
      if (wave > least && sketch.clear(cell) && !paint.some(cell)) {
        grass.fill(cell);
      }
    }
  }
}

type Dab = (x: number, z: number) => void;

/** Une rue, ou une place presque ronde, aux bords effrangés */
function pave({ dice }: Sketch, { x, z, w, d }: Rect, dab: Dab): void {
  const round = Math.max(w, d) < 1.6 * Math.min(w, d);
  for (let j = 0; j < d; j++) {
    for (let i = 0; i < w; i++) {
      const [u, v] = [
        Math.abs((2 * i + 1) / w - 1),
        Math.abs((2 * j + 1) / d - 1),
      ];
      const edge = i === 0 || j === 0 || i === w - 1 || j === d - 1;
      const inside = round ? u ** 3 + v ** 3 < 1 : true;
      if (inside && !(edge && dice.chance(FRAYED))) {
        dab(x + i, z + j);
      }
    }
  }
}

/** Un sentier de deux pas de large, qui serpente un peu */
function tread({ dice }: Sketch, from: Place, to: Place, dab: Dab): void {
  const long = Math.hypot(to.x - from.x, to.z - from.z);
  const [bend, waves] = [Math.min(3, long / 8), 1 + dice.int(0, 1)];
  const [dx, dz] = [
    (to.x - from.x) / (long || 1),
    (to.z - from.z) / (long || 1),
  ];
  const phase = dice.pick([-1, 1]);
  for (let k = 0; k <= long; k += 0.5) {
    const off = phase * bend * Math.sin((k / long) * waves * Math.PI);
    const [x, z] = [from.x + dx * k - dz * off, from.z + dz * k + dx * off];
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [0, 1],
    ] as const) {
      dab(Math.floor(x + a - 0.5), Math.floor(z + b - 0.5));
    }
  }
}
