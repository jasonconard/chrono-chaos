import {
  type Blueprint,
  type Flight,
  type Hall,
  type Thing,
  isDoorway,
} from "./blueprint";
import { type Axis, Lattice } from "./lattice";
import { ALLEY_MODULES } from "./modules-alley";
import { KARAOKE_MODULES } from "./modules-karaoke";
import { CASTLE_MODULES } from "./modules-castle";
import { VILLA_MODULES } from "./modules-manor";
import { PLANET_MODULES } from "./modules-planet";
import { TOWER_MODULES } from "./modules-tower";
import type { Stamp } from "./stamp";

/** Ce qu'on choisit dans la bande des salles, prêt à poser */
export interface Module {
  readonly id: string;
  readonly name: string;
  readonly stamp: Stamp;
  /** Se pose un étage sous celui qu'on regarde */
  readonly sunk?: true;
}

const stamp = (
  w: number,
  d: number,
  halls: readonly Hall[],
  things: readonly Thing[] = [],
  flights?: readonly Flight[],
): Stamp => ({ ...{ w, d, halls, things, flights }, spawns: [], arms: [] });
const room = (
  [x, z, w, d]: readonly [number, number, number, number],
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: "saloon", ...more });

/** Un bâtiment seul : on y entre par le sud ; contre une autre salle, il s'ouvre seul */
const LONE = { s: "door", n: "window" } as const;

/** Une salle sans lampe est noire en jeu */
const lantern = (x: number, z: number, level?: number): Thing => ({
  ...{ piece: "lanterne", x, z, y: 2.6 },
  ...(level === undefined ? {} : { level }),
});
const wheel = (x: number, z: number, y: number, scale: number): Thing => ({
  ...{ piece: "lustre-roue", x, z, y, scale },
});

const TOWN_MODULES: readonly Module[] = [
  {
    ...{ id: "petite", name: "Petite" },
    stamp: stamp(...([4, 4, [room([0, 0, 4, 4], { walls: LONE })]] as const), [
      lantern(2, 2),
    ]),
  },
  {
    ...{ id: "grande", name: "Grande" },
    // (assez longue pour un escalier)
    stamp: stamp(
      ...([10, 8, [room([0, 0, 10, 8], { walls: LONE })]] as const),
      [wheel(5, 4, 2.2, 1.3)],
    ),
  },
  {
    // (une porte à chaque bout)
    ...{ id: "couloir", name: "Couloir" },
    stamp: stamp(
      ...[6, 2],
      [room([0, 0, 6, 2], { walls: { w: "door", e: "door" } })],
      [lantern(3, 1)],
    ),
  },
  {
    ...{ id: "angle", name: "Angle" },
    stamp: stamp(
      ...[5, 5],
      [
        room([0, 0, 5, 2], { walls: { e: "door" } }),
        room([0, 2, 2, 3], { walls: { n: "none", s: "door" } }),
      ],
      [lantern(3, 1), lantern(1, 3.5)],
    ),
  },
  {
    ...{ id: "escalier", name: "Escalier" },
    stamp: stamp(2, 6, [], [], [{ x: 0, z: 0, to: "n" }]),
  },
  {
    ...{ id: "hall", name: "Hall" },
    stamp: stamp(
      ...[8, 10],
      [
        room([0, 2, 8, 8], {
          ...{ tall: 2, walls: { s: "door" } },
          upper: {
            s: [
              { at: 1, kind: "window" },
              { at: 5, kind: "window" },
            ],
          },
        }),
        // Sous la mezzanine, puis la mezzanine, où mène l'escalier
        room([0, 0, 8, 2], { walls: { s: "none", n: "window" } }),
        room([0, 0, 8, 2], {
          ...{ level: 1 },
          walls: {
            ...{ n: "window" },
            s: [
              { at: 0, kind: "none", long: 2 },
              { at: 2, kind: "rail", long: 6 },
            ],
          },
        }),
      ],
      [wheel(5, 6, 4.2, 1.5), lantern(4, 1), lantern(4, 1, 1)],
      [{ x: 0, z: 2, to: "n" }],
    ),
  },
  {
    ...{ id: "cour", name: "Cour" },
    stamp: stamp(7, 6, [
      room([0, 0, 7, 6], { dress: "yard", top: "open", walls: { s: "arch" } }),
    ]),
  },
  {
    ...{ id: "cave", name: "Cave", sunk: true },
    // (avec l'escalier qui y descend : sans lui, on n'y entrerait pas)
    stamp: stamp(
      ...([8, 4, [room([0, 0, 8, 4], { dress: "cellar" })]] as const),
      [lantern(4, 1)],
      [{ x: 2, z: 2, to: "e" }],
    ),
  },
];

/** Les salles à poser, univers après univers (« tower/… ») */
export const MODULES: readonly Module[] = [
  ...TOWN_MODULES,
  ...TOWER_MODULES,
  ...CASTLE_MODULES,
  ...VILLA_MODULES,
  ...ALLEY_MODULES,
  ...PLANET_MODULES,
  ...KARAOKE_MODULES,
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
    if (isDoorway(kind) && part === 0) {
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
