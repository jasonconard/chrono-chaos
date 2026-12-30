import type { PaneSpot } from "./glass";
import { Masonry } from "./masonry";
import type { Block } from "./room";

/** Les sols : chaussée, rue, premier, deuxième et toits (m) */
export const FLOORS = {
  ...{ road: -0.12, street: 0, one: 3.4, two: 6.8, roof: 10.2 },
} as const;
const { one: STOREY, roof: R } = FLOORS;
/** Du sol au plafond ; la dalle fait le reste */
const CLEAR = 3.1;
/** Un parapet ou un garde-corps : on s'y accroupit, on peut sauter par-dessus */
export const RAIL = 0.85;
const DOOR = 2.5;
/** Les façades : la ruelle derrière, l'avenue devant ; et l'épaisseur des murs */
const [BACK, FRONT, WALL] = [-18.5, -5, 0.4];
/** La cage d'escalier, d'un palier à l'autre */
const [WELL, FOOT] = [-15, -10.4];
/** Largeur d'un escalier de secours, longueur d'une volée */
const [WIDE, RUN] = [1.6, 4.6];

export type Point = [x: number, y: number, z: number];

/** Un objet que le décor habille d'un modèle ; `south` : il regarde le nord */
export interface Thing {
  readonly kind: string;
  readonly min: Point;
  readonly max: Point;
  readonly south: boolean;
}

export type Tone = "red" | "pink" | "blue" | "cyan" | "green" | "gold" | "pale";
/** Une enseigne lumineuse : à plat sur une façade, ou en drapeau (visible des deux côtés) */
export interface Board extends Thing {
  readonly tone: Tone;
}
type Rise = NonNullable<Block["rise"]>;

const TURNED = { "x+": "x-", "x-": "x+", "z+": "z-", "z-": "z+" } as const;

/**
 * Un terrain décrit comme s'il était au nord de l'avenue. `south` : il est retourné d'un
 * demi-tour, si bien que les deux côtés de la rue se valent.
 */
export class Lot {
  constructor(
    private readonly m: Masonry,
    private readonly panes: PaneSpot[],
    private readonly south = false,
    private readonly things: Thing[] = [],
    private readonly boards: Board[] = [],
  ) {}

  /** Un objet plein, dessiné par son propre modèle */
  thing(kind: string, look: Block["look"], min: Point, max: Point): this {
    const [low, high] = this.at(min, max);
    this.things.push({ kind, min: low, max: high, south: this.south });
    this.m.fill(look, low, high);
    return this;
  }

  /** Une enseigne ; elle arrête les balles */
  board(kind: string, tone: Tone, min: Point, max: Point): this {
    const [low, high] = this.at(min, max);
    this.boards.push({ kind, tone, min: low, max: high, south: this.south });
    this.m.fill("plank", low, high);
    return this;
  }

  fill(look: Block["look"], min: Point, max: Point): this {
    this.m.fill(look, ...this.at(min, max));
    return this;
  }

  carve(min: Point, max: Point): this {
    this.m.carve(...this.at(min, max));
    return this;
  }

  bars(min: Point, max: Point): this {
    this.m.bars(...this.at(min, max));
    return this;
  }

  stairs(rise: Rise, min: Point, max: Point): this {
    this.m.stairs(this.way(rise), "plank", ...this.at(min, max));
    return this;
  }

  /** Perce une fenêtre et pose sa vitre au milieu du mur */
  glaze(min: Point, max: Point): this {
    this.carve(min, max);
    const [low, high] = this.at(min, max);
    const [x, y, z] = low.map((from, k) => (from + high[k]!) / 2) as Point;
    const [dx, dy, dz] = low.map((from, k) => high[k]! - from) as Point;
    const along = dx > dz ? "x" : "z";
    this.panes.push({ x, y, z, along, wide: Math.max(dx, dz), high: dy });
    return this;
  }

  /** Une volée en fer : les balles passent. `rail` : le côté du vide */
  flight(rise: Rise, min: Point, max: Point, rail: "min" | "max"): this {
    const [low, high] = this.at(min, max);
    const way = this.way(rise);
    this.m.put({
      ...{ look: "plank", min: low, max: high, rise: way },
      ...{ hidden: true, open: true },
    });
    const [along, across] = rise[0] === "x" ? ([0, 2] as const) : [2, 0];
    const steps = 6;
    for (let i = 0; i < steps; i++) {
      const [a, b] = [[...min], [...max]] as [Point, Point];
      const up = rise[1] === "+" ? i : steps - 1 - i;
      const far = max[along]! - min[along]!;
      const tall = max[1] - min[1];
      a[along] = min[along]! + (far * i) / steps;
      b[along] = min[along]! + (far * (i + 1)) / steps;
      a[1] = min[1] + (tall * up) / steps;
      b[1] = min[1] + (tall * (up + 1)) / steps + RAIL;
      a[across] = rail === "min" ? min[across]! - 0.1 : max[across]!;
      b[across] = rail === "min" ? min[across]! : max[across]! + 0.1;
      this.bars(a, b);
    }
    return this;
  }

  private at([x0, y0, z0]: Point, [x1, y1, z1]: Point): [Point, Point] {
    return this.south
      ? [
          [-x1, y0, -z1],
          [-x0, y1, -z0],
        ]
      : [
          [x0, y0, z0],
          [x1, y1, z1],
        ];
  }

  private way(rise: Rise): Rise {
    return this.south ? TURNED[rise] : rise;
  }
}

export interface Shell {
  readonly x0: number;
  readonly x1: number;
  /** Le côté de la venelle, où finit l'escalier de secours ; l'autre donne sur le passage */
  readonly lane: 1 | -1;
  /** Où monte la première volée, dedans */
  readonly first: "z+" | "z-";
}

/**
 * Un immeuble vide de trois niveaux : sa cage d'escalier du côté du passage, son escalier
 * de secours dans la ruelle, qui tourne le coin, et son toit entouré d'un parapet.
 */
export function raise(lot: Lot, { x0, x1, lane, first }: Shell): void {
  /** Les distances se comptent depuis le mur du passage */
  const box = (
    [u0, u1]: readonly [number, number],
    [y0, y1]: readonly [number, number],
    [z0, z1]: readonly [number, number],
  ): [Point, Point] =>
    lane > 0
      ? [
          [x0 + u0, y0, z0],
          [x0 + u1, y1, z1],
        ]
      : [
          [x1 - u1, y0, z0],
          [x1 - u0, y1, z1],
        ];
  const wide = x1 - x0;
  const well = [WELL, FOOT] as const;
  lot.fill("rock", [x0, 0, BACK], [x1, R, FRONT]);
  for (let k = 0; k < 3; k++) {
    const y = k * STOREY;
    const tall = [y, y + CLEAR] as const;
    lot
      .carve([x0 + WALL, y, BACK + WALL], [x1 - WALL, y + CLEAR, FRONT - WALL])
      .fill("rock", ...box([2, 2.4], tall, well))
      .fill("rock", ...box([4, 4.4], tall, well));
  }
  for (let k = 0; k < 3; k++) {
    const y = k * STOREY;
    const side = k % 2 ? ([2.4, 4] as const) : ([0.4, 2] as const);
    const south = (first === "z+") === (k % 2 === 0);
    lot.stairs(
      south ? "z+" : "z-",
      ...box(side, [y, y + STOREY], [WELL, FOOT]),
    );
    // Le bord du trou, au-dessus du pied de la volée (sur le toit, une cabane le ferme)
    const edge = south ? WELL : FOOT;
    if (k < 2) {
      const rail = [
        edge - (south ? 0.1 : 0),
        edge + (south ? 0 : 0.1),
      ] as const;
      lot.bars(...box(side, [y + STOREY, y + STOREY + RAIL], rail));
    }
  }
  // Le toit : parapet, puis la cabane de l'escalier
  const brow = [R, R + RAIL] as const;
  lot
    .fill("rock", [x0, R, BACK], [x1, R + RAIL, BACK + WALL])
    .fill("rock", [x0, R, FRONT - WALL], [x1, R + RAIL, FRONT])
    .fill("rock", ...box([0, WALL], brow, [BACK + WALL, FRONT - WALL]))
    .fill(
      "rock",
      ...box([wide - WALL, wide], brow, [BACK + WALL, FRONT - WALL]),
    );
  const shed = [R, R + 2.5] as const;
  const shut = first === "z+" ? WELL - WALL : FOOT;
  const long = [Math.min(WELL, shut), Math.max(FOOT, shut + WALL)] as const;
  lot
    .fill("rock", ...box([0, 0.4], shed, long))
    .fill("rock", ...box([2, 2.4], shed, long))
    .fill("rock", ...box([0.4, 2], shed, [shut, shut + WALL]))
    .fill("rock", ...box([0, 2.4], [R + 2.5, R + 2.8], long));
  // L'escalier de secours : deux volées le long de la ruelle, la troisième dans la venelle
  const iron = [BACK - WIDE, BACK] as const;
  const [low, high] = [wide - 2.3 - RUN, wide - 2.3];
  const away = lane > 0 ? "x+" : "x-";
  const deck = (y: number) => [y - 0.15, y] as const;
  const rail = (y: number) => [y, y + RAIL] as const;
  const edge = [BACK - WIDE - 0.1, BACK - WIDE] as const;
  const outer = [wide + WIDE, wide + WIDE + 0.1] as const;
  const [one, two] = [STOREY, 2 * STOREY];
  const turn = BACK + RUN;
  lot
    .flight(away, ...box([low - 2 - RUN, low - 2], [0, one], iron), "min")
    .fill("plank", ...box([low - 2, low], deck(one), iron))
    .bars(...box([low - 2, low], rail(one), edge))
    .carve(
      ...box([low - 1.8, low - 0.2], [one, one + DOOR], [BACK, BACK + WALL]),
    )
    .flight(away, ...box([low, high], [one, two], iron), "min")
    .fill("plank", ...box([high, wide + WIDE], deck(two), iron))
    .bars(...box([high, wide + WIDE], rail(two), edge))
    .bars(...box(outer, rail(two), iron))
    .carve(
      ...box([high + 0.1, high + 1.7], [two, two + DOOR], [BACK, BACK + WALL]),
    )
    .flight(
      ...(["z+", ...box([wide, wide + WIDE], [two, R], [BACK, turn])] as const),
      lane > 0 ? "max" : "min",
    )
    .fill("plank", ...box([wide, wide + WIDE], deck(R), [turn, turn + WIDE]))
    .bars(...box(outer, rail(R), [turn, turn + WIDE]))
    .bars(
      ...box([wide, wide + WIDE], rail(R), [turn + WIDE, turn + WIDE + 0.1]),
    )
    .carve(...box([wide - WALL, wide], rail(R), [turn, turn + WIDE]));
}

/** Une porte dans la façade de l'avenue, à cet étage */
export function open(lot: Lot, x: number, wide: number, y = 0): void {
  lot.carve([x, y, FRONT - WALL], [x + wide, y + DOOR, FRONT]);
}

/** Une porte dans le mur de la ruelle */
export function rear(lot: Lot, x: number): void {
  lot.carve([x, 0, BACK], [x + 1.6, DOOR, BACK + WALL]);
}

/** Une fenêtre sur l'avenue, à cet étage */
export function pane(lot: Lot, x: number, wide: number, y = 0): void {
  lot.glaze([x, y + 1, FRONT - WALL], [x + wide, y + 2.4, FRONT]);
}

/** Un balcon sur l'avenue, au deuxième étage */
export function balcony(lot: Lot, x0: number, x1: number): void {
  const y = 2 * STOREY;
  const out = FRONT + 1.4;
  lot
    .fill("plank", [x0, y - 0.2, FRONT], [x1, y, out])
    .bars([x0, y, out], [x1, y + RAIL, out + 0.1])
    .bars([x0 - 0.1, y, FRONT], [x0, y + RAIL, out + 0.1])
    .bars([x1, y, FRONT], [x1 + 0.1, y + RAIL, out + 0.1]);
}
