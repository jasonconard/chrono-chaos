import { surfaceAt } from "../sim/collide";
import { nearby } from "../sim/nearby";
import { castRay } from "../sim/ray";
import type { Block, Room } from "../sim/room";
import type { Tread } from "./steps-bank";

type Ground = Pick<Room, "id" | "blocks">;
interface Foot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Ce qu'on entend sur chaque matière */
const USUAL: Readonly<Record<Block["look"], Tread>> = {
  ...{ floor: "stone", wall: "stone", stone: "stone", rock: "stone" },
  ...{ crate: "wood", plank: "wood", siding: "wood" },
  ...{ sand: "sand", hay: "grass" },
};
/** Ce que chaque carte y change : la même matière n'y est pas dessinée pareil */
const HERE: Partial<Record<Room["id"], Partial<typeof USUAL>>> = {
  tower: { floor: "carpet" },
  planet: { siding: "metal", wall: "metal", crate: "metal", plank: "metal" },
};

/** Les flaques de l'avenue et des rues (design/karaoke/street.py) : milieu et rayon (m) */
const AVENUE = [
  ...[-20.4, -0.9, 1.7, -12.2, 0.7, 2.1, -6.9, -1.4, 1.3, -1.2, 1.2, 1.9],
  ...[1.6, -1.3, 1.6, 7.4, 0.5, 2, 12.3, 1.6, 1.4, 19.6, -0.8, 1.9],
  ...[24.6, 0.9, 1.6],
];
const SIDES = [
  ...[-16, -20.2, 1.3, -1.4, -20.4, 1.2, 6, -20.6, 1.1, -2.4, -9.4, 0.8],
  ...[20.8, -17.6, 1.6, 15.5, -4.4, 0.7, -22, -4.5, 0.6],
];
const listed = (all: readonly number[], turn = 1) =>
  Array.from({ length: all.length / 3 }, (_, i) => ({
    x: all[i * 3]! * turn,
    z: all[i * 3 + 1]! * turn,
    r: all[i * 3 + 2]!,
  }));
export const PUDDLES = [
  ...listed(AVENUE),
  ...[...listed(SIDES), ...listed(SIDES, -1)],
];
/** Elles sont aplaties, et leur bord est irrégulier */
const FLAT = 0.6;
const EDGE = 0.9;

/** L'allée de gravier de la cour du manoir (design/manor/murs.py) ; l'herbe est autour */
const gravel = (x: number, z: number): boolean => {
  const far = Math.hypot(x, z - 14);
  return (
    (Math.abs(x) < 2 && z > 4) ||
    (z > 4 && z < 7 && Math.abs(x) < 26) ||
    (far > 3.4 && far < 5.6) ||
    (z > 20 && z < 22 && x > -12 && x < 3) ||
    (Math.abs(z - 14.8) < 1 && x > -17 && x < -4)
  );
};

/** De combien un pied peut être au-dessus ou au-dessous de son sol (m) */
const SOLE = 0.3;
const HIGH = 9;

function under(blocks: readonly Block[], { x, y, z }: Foot): Block | null {
  let best: Block | null = null;
  let top = y - SOLE;
  for (const block of nearby(blocks, x, z)) {
    const { min, max, edge } = block;
    if (edge || x < min[0] || x > max[0] || z < min[2] || z > max[2]) {
      continue;
    }
    const high = surfaceAt(block, x, z);
    if (high <= y + SOLE && high >= top) {
      [best, top] = [block, high];
    }
  }
  return best;
}

const open = (blocks: readonly Block[], { x, y, z }: Foot): boolean =>
  castRay({ x, y: y + 0.5, z, dx: 0, dy: 1, dz: 0 }, blocks, [], HIGH) === null;

/** Ce qu'on entend sous un pied posé là ; `rain` : il pleut dehors */
export function treadAt(
  { id, blocks }: Ground,
  foot: Foot,
  rain = false,
): Tread | null {
  const block = under(blocks, foot);
  if (!block) {
    return null;
  }
  const tread = HERE[id]?.[block.look] ?? USUAL[block.look];
  if (id === "manor" && tread === "sand") {
    return gravel(foot.x, foot.z) ? "sand" : "grass";
  }
  // (l'avenue de Karaoké-chō garde l'eau de la dernière averse)
  const damp = rain || id === "karaoke";
  if (!damp || tread !== "stone" || !open(blocks, foot)) {
    return tread;
  }
  const splash =
    id === "karaoke" &&
    PUDDLES.some(
      ({ x, z, r }) => Math.hypot(foot.x - x, (foot.z - z) / FLAT) < r * EDGE,
    );
  return splash ? "puddle" : "wet";
}
