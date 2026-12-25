import type { Block } from "./room";
import type { PaneSpot } from "./glass";

export type Point = [x: number, y: number, z: number];

export const box = (
  look: Block["look"],
  min: Point,
  max: Point,
  more: Pick<Block, "rise" | "hidden" | "edge" | "open"> = {},
): Block => ({ look, min, max, ...more });

/** Porte les collisions d'un modèle du décor (design/town/) : jamais dessiné */
export const model = (look: Block["look"], min: Point, max: Point): Block =>
  box(look, min, max, { hidden: true });

/** Une balustrade à barreaux, dessinée par le décor : on tire à travers */
export const bars = (min: Point, max: Point): Block =>
  box("plank", min, max, { hidden: true, open: true });

/**
 * Un objet sur pieds : on ne passe pas, mais on tire dessous. Plein à partir de la
 * hauteur `from`, ou seulement là où sont les morceaux `solid`.
 */
export const raised = (min: Point, max: Point, from: number): Block[] => [
  bars(min, max),
  model("plank", [min[0], from, min[2]], max),
];
export const pieces = (
  min: Point,
  max: Point,
  solid: [Point, Point][],
): Block[] => [bars(min, max), ...solid.map(([a, b]) => model("plank", a, b))];

/** Une rampe coupée en `x` : aucun morceau n'en chevauche un autre */
export function split(ramp: Block, x: number): Block[] {
  const { min, max, rise } = ramp;
  const t = (x - min[0]) / (max[0] - min[0]);
  const y = min[1] + (max[1] - min[1]) * (rise === "x+" ? t : 1 - t);
  const west: Block = { ...ramp, max: [x, max[1], max[2]] };
  const east: Block = { ...ramp, min: [x, min[1], min[2]] };
  const [low, high] = rise === "x+" ? [west, east] : [east, west];
  return [
    { ...low, max: [low.max[0], y, low.max[2]] },
    { ...high, min: [high.min[0], y, high.min[2]] },
    // (plein jusqu'au sol)
    model(ramp.look, [...high.min], [high.max[0], y, high.max[2]]),
  ];
}

/** Une porte ou une fenêtre : de `from` à `to`, entre deux hauteurs */
export interface Hole {
  readonly from: number;
  readonly to: number;
  readonly sill?: number;
  readonly top: number;
}

/** Épaisseur des murs : le minimum pour ne jamais être traversés */
const THICK = 0.35;

/**
 * Un mur le long de x ou de z, découpé autour de ses ouvertures (de gauche à droite).
 * Son dessin est dans design/town/buildings.py, avec les mêmes mesures.
 */
export function wall(
  along: "x" | "z",
  [from, to]: [number, number],
  at: number,
  [low, high]: [number, number],
  look: Block["look"],
  holes: readonly Hole[] = [],
): Block[] {
  const part = (a: number, b: number, y0: number, y1: number): Block =>
    along === "x"
      ? model(look, [a, y0, at], [b, y1, at + THICK])
      : model(look, [at, y0, a], [at + THICK, y1, b]);
  const blocks: Block[] = [];
  let edge = from;
  for (const hole of holes) {
    blocks.push(part(edge, hole.from, low, high));
    blocks.push(part(hole.from, hole.to, hole.top, high));
    if (hole.sill !== undefined) {
      blocks.push(part(hole.from, hole.to, low, hole.sill));
    }
    edge = hole.to;
  }
  return [...blocks, part(edge, to, low, high)];
}

/** Les vitres d'un mur, au milieu de son épaisseur */
export const glaze = (
  along: "x" | "z",
  at: number,
  holes: readonly Hole[],
): PaneSpot[] =>
  holes.map(({ from, to, sill = 0, top }) => {
    const [side, deep] = [(from + to) / 2, at + THICK / 2];
    return {
      ...(along === "x" ? { x: side, z: deep } : { x: deep, z: side }),
      ...{ y: (sill + top) / 2, along, wide: to - from, high: top - sill },
    };
  });

export const pane = (from: number, to: number): Hole => ({
  ...{ from, to, sill: 1.15, top: 2.35 },
});

export const paneUp = (from: number, to: number): Hole => ({
  ...{ from, to, sill: 4.8, top: 6 },
});

export const door = (from: number, to: number): Hole => ({
  from,
  to,
  top: 2.8,
});

/** Des poteaux alignés, dessinés par le décor (design/town/buildings.py) */
export const posts = (
  xs: readonly number[],
  z: number,
  [y0, y1]: readonly [number, number],
  look: Block["look"] = "plank",
  half = 0.1,
): Block[] =>
  xs.map((x) =>
    model(look, [x - half, y0, z - half], [x + half, y1, z + half]),
  );

/** Des tonneaux sous un porche */
export const barrels = (xs: readonly number[], z: number): Block[] =>
  posts(xs, z, [0.2, 1], "plank", 0.3);

/** Le plancher des étages : dessous et dessus (m) */
export const FLOOR = [3.4, 3.8] as const;
/** La balustrade d'un étage : on s'y accroupit, on peut sauter par-dessus */
const RAIL = 0.85;

export const rail = (x0: number, z0: number, x1: number, z1: number): Block =>
  bars([x0, FLOOR[1], z0], [x1, FLOOR[1] + RAIL, z1]);

/** Une porte ou une fenêtre d'étage */
export const doorUp = (from: number, to: number): Hole => ({
  from,
  to,
  top: 6.1,
});
/**
 * Un escalier plein, dessiné par le décor : du sol `low`, en `foot`, jusqu'au
 * plancher de l'étage, en `head`.
 */
export const stairs = (
  [foot, head]: [number, number],
  [z0, z1]: [number, number],
  low: number,
): Block => ({
  ...model(
    "plank",
    [Math.min(foot, head), low, z0],
    [Math.max(foot, head), FLOOR[1], z1],
  ),
  rise: head > foot ? "x+" : "x-",
});

/** Hauteur d'une main courante au-dessus des marches, et épaisseur (m) */
const HAND = 0.95;
const GRIP = 0.1;

/**
 * La main courante d'un escalier, sur son bord `z-` ou `z+` : des barreaux qui
 * suivent la pente, par-dessus les marches.
 */
export function banister(
  { min, max, rise }: Block,
  side: "z-" | "z+",
): Block[] {
  const [z0, z1] =
    side === "z-" ? [min[2], min[2] + GRIP] : [max[2] - GRIP, max[2]];
  const foot = min[1] + HAND;
  return [
    {
      ...bars([min[0], foot, z0], [max[0], max[1] + HAND, z1]),
      ...(rise && { rise }),
    },
    bars([min[0], min[1], z0], [max[0], foot, z1]),
  ];
}

/** Un morceau de plancher ; `seen` : dans une pièce, sinon caché par la façade */
export const slab = (
  [x0, x1]: [number, number],
  [z0, z1]: [number, number],
  seen = true,
): Block =>
  (seen ? box : model)("plank", [x0, FLOOR[0], z0], [x1, FLOOR[1], z1]);
