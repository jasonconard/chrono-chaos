import {
  type Blueprint,
  type Fence,
  type Flight,
  type Gadget,
  type Hall,
  type House,
  type Mound,
  type Place,
  type Pool,
  type Ramp,
  type Rect,
  type Side,
  type Sign,
  type Thing,
  type Wire,
} from "../blueprint";
import { carriedTo } from "../carried";
import { moved } from "../contents";
import { isUnique } from "../gadget-kinds";
import { NEXT, houseOf, houseRect, houseSpace, housed } from "../house-list";
import { crosses, each, inside } from "../lattice";
import { packed } from "../mask";
import { landing } from "../stairs";
import { type Stamp, turned } from "../stamp";
import type { Dice } from "./dice";
import { type Skin, TOWN } from "./skin";
import { weightOf } from "./weight";

/** Tout reste à un mètre du bord du terrain (cases) */
const RIM = 1;
/** Ce qui reste libre devant une porte (cases) */
const PORCH = 2;

/** Combien de quarts de tour pour qu'une façade au sud regarde ce côté */
const TURNS: Readonly<Record<Side, 0 | 1 | 2 | 3>> = { s: 0, w: 1, n: 2, e: 3 };

/** Ce bâtiment, dessiné face au sud, tourné vers ce côté */
export function facing(stamp: Stamp, side: Side): Stamp {
  let spun = stamp;
  for (let k = 0; k < TURNS[side]; k++) {
    spun = turned(spun);
  }
  return spun;
}

/** Une couche de cases : à un étage, ce qui est pris */
class Layer {
  private readonly cells: Uint8Array;

  constructor(readonly ground: Rect) {
    this.cells = new Uint8Array(ground.w * ground.d);
  }

  fill(rect: Rect, value = 1): void {
    each(rect, (i, j) => {
      const at = this.at(i, j);
      if (at >= 0) {
        this.cells[at] = value;
      }
    });
  }

  some(rect: Rect): boolean {
    let found = false;
    each(rect, (i, j) => (found ||= (this.cells[this.at(i, j)] ?? 0) > 0));
    return found;
  }

  get packed(): string | undefined {
    return this.cells.some((one) => one > 0) ? packed(this.cells) : undefined;
  }

  private at(i: number, j: number): number {
    const { x, z, w, d } = this.ground;
    return i >= x && j >= z && i < x + w && j < z + d
      ? (j - z) * w + i - x
      : -1;
  }
}

export const grown = ({ x, z, w, d }: Rect, by: number): Rect => ({
  ...{ x: x - by, z: z - by, w: w + 2 * by, d: d + 2 * by },
});

/** Devant cette façade : de quoi en sortir */
export const before = ({ x, z, w, d }: Rect, side: Side): Rect =>
  ({
    ...{ n: { x, z: z - PORCH, w, d: PORCH }, s: { x, z: z + d, w, d: PORCH } },
    ...{ w: { x: x - PORCH, z, w: PORCH, d }, e: { x: x + w, z, w: PORCH, d } },
  })[side];

/** Une carte qu'on compose : ce qui y est posé, et la place qui reste */
export class Sketch {
  readonly ground: Rect;
  readonly halls: Hall[] = [];
  readonly houses: House[] = [];
  readonly flights: Flight[] = [];
  readonly signs: Sign[] = [];
  readonly mounds: Mound[] = [];
  readonly ramps: Ramp[] = [];
  readonly pools: Pool[] = [];
  readonly fences: Fence[] = [];
  things: Thing[] = [];
  readonly gadgets: Gadget[] = [];
  readonly wires: Wire[] = [];
  /** L'arme d'une salle piégée : elle passe avant celles qu'on place au hasard */
  readonly baits: Blueprint["arms"][number][] = [];
  /** Où l'on a peint, où pousse l'herbe, où le sol est adouci */
  readonly paint: Layer;
  readonly grass: Layer;
  readonly soft: Layer;
  /** Les rues et les places : on n'y met que des obstacles isolés */
  readonly roads: Rect[] = [];
  /** Des sentiers, d'un point à un autre */
  readonly trails: (readonly [from: Place, to: Place])[] = [];
  /** En pleine nature : plus d'herbe, plus de cailloux */
  wild = false;
  /** Le milieu de ce qui attire l'œil : rien d'autre ne se met tout près */
  landmark: { readonly x: number; readonly z: number } | null = null;
  /** Ce qui est pris au sol, et sous terre */
  private readonly busy: Layer;
  private readonly dug: Layer;

  constructor(
    readonly dice: Dice,
    w: number,
    d: number,
    readonly skin: Skin = TOWN,
  ) {
    const ground = (this.ground = { x: 0, z: 0, w, d });
    [this.paint, this.grass, this.soft, this.busy, this.dug] = [
      ...[new Layer(ground), new Layer(ground), new Layer(ground)],
      ...[new Layer(ground), new Layer(ground)],
    ] as [Layer, Layer, Layer, Layer, Layer];
  }

  /** Rien n'est bâti là, ni à `gap` cases autour ; une rue y passe peut-être */
  empty(rect: Rect, gap = 0): boolean {
    return (
      inside(rect, grown(this.ground, -RIM)) &&
      !this.busy.some(grown(rect, gap))
    );
  }

  /** On peut bâtir là : ni maison trop près, ni rue */
  clear(rect: Rect, gap = 0): boolean {
    return (
      !this.roads.some((road) => crosses(road, rect)) && this.empty(rect, gap)
    );
  }

  /** Rien n'est creusé là */
  solid(rect: Rect): boolean {
    return inside(rect, this.ground) && !this.dug.some(grown(rect, 1));
  }

  claim(rect: Rect): void {
    this.busy.fill(rect);
  }

  dig(rect: Rect): void {
    this.dug.fill(rect);
  }

  /** Pose ces salles, leur coin nord-ouest ici, sans rien vérifier */
  stamp(bare: Stamp, x: number, z: number, up = 0): void {
    const stamp = this.skin.wear(this.dice, bare);
    const lifted = (level = 0) =>
      level + up === 0 ? {} : { level: level + up };
    for (const { level, ...hall } of stamp.halls) {
      const one = { ...hall, x: hall.x + x, z: hall.z + z, ...lifted(level) };
      this.halls.push(one);
      (one.level === -1 ? this.dug : this.busy).fill(one);
    }
    for (const { level, ...flight } of stamp.flights ?? []) {
      const one = {
        ...{ ...flight, x: flight.x + x, z: flight.z + z },
        ...lifted(level),
      };
      this.flights.push(one);
      this.busy.fill(landing(one, (one.level ?? 0) < 0));
    }
    const { things, signs, arms } = moved(stamp, (i, j) => [i + x, j + z], up);
    this.things.push(...(things ?? []).map(plain));
    this.signs.push(...(signs ?? []).map(plain));
    this.baits.push(...(arms ?? []).map(plain));
    this.rig(stamp, x, z, up);
  }

  /**
   * Ses mécanismes et ses fils, avec des numéros que la carte n'a pas encore ; un seul
   * lustre et un seul piège par carte, les premiers.
   */
  private rig(stamp: Stamp, x: number, z: number, up: number): void {
    const first = Math.max(0, ...this.gadgets.map(({ id }) => id));
    const { gadgets = [] } = carriedTo(stamp, (i, j) => [i + x, j + z], up);
    const known = new Set(this.gadgets.map(({ kind }) => kind));
    this.gadgets.push(
      ...gadgets
        .filter(({ kind }) => !isUnique(kind) || !known.has(kind))
        .map((one) => plain({ ...one, id: one.id + first })),
    );
    for (const wire of stamp.wires ?? []) {
      if ("to" in wire) {
        this.wires.push({ from: wire.from + first, to: wire.to + first });
      }
    }
  }

  /** Pose un bâtiment de la ville, sa façade vers ce côté ; faux s'il ne tient pas */
  house(id: string, side: Side, x: number, z: number, level = 0): boolean {
    const house: House = {
      ...{ id, x, z },
      ...turnTo(id, side),
      ...(level ? { level } : {}),
    };
    if (!this.clear(houseSpace(house), 1)) {
      return false;
    }
    this.houses.push(house);
    this.things.push(...housed(house).things);
    this.busy.fill(houseRect(house));
    return true;
  }

  /** Ce que pèse ce qui est bâti (triangles) */
  get weight(): number {
    return weightOf(this);
  }

  /** La carte telle qu'elle s'enregistre ; ce qui est vide ne s'écrit pas */
  plan(name: string, more: Partial<Blueprint> = {}): Blueprint {
    const { ground, halls } = this;
    const lists = {
      ...{ mounds: this.mounds, ramps: this.ramps, pools: this.pools },
      ...{ fences: this.fences, houses: this.houses, flights: this.flights },
      ...{ things: this.things, signs: this.signs },
      ...{ gadgets: this.gadgets, wires: this.wires },
    };
    const layers = {
      ...{ soft: this.soft.packed, paint: this.paint.packed },
      grass: this.grass.packed,
    };
    return {
      ...{ version: 1, name, ground, halls },
      ...Object.fromEntries(
        Object.entries(lists).filter(([, list]) => list.length > 0),
      ),
      ...Object.fromEntries(
        Object.entries(layers).filter(([, text]) => text !== undefined),
      ),
      ...{ spawns: [], arms: [] },
      ...more,
    };
  }
}

/** Sans ce qui n'a pas de valeur : la carte se relit alors à l'identique */
export const plain = <T extends object>(one: T): T =>
  Object.fromEntries(
    Object.entries(one).filter(([, value]) => value !== undefined),
  ) as T;

/** Les quarts de tour qui tournent la façade de ce bâtiment vers ce côté */
export function turnTo(id: string, side: Side): Pick<House, "turn"> {
  let turn = 0;
  for (let at = houseOf(id)!.front; at !== side; at = NEXT[at]) {
    turn++;
  }
  return turn ? { turn: turn as 1 | 2 | 3 } : {};
}
