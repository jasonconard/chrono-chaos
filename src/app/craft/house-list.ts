import type { PaneSpot } from "../sim/glass";
import type { PropSpot } from "../sim/props";
import type { Block } from "../sim/room";
import { TOWN } from "../sim/town";
import { TOWN_HOUSES, type TownHouse } from "../sim/town-houses";
import { HOUSE_THINGS } from "./house-things";
import { SIZES } from "./sizes";
import {
  FREE_WALL,
  HALF,
  type House,
  type Rect,
  STOREY,
  type Side,
  type Thing,
} from "./blueprint";

export type HouseId = keyof typeof TOWN_HOUSES;

/** Une porte du rez-de-chaussée : son milieu, et vers où l'on sort */
export interface Door {
  readonly x: number;
  readonly z: number;
  readonly to: Side;
}

/** Un mur d'un étage : son côté, ou l'axe d'une cloison, et son rang dans les blocs */
export interface HouseWall {
  readonly level: number;
  readonly side: Side | "x" | "z";
  readonly block: number;
}

/** Ce qu'un bâtiment apporte à la carte, en mètres depuis le coin de son emprise */
interface Fabric {
  /** Ses murs, planchers et escaliers, sans les meubles */
  readonly blocks: readonly Block[];
  /** Ce qu'on coupe pour voir dedans : le dessin les range un par un (tools/houses.mjs) */
  readonly walls: readonly HouseWall[];
  readonly panes: readonly PaneSpot[];
  readonly doors: readonly Door[];
  /** Ce qui le meuble : des objets de la carte, une fois posé */
  readonly things: readonly Thing[];
  readonly props: readonly PropSpot[];
}

/** Un bâtiment connu, tel qu'il est tourné dans la ville */
export interface HouseSpec extends Fabric {
  readonly id: HouseId;
  readonly name: string;
  /** L'emprise, porche et escalier de ruelle compris (cases) */
  readonly w: number;
  readonly d: number;
  readonly levels: 1 | 2;
  readonly front: Side;
  /** Ce qu'il ajoute à la carte, meubles compris */
  readonly triangles: number;
  /** Ses pièces dans le kit : un étage, puis un mur, et enfin le toit (place-houses.ts) */
  readonly pieces: readonly string[];
  /** Ses portes ont des battants de saloon */
  readonly swings?: true;
}

const NAMES: Readonly<Record<HouseId, string>> = {
  ...{ saloon: "Saloon", hotel: "Hôtel", bank: "Banque", church: "Église" },
  ...{ barn: "Grange", forge: "Forge", sheriff: "Shérif", barber: "Barbier" },
};

/** L'épaisseur d'un mur de la ville (m) */
const THICK = { low: 0.34, high: 0.42 } as const;

/** Ses murs, étage par étage */
function wallsOf(blocks: readonly Block[], levels: number): HouseWall[] {
  const found: HouseWall[] = [];
  for (let level = 0; level < levels; level++) {
    const top = level * STOREY + FREE_WALL - 0.05;
    const tall = blocks.flatMap((one, block) => {
      const { min, max, open, rise } = one;
      const thick = Math.min(max[0] - min[0], max[2] - min[2]);
      const wall = thick > THICK.low && thick < THICK.high && !open && !rise;
      return wall && min[1] < top && max[1] >= top ? [{ ...one, block }] : [];
    });
    const ends = [0, 2].map((k) => [
      Math.min(...tall.map(({ min }) => min[k]!)),
      Math.max(...tall.map(({ max }) => max[k]!)),
    ]);
    for (const { min, max, block } of tall) {
      const along = max[0] - min[0] > max[2] - min[2] ? "x" : "z";
      const k = along === "x" ? 2 : 0;
      const [low, high] = ends[k / 2]!;
      const [before, after] = along === "x" ? ["n", "s"] : ["w", "e"];
      const side =
        Math.abs(min[k] - low!) < 0.01
          ? before
          : Math.abs(max[k] - high!) < 0.01
            ? after
            : along;
      found.push({ level, side: side as HouseWall["side"], block });
    }
  }
  return found;
}

function specOf(id: HouseId): HouseSpec {
  const { min, max, front, levels, shell, panes, exits }: TownHouse =
    TOWN_HOUSES[id];
  const { things, pieces, triangles } = HOUSE_THINGS[id]!;
  const [wide, deep] = [max[0] - min[0], max[1] - min[1]];
  // (le mur d'une salle voisine déborde d'une demi-épaisseur : il ne touche rien)
  const [w, d] = [wide, deep].map((v) => Math.ceil(v + 2 * HALF - 1e-6));
  const dx = (w! - wide) / 2 - min[0];
  const dz = (d! - deep) / 2 - min[1];
  const near = <T extends { readonly x: number; readonly z: number }>(
    one: T,
  ) => ({ ...one, x: one.x + dx, z: one.z + dz });
  // (le kit dessine aussi ceux que la ville laissait au jeu)
  const blocks = shell.map((block): Block => ({
    ...shifted(block, dx, 0, dz),
    hidden: true,
  }));
  return {
    ...{ id, name: NAMES[id], w: w!, d: d!, levels, front },
    ...{ blocks, walls: wallsOf(blocks, levels) },
    panes: panes.map(near),
    doors: exits.map(near),
    ...{ things, pieces },
    triangles: things.reduce(
      (sum, { piece }) => sum + SIZES[piece]![1],
      triangles,
    ),
    ...(id === "saloon" ? { swings: true } : {}),
    props: (TOWN.props ?? [])
      .filter(
        ({ x, z }) => x > min[0] && x < max[0] && z > min[1] && z < max[1],
      )
      .map(near),
  };
}

/** Au millimètre, comme tout ce qu'on pose (contents.ts, qui dépend de ce fichier) */
const round = (v: number) => Math.round(v * 1000) / 1000;

const shifted = (
  { min, max, ...block }: Block,
  x: number,
  y: number,
  z: number,
): Block => ({
  ...block,
  min: [min[0] + x, min[1] + y, min[2] + z],
  max: [max[0] + x, max[1] + y, max[2] + z],
});

export const HOUSES: readonly HouseSpec[] = (
  Object.keys(TOWN_HOUSES) as HouseId[]
).map(specOf);

export const houseOf = (id: string): HouseSpec | undefined =>
  HOUSES.find((one) => one.id === id);

/** Un côté, ou un axe, après un quart de tour dans le sens des aiguilles */
export const NEXT = {
  ...({ n: "e", e: "s", s: "w", w: "n" } as const),
  ...({ x: "z", z: "x" } as const),
};
const RISE = { "x+": "z+", "z+": "x-", "x-": "z-", "z-": "x+" } as const;

/** Un quart de tour dans le sens des aiguilles, d'une emprise profonde de `d` */
const turned = (
  { blocks, walls, panes, doors, things, props }: Fabric,
  d: number,
): Fabric => ({
  blocks: blocks.map(({ min, max, rise, ...block }) => ({
    ...block,
    min: [d - max[2], min[1], min[0]],
    max: [d - min[2], max[1], max[0]],
    ...(rise ? { rise: RISE[rise] } : {}),
  })),
  walls: walls.map((wall) => ({ ...wall, side: NEXT[wall.side] })),
  panes: panes.map(({ x, z, along, ...pane }) => ({
    ...{ ...pane, x: d - z, z: x, along: along === "x" ? "z" : "x" },
  })),
  doors: doors.map(({ x, z, to }) => ({ x: d - z, z: x, to: NEXT[to] })),
  // (les objets comptent leurs degrés dans l'autre sens)
  things: things.map(({ x, z, turn = 0, ...thing }) => ({
    ...{ ...thing, x: round(d - z), z: x, turn: (turn + 270) % 360 },
  })),
  props: props.map(({ x, z, size: [a, b, c], turn = 0, ...prop }) => ({
    ...{ ...prop, x: round(d - z), z: x },
    ...{ size: [c, b, a] as const, turn: turn - Math.PI / 2 },
  })),
});

/** Chaque bâtiment après 0, 1, 2 et 3 quarts de tour */
const spins = new Map<HouseSpec, readonly Fabric[]>();
function spinOf(spec: HouseSpec, turn: number): Fabric {
  let all = spins.get(spec);
  if (!all) {
    const { w, d } = spec;
    const one = turned(spec, d);
    const two = turned(one, w);
    spins.set(spec, (all = [spec, one, two, turned(two, d)]));
  }
  return all[turn]!;
}

/** Les cases qu'il prend, dans le sens où il est tourné */
export function houseRect({ id, x, z, turn }: House): Rect {
  const { w, d } = houseOf(id)!;
  return turn === 1 || turn === 3 ? { x, z, w: d, d: w } : { x, z, w, d };
}

/** La place qu'il prend, étages compris */
export const houseVolume = (house: House) => ({
  ...houseRect(house),
  ...{ level: house.level ?? 0, tall: houseOf(house.id)!.levels },
});

/** Le plus de bâtiments dans une carte : read.ts refuse au-delà */
export const MOST_HOUSES = 24;

/** La même place avec son toit : aucune salle ne se met dedans */
export function houseSpace(house: House) {
  const { blocks } = houseOf(house.id)!;
  const top = Math.max(...blocks.map(({ max }) => max[1]));
  return { ...houseVolume(house), tall: Math.ceil(top / STOREY - 1e-6) };
}

/** Un plancher ne dépasse pas cette hauteur au-dessus du sol de son étage (m) */
const STEP = 0.3;

/** Où l'on pose le pied dans ce bâtiment, au-dessus du sol de l'étage (m) ; nul : nulle part */
export function stepIn(
  house: House,
  level: number,
  x: number,
  z: number,
): number | null {
  const floor = level * STOREY;
  const tops = housed(house).blocks.filter(
    ({ min, max, rise }) =>
      !rise &&
      [x >= min[0], x <= max[0], z >= min[2], z <= max[2]].every(Boolean) &&
      max[1] >= floor &&
      max[1] <= floor + STEP,
  );
  // (en bas, il y a au moins la terre)
  return tops.length > 0
    ? Math.max(...tops.map(({ max }) => max[1] - floor))
    : level === (house.level ?? 0)
      ? 0
      : null;
}

interface Housed extends Fabric {
  readonly spec: HouseSpec;
  readonly rect: Rect;
}
const placed = new WeakMap<House, Housed>();

/** Un bâtiment à sa place dans la carte */
export function housed(house: House): Housed {
  let made = placed.get(house);
  if (!made) {
    placed.set(house, (made = settle(house)));
  }
  return made;
}

function settle(house: House): Housed {
  const { id, x, z, level = 0, turn = 0 } = house;
  const spec = houseOf(id)!;
  const { walls, panes, doors, things, props, ...fabric } = spinOf(spec, turn);
  const up = level * STOREY;
  const near = <T extends { readonly x: number; readonly z: number }>(
    one: T,
  ) => ({ ...one, x: round(one.x + x), z: round(one.z + z) });
  return {
    ...{ spec, rect: houseRect(house), walls },
    blocks: fabric.blocks.map((block) => shifted(block, x, up, z)),
    panes: panes.map((one) => ({ ...near(one), y: one.y + up })),
    doors: doors.map(near),
    things: things.map(({ turn: degrees, ...thing }) => ({
      ...near(thing),
      ...(up ? { level: (thing.level ?? 0) + level } : {}),
      ...(degrees ? { turn: degrees } : {}),
    })),
    props: props.map((one) => ({ ...near(one), y: round(one.y + up) })),
  };
}
