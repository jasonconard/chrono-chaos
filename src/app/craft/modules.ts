import type { Blueprint, Hall } from "./blueprint";
import { type Axis, Lattice } from "./lattice";
import type { Stamp } from "./stamp";

/** Ce qu'on choisit dans la bande des salles, prêt à poser */
export interface Module {
  readonly id: string;
  readonly name: string;
  readonly stamp: Stamp;
  /** Se pose un étage sous celui qu'on regarde */
  readonly sunk?: true;
}

const stamp = (w: number, d: number, halls: readonly Hall[]): Stamp => ({
  ...{ w, d, halls, spawns: [], arms: [] },
});
const room = (
  [x, z, w, d]: readonly [number, number, number, number],
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: "saloon", ...more });

/** Un bâtiment seul : on y entre par le sud ; contre une autre salle, il s'ouvre seul */
const LONE = { s: "door", n: "window" } as const;

export const MODULES: readonly Module[] = [
  {
    ...{ id: "petite", name: "Petite" },
    stamp: stamp(4, 4, [room([0, 0, 4, 4], { walls: LONE })]),
  },
  {
    ...{ id: "grande", name: "Grande" },
    stamp: stamp(8, 6, [room([0, 0, 8, 6], { walls: LONE })]),
  },
  {
    // (une porte à chaque bout)
    ...{ id: "couloir", name: "Couloir" },
    stamp: stamp(6, 2, [
      room([0, 0, 6, 2], { walls: { w: "door", e: "door" } }),
    ]),
  },
  {
    ...{ id: "angle", name: "Angle" },
    stamp: stamp(5, 5, [
      room([0, 0, 5, 2], { walls: { e: "door" } }),
      room([0, 2, 2, 3], { walls: { n: "none", s: "door" } }),
    ]),
  },
  {
    ...{ id: "escalier", name: "Escalier" },
    stamp: { ...stamp(2, 6, []), flights: [{ x: 0, z: 0, to: "n" }] },
  },
  {
    ...{ id: "hall", name: "Hall" },
    stamp: stamp(7, 7, [
      room([0, 2, 7, 5], {
        ...{ tall: 2, walls: { s: "door" } },
        upper: {
          s: [
            { at: 1, kind: "window" },
            { at: 4, kind: "window" },
          ],
        },
      }),
      // Sous la mezzanine, puis la mezzanine
      room([0, 0, 7, 2], { walls: { s: "none", n: "window" } }),
      room([0, 0, 7, 2], { level: 1, walls: { s: "rail", n: "window" } }),
    ]),
  },
  {
    ...{ id: "cour", name: "Cour" },
    stamp: stamp(7, 6, [
      room([0, 0, 7, 6], { dress: "yard", top: "open", walls: { s: "arch" } }),
    ]),
  },
  {
    ...{ id: "cave", name: "Cave", sunk: true },
    stamp: stamp(5, 4, [room([0, 0, 5, 4], { dress: "cellar" })]),
  },
];

/** Où commence un passage : un raccord de la grille */
export interface Passage {
  readonly level: number;
  readonly axis: Axis;
  readonly i: number;
  readonly j: number;
}

/** Les portes et arches qui relient cette salle à une autre ou au terrain */
export function passagesOf(
  plan: Blueprint,
  at: number,
  lattice = new Lattice(plan),
): readonly Passage[] {
  const { x, z, w, d, level: low, tall } = lattice.halls[at]!;
  const found: Passage[] = [];
  const look = (level: number, axis: Axis, i: number, j: number) => {
    const { kind, part } = lattice.edge(level, axis, i, j);
    if ((kind === "door" || kind === "arch") && part === 0) {
      found.push({ level, axis, i, j });
    }
  };
  for (let level = low; level < low + tall; level++) {
    for (const j of [z, z + d]) {
      for (let k = 0; k < w; k++) {
        look(level, "x", x + k, j);
      }
    }
    for (const i of [x, x + w]) {
      for (let k = 0; k < d; k++) {
        look(level, "z", i, z + k);
      }
    }
  }
  return found;
}
