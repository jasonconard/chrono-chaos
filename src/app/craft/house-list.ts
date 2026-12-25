import type { PaneSpot } from "../sim/glass";
import type { PropSpot } from "../sim/props";
import type { Block } from "../sim/room";
import { TOWN } from "../sim/town";
import { TOWN_HOUSES, type TownHouse } from "../sim/town-houses";
import {
  HALF,
  type House,
  type Rect,
  STOREY,
  type Side,
  type Sign,
  type Thing,
} from "./blueprint";

export type HouseId = keyof typeof TOWN_HOUSES;

/** Une porte du rez-de-chaussée : son milieu, et vers où l'on sort */
export interface Door {
  readonly x: number;
  readonly z: number;
  readonly to: Side;
}

/** Ce qu'un bâtiment apporte à la carte, en mètres depuis le coin de son emprise */
interface Fabric {
  /** Ses murs, planchers et escaliers, sans les meubles */
  readonly blocks: readonly Block[];
  readonly panes: readonly PaneSpot[];
  readonly doors: readonly Door[];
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
  /** Ce qui le meuble : des objets de la carte, une fois posé */
  readonly things: readonly Thing[];
  readonly signs: readonly Sign[];
  readonly props: readonly PropSpot[];
}

const NAMES: Readonly<Record<HouseId, string>> = {
  ...{ saloon: "Saloon", hotel: "Hôtel", bank: "Banque", church: "Église" },
  ...{ barn: "Grange", forge: "Forge", sheriff: "Shérif", barber: "Barbier" },
};

function specOf(id: HouseId): HouseSpec {
  const { min, max, front, levels, shell, panes, exits }: TownHouse =
    TOWN_HOUSES[id];
  const [wide, deep] = [max[0] - min[0], max[1] - min[1]];
  // (le mur d'une salle voisine déborde d'une demi-épaisseur : il ne touche rien)
  const [w, d] = [wide, deep].map((v) => Math.ceil(v + 2 * HALF - 1e-6));
  const dx = (w! - wide) / 2 - min[0];
  const dz = (d! - deep) / 2 - min[1];
  const near = <T extends { readonly x: number; readonly z: number }>(
    one: T,
  ) => ({ ...one, x: one.x + dx, z: one.z + dz });
  return {
    ...{ id, name: NAMES[id], w: w!, d: d!, levels, front },
    blocks: shell.map((block) => shifted(block, dx, 0, dz)),
    panes: panes.map(near),
    doors: exits.map(near),
    ...{ things: [], signs: [] },
    props: (TOWN.props ?? [])
      .filter(
        ({ x, z }) => x > min[0] && x < max[0] && z > min[1] && z < max[1],
      )
      .map(near),
  };
}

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

const NEXT = { n: "e", e: "s", s: "w", w: "n" } as const;
const RISE = { "x+": "z+", "z+": "x-", "x-": "z-", "z-": "x+" } as const;

/** Un quart de tour dans le sens des aiguilles, d'une emprise profonde de `d` */
const turned = ({ blocks, panes, doors }: Fabric, d: number): Fabric => ({
  blocks: blocks.map(({ min, max, rise, ...block }) => ({
    ...block,
    min: [d - max[2], min[1], min[0]],
    max: [d - min[2], max[1], max[0]],
    ...(rise ? { rise: RISE[rise] } : {}),
  })),
  panes: panes.map(({ x, z, along, ...pane }) => ({
    ...{ ...pane, x: d - z, z: x, along: along === "x" ? "z" : "x" },
  })),
  doors: doors.map(({ x, z, to }) => ({ x: d - z, z: x, to: NEXT[to] })),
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
  const { blocks, panes, doors } = spinOf(spec, turn);
  const up = level * STOREY;
  return {
    ...{ spec, rect: houseRect(house) },
    blocks: blocks.map((block) => shifted(block, x, up, z)),
    panes: panes.map((one) => ({
      ...{ ...one, x: one.x + x, y: one.y + up, z: one.z + z },
    })),
    doors: doors.map((one) => ({ ...one, x: one.x + x, z: one.z + z })),
  };
}
