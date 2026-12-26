import { BODY } from "../sim/collide";
import type { Block } from "../sim/room";
import { DECK, type Place, STOREY, type Side, type Where } from "./blueprint";
import { shiftOf } from "./build-room";
import type { Lattice } from "./lattice";
import type { HungKind } from "./gadget-kinds";
import { standingIn } from "./points";
import { stands } from "./stairs";
import { DESK, HUNG } from "./works";

/** Ce qui s'accroche au mur, et vers où il regarde */
export type Hung = Place & { readonly to: Side };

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
/** Derrière un ordinateur : le mur monte jusqu'en haut de l'écran (m) */
const SCREEN = { from: 0.2, to: 1.3 } as const;
/** Un bureau tient sur un sol plat, à cela près (m) */
const FLAT = 0.03;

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

/** On s'y tient : sur un sol, ou sur une plateforme qui s'y arrête */
const reached = (lattice: Lattice, level: number, i: number, j: number) =>
  stands(lattice, level, i, j) ||
  !!lattice.plan.gadgets?.some(
    ({ kind, end, ...start }) =>
      kind === "platform" &&
      [start, end].some(
        (stop) =>
          stop &&
          (stop.level ?? 0) === level &&
          Math.abs(i + 0.5 - stop.x) < DECK.wide / 2 &&
          Math.abs(j + 0.5 - stop.z) < DECK.wide / 2,
      ),
  );

/** Dit si ce mur tient encore ce qu'on y a accroché, et si on l'atteint */
export function hangsIn(
  blocks: readonly Block[],
  lattice: Lattice,
  kind: HungKind,
): (at: Hung) => boolean {
  if (kind === "computer") {
    return seatedIn(blocks, lattice);
  }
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
      backed &&
      clear &&
      (kind === "target" || kind === "camera" || reached(lattice, level, i, j))
    );
  };
}

/** Pour un bureau : un mur derrière lui, rien dans ses pieds, et quelqu'un debout devant */
function seatedIn(
  blocks: readonly Block[],
  lattice: Lattice,
): (at: Hung) => boolean {
  const [dx, dz] = shiftOf(lattice);
  const free = standingIn(blocks, lattice);
  return ({ x, z, level = 0, to }) => {
    const [out, over] = WAYS[to];
    const y = level * STOREY;
    if (Math.abs(lattice.stepAt(level, x, z) ?? 1) > FLAT) {
      return false;
    }
    /** Un point à `far` du mur, à `side` du milieu, à cette hauteur */
    const spot = (far: number, side: number, up: number) =>
      [
        ...[x + dx + out * far - over * side, y + up],
        z + dz + over * far + out * side,
      ] as [number, number, number];
    const { wide, deep, seat } = DESK;
    const [one, two] = [spot(0.02, -wide / 2, 0), spot(deep, wide / 2, 0)];
    const [low, high] = [0, 2].map((axis) => [
      Math.min(one[axis]!, two[axis]!),
      Math.max(one[axis]!, two[axis]!),
    ]) as [[number, number], [number, number]];
    const empty = blocks.every(
      ({ min, max }) =>
        max[0] <= low[0] ||
        min[0] >= low[1] ||
        max[2] <= high[0] ||
        min[2] >= high[1] ||
        max[1] <= y + FLAT ||
        min[1] >= y + SCREEN.to,
    );
    const backed = () =>
      [-0.45, 0, 0.45].every((side) =>
        [SCREEN.from, SCREEN.to].every((up) =>
          blocks.some(
            (block) => bears(block) && holds(block, ...spot(-0.04, side, up)),
          ),
        ),
      );
    const place = { x: x + out * seat, z: z + over * seat, level };
    return empty && free(place) && backed();
  };
}

/** Le mur le plus proche du doigt, et l'endroit où la pièce s'y accroche */
export function hung(
  blocks: readonly Block[],
  lattice: Lattice,
  kind: HungKind,
  at: Where,
  suits: (spot: Hung) => boolean = () => true,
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
      const foot = nudged(face - off, out + over);
      const nearest = spotOn(from - shift, end - shift, beside);
      // (un bureau est large : on essaie aussi à côté)
      const all =
        kind === "computer" ? [nearest, ...around(nearest)] : [nearest];
      for (const along of all) {
        const far = Math.hypot(away, along - beside);
        const [x, z] = across === 0 ? [foot, along] : [along, foot];
        if (far <= REACH && along > from - shift && along < end - shift) {
          found.push({ spot: { x, z, ...(level ? { level } : {}), to }, far });
        }
      }
    }
  }
  return (
    found
      .sort((a, b) => a.far - b.far)
      .find(({ spot }) => suits(spot) && fits(spot))?.spot ?? null
  );
}

/** Tous les quarts de case autour de celui-ci */
const around = (along: number): readonly number[] =>
  Array.from({ length: (2 * REACH) / STEP + 1 }, (_, k) =>
    tidy(Math.round(along / STEP) * STEP - REACH + k * STEP),
  );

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
