import type { Block } from "../sim/room";
import {
  type Blueprint,
  FREE_WALL,
  HALF,
  type House,
  STOREY,
} from "./blueprint";
import { DROP, GONE, LOW, RAW } from "./caps";
import { TALL, batwingsOf, leavesAt } from "./doors";
import { type HouseWall, NEXT, housed } from "./house-list";
import type { Placed } from "./place-pieces";

/** De quel côté de ce mur il y a une pièce : 1 nord, 2 sud, 4 ouest, 8 est (caps.ts) */
const SEES: Readonly<Record<HouseWall["side"], number>> = {
  ...{ s: 1, n: 2, e: 4, w: 8 },
  ...{ x: 1 | 2, z: 4 | 8 },
};

/** Le même côté, sur un bâtiment tourné */
function spun(side: HouseWall["side"], turn: number): HouseWall["side"] {
  let now = side;
  for (let k = 0; k < turn; k++) {
    now = NEXT[now];
  }
  return now;
}

/**
 * Le dessin des bâtiments : leurs pièces du kit, d'un bloc. Vue de haut (`cut`, l'étage
 * regardé), on ne garde que leurs étages, les murs fermés sur le dessus et prêts à être
 * coupés, comme ceux des salles (place-pieces.ts).
 */
export const placeHouses = (
  { houses = [] }: Blueprint,
  cut: number | null,
  leaves: boolean,
): Placed[] =>
  houses
    .filter(({ level = 0 }) => cut === null || level <= cut)
    .flatMap((house) => [
      ...body(house, cut),
      ...(cut === null ? [] : lids(house, cut)),
      ...(leaves ? batwings(house, cut) : []),
    ]);

/** Ses pièces ; leur repère est le milieu de l'emprise */
function body(house: House, cut: number | null): Placed[] {
  const { spec, rect } = housed(house);
  const { level = 0, turn = 0 } = house;
  return spec.pieces.flatMap((name): Placed[] => {
    const up = name === ".top" ? null : level + Number(name[1]);
    if (cut !== null && (up === null || up > cut)) {
      return [];
    }
    const side = name.slice(2) as HouseWall["side"] | "";
    return [
      {
        ...{ piece: spec.id + name, dress: null },
        ...{ x: rect.x + rect.w / 2, z: rect.z + rect.d / 2 },
        // (un objet compte ses degrés dans l'autre sens)
        ...{ y: level * STOREY, turn: (360 - 90 * turn) % 360 },
        ...(up !== null && up === cut && side
          ? { sides: SEES[spun(side, turn)] }
          : {}),
      },
    ];
  });
}

/** Ce bloc plein couvre ce point, vu du dessus */
const over = ({ min, max, open }: Block, x: number, z: number): boolean =>
  !open && x > min[0] && x < max[0] && z > min[2] && z < max[2];
const spans = ({ min, max }: Block, y: number): boolean =>
  min[1] < y && max[1] > y;

/** Un mur à sa place : d'où il part et jusqu'où il va, et son milieu en travers */
function spanOf(house: House, { side, block }: HouseWall) {
  const { min, max } = housed(house).blocks[block]!;
  const along = side === "n" || side === "s" || side === "x" ? "x" : "z";
  const [k, across] = along === "x" ? ([0, 2] as const) : ([2, 0] as const);
  return {
    ...{ along, from: min[k], to: max[k], foot: min[1] },
    ...{ across: (min[across] + max[across]) / 2 },
    thick: max[across] - min[across],
  } as const;
}

/** De quoi fermer ses murs, coupés à la hauteur d'un mur libre */
function lids(house: House, cut: number): Placed[] {
  const { spec, walls, blocks } = housed(house);
  const { level: base = 0 } = house;
  const shown = Math.min(cut - base, spec.levels - 1);
  const looked = shown === cut - base;
  const floor = (base + shown) * STOREY;
  const placed: Placed[] = [];
  /** Le bout de chaque mur, en long : il se voit quand son voisin est coupé */
  const ends = new Map<string, { low: number; high: number; sides: number }>();
  for (const wall of walls) {
    if (wall.level !== shown) {
      continue;
    }
    const { along, from, to, across, thick, foot } = spanOf(house, wall);
    const at = (long: number) =>
      along === "x" ? { x: long, z: across } : { x: across, z: long };
    // (sous une fenêtre, un appui monte parfois plus haut que la coupe)
    const middle = at((from + to) / 2);
    const full = blocks.some(
      (block) => over(block, middle.x, middle.z) && spans(block, floor + LOW),
    );
    const sides = SEES[wall.side];
    for (let k = 0; k < to - from - 1e-6; k++) {
      placed.push({
        ...{ piece: "coupe", dress: RAW, scale: [1, 1, thick / (2 * HALF)] },
        ...(along === "x" ? at(from + k) : at(to - k)),
        ...{ y: floor + FREE_WALL, turn: along === "x" ? 0 : 90 },
        clip: [[1, 0, 0, Math.min(1, to - from - k)]],
        sides: looked ? sides | (full ? DROP : GONE) : 0,
      });
    }
    if (looked && foot < floor + LOW) {
      const key = `${along},${across.toFixed(2)}`;
      const { low = from, high = to } = ends.get(key) ?? {};
      ends.set(key, {
        ...{ low: Math.min(low, from), high: Math.max(high, to), sides },
      });
    }
  }
  for (const [key, { low, high, sides }] of ends) {
    const [along, across] = key.split(",");
    for (const long of [low + HALF, high - HALF]) {
      placed.push({
        ...{ piece: "coupe-bout", dress: RAW, y: floor, turn: 0, sides },
        ...(along === "x"
          ? { x: long, z: Number(across) }
          : { x: Number(across), z: long }),
      });
    }
  }
  return placed;
}

/** Les battants des portes, fermés */
const batwings = (house: House, cut: number | null): Placed[] =>
  batwingsOf(house).flatMap(({ x, y, z, along, to }) =>
    leavesAt(along, x, z, TALL.half).map((leaf) => ({
      ...{ piece: "battant", dress: RAW, scale: TALL.scale, y, ...leaf },
      ...((house.level ?? 0) === cut ? { sides: SEES[to] } : {}),
    })),
  );

/** À portée d'un mur de bâtiment, jusqu'où un objet y est accroché (m) */
const HOOK = 0.33;

/** Le côté du mur où est accroché ce qui est là ; zéro : aucun */
export function heldBy(
  house: House,
  level: number,
  x: number,
  z: number,
): number {
  const { walls, blocks } = housed(house);
  let [near, sides] = [HOOK, 0];
  for (const { side, block, ...wall } of walls) {
    if (wall.level + (house.level ?? 0) !== level) {
      continue;
    }
    const { min, max } = blocks[block]!;
    const far = Math.hypot(
      Math.max(min[0] - x, 0, x - max[0]),
      Math.max(min[2] - z, 0, z - max[2]),
    );
    if (far < near) {
      [near, sides] = [far, SEES[side]];
    }
  }
  return sides;
}

/** Le dessous de ce qui couvre ce point : un plancher, un balcon, un toit ; nul : le ciel */
export function ceilingIn(
  house: House,
  x: number,
  y: number,
  z: number,
): number | null {
  const above = housed(house).blocks.filter(
    (block) => block.min[1] > y && over(block, x, z),
  );
  return above.length > 0 ? Math.min(...above.map(({ min }) => min[1])) : null;
}

/** Ce qui est là commence plus haut que les murs qu'on montre : sous l'auvent, sur le toit */
export const toppedOut = (house: House, y: number, cut: number): boolean => {
  const { levels } = housed(house).spec;
  const up = Math.min(cut, (house.level ?? 0) + levels - 1);
  return y > up * STOREY + FREE_WALL;
};
