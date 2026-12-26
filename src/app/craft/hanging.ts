import { BODY } from "../sim/collide";
import type { Block } from "../sim/room";
import { type Place, STOREY, type Side, type Where } from "./blueprint";
import { shiftOf } from "./build-room";
import type { Lattice } from "./lattice";
import { stands } from "./stairs";
import { HUNG } from "./works";

/** Ce qui s'accroche au mur, et vers où il regarde */
export type Hung = Place & { readonly to: Side };
type HungKind = keyof typeof HUNG;

/** On cherche un mur jusque-là (m) */
const REACH = 1.5;
/** Le long du mur, au quart de case (m) */
const STEP = 0.25;
/** On reste à cette distance du bout d'un mur : un angle, le cadre d'une porte (m) */
const MARGIN = 0.25;
/** Un bout de mur plus étroit est l'embrasure d'une ouverture (m) */
const NARROW = 0.4;
/** Ce que la pièce couvre de mur, de part et d'autre de son milieu (m) */
const HALF = 0.12;
/** Devant elle, rien ne la cache jusque-là (m) */
const FRONT = 0.3;
/** Celui qui appuie se tient à cette distance (m) */
const ARM = 0.6;

const WAYS: Readonly<Record<Side, readonly [x: number, z: number]>> = {
  ...{ n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] },
};
const SIDES: readonly Side[] = ["n", "e", "s", "w"];

/** Un vrai mur : ni barreaux, ni clôture, ni pente */
const bears = ({ open, edge, rise, corners }: Block) =>
  !open && !edge && !rise && !corners;

const holds = ({ min, max }: Block, x: number, y: number, z: number) =>
  x > min[0] &&
  x < max[0] &&
  y > min[1] &&
  y < max[1] &&
  z > min[2] &&
  z < max[2];

/** Dit si ce mur tient encore ce qu'on y a accroché, et si on l'atteint */
export function hangsIn(
  blocks: readonly Block[],
  lattice: Lattice,
  kind: HungKind,
): (at: Hung) => boolean {
  const [dx, dz] = shiftOf(lattice);
  return ({ x, z, level = 0, to }) => {
    const [out, over] = WAYS[to];
    const y = level * STOREY + (lattice.stepAt(level, x, z) ?? 0) + HUNG[kind];
    const near = blocks.filter(
      ({ min, max }) =>
        min[0] < x + dx + 1 &&
        max[0] > x + dx - 1 &&
        min[2] < z + dz + 1 &&
        max[2] > z + dz - 1,
    );
    const inside = (far: number, side: number, up: number) =>
      near.filter((block) =>
        holds(
          block,
          x + dx + out * far - over * side,
          y + up,
          z + dz + over * far + out * side,
        ),
      );
    const backed = [-HALF, HALF].every((side) =>
      [-HALF, HALF].every((up) => inside(-0.04, side, up).some(bears)),
    );
    const clear = [0.04, FRONT].every(
      (far) => inside(far, 0, 0).filter(({ edge }) => !edge).length === 0,
    );
    const [i, j] = [x + out * ARM, z + over * ARM].map(Math.floor) as [
      ...[number, number],
    ];
    return (
      backed && clear && (kind === "target" || stands(lattice, level, i, j))
    );
  };
}

/** Le mur le plus proche du doigt, et l'endroit où la pièce s'y accroche */
export function hung(
  blocks: readonly Block[],
  lattice: Lattice,
  kind: HungKind,
  at: Where,
): Hung | null {
  const [dx, dz] = shiftOf(lattice);
  const { level } = at;
  const y =
    level * STOREY + (lattice.stepAt(level, at.x, at.z) ?? 0) + HUNG[kind];
  const fits = hangsIn(blocks, lattice, kind);
  const found: { spot: Hung; far: number }[] = [];
  for (const block of blocks) {
    const { min, max } = block;
    // (le sol peut être un peu plus haut ou plus bas au pied du mur : on vérifie après)
    if (!bears(block) || min[1] > y + BODY.height || max[1] < y - BODY.height) {
      continue;
    }
    for (const to of SIDES) {
      const [out, over] = WAYS[to];
      const across = out === 0 ? 1 : 0;
      const [low, high] = [min[2 * across]!, max[2 * across]!];
      const face = out + over > 0 ? high : low;
      // (le doigt, en travers de ce mur et le long)
      const [facing, beside] = across === 0 ? [at.x, at.z] : [at.z, at.x];
      const [off, shift] = across === 0 ? [dx, dz] : [dz, dx];
      const away = (facing + off - face) * (out + over);
      const [from, end] = [min[2 - 2 * across]!, max[2 - 2 * across]!];
      if (away < low - high || Math.abs(away) > REACH || end - from < NARROW) {
        continue;
      }
      const along = spotOn(from - shift, end - shift, beside);
      const far = Math.hypot(away, along - beside);
      const foot = nudged(face - off, out + over);
      const [x, z] = across === 0 ? [foot, along] : [along, foot];
      if (far <= REACH) {
        found.push({ spot: { x, z, ...(level ? { level } : {}), to }, far });
      }
    }
  }
  return (
    found.sort((a, b) => a.far - b.far).find(({ spot }) => fits(spot))?.spot ??
    null
  );
}

/** Le long d'un mur : au quart de case, ou au plus près de son bout */
function spotOn(from: number, to: number, finger: number): number {
  const [low, high] = [from + MARGIN, to - MARGIN];
  if (low > high) {
    return tidy((from + to) / 2);
  }
  const spot = Math.min(high, Math.max(low, finger));
  const [step] = [Math.floor(spot / STEP), Math.ceil(spot / STEP)]
    .map((count) => count * STEP)
    .filter((one) => one >= low && one <= high)
    .sort((a, b) => Math.abs(a - spot) - Math.abs(b - spot));
  return tidy(step ?? spot);
}

const tidy = (value: number) => Math.round(value * 1000) / 1000;

/** Une face posée sur une ligne de la grille avance d'un rien : elle est à la case de devant */
function nudged(face: number, way: number): number {
  const spot = tidy(face);
  return Number.isInteger(spot) ? tidy(spot + way * 0.01) : spot;
}
