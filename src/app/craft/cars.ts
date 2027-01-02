import type { CarModel, CarSpot } from "../sim/cars";
import { type Blueprint, STOREY, type Thing } from "./blueprint";
import { breaks } from "./breakables";
import { SHAPES } from "./shapes";
import { degrees, placed } from "./thing-box";

interface Parked {
  readonly model: CarModel;
  /** Où est l'avant quand on ne l'a pas tournée */
  readonly nose: CarSpot["nose"];
}
const x = (model: CarModel): Parked => ({ model, nose: "x+" });

/**
 * Les voitures. On les pose et on les déplace comme le reste ; en jeu, elles se dessinent à
 * part (render/cars-view.ts) et explosent (sim/cars.ts). La même liste que
 * tools/car-shapes.mjs, qui leur donne leurs formes.
 */
export const PARKED: Readonly<Record<string, Parked>> = {
  ...{ "alley/berline": x("sedan"), "alley/camion": x("milk") },
  ...{ "alley/taxi": x("cab30"), "alley/coupe": x("coupe") },
  "alley/livraison": x("truck30"),
  "karaoke/taxi": { model: "taxi_jp", nose: "x-" },
  ...{ "karaoke/mini": x("kei"), "karaoke/sportive": x("sport") },
  "karaoke/camionnette": x("keitruck"),
  "manor/voiture": { model: "finned", nose: "z+" },
};

/** Pas plus par carte : chacune se dessine à part */
export const MOST_CARS = 16;

export const isCar = ({ piece }: Pick<Thing, "piece">): boolean =>
  !!PARKED[piece];

/** Posé dans la carte, mais dessiné à part en jeu : ce qui se casse, et ce qui explose */
export const isApart = (thing: Pick<Thing, "piece">): boolean =>
  breaks(thing) || isCar(thing);

/** Dans le sens où tourne un objet, et l'angle de chacun : l'avant des modèles est vers x+ */
const NOSES = ["x+", "z-", "x-", "z+"] as const;
/** Elle descend un peu dans le sol, comme celles des cartes du jeu (m) */
const SUNK = 0.2;

/** Ce que le jeu en fait, dans le repère de la carte : ses volumes tournent par quarts de tour */
function spotOf(thing: Thing): CarSpot | null {
  const spec = PARKED[thing.piece];
  if (!spec) {
    return null;
  }
  const { x, z, y = 0, level = 0, turn = 0, scale } = thing;
  const quarter = Math.round(turn / 90);
  const from = NOSES.indexOf(spec.nose);
  const nose = NOSES[(((from + quarter) % 4) + 4) % 4]!;
  const boxes = SHAPES[thing.piece]!.boxes.map((box) =>
    placed(box, { ...thing, turn: quarter * 90 }),
  );
  const side = (k: number) =>
    k < 3
      ? Math.min(...boxes.map((box) => box[k]!))
      : Math.max(...boxes.map((box) => box[k]!));
  // (le capot : le morceau qui va le plus loin devant)
  const [way, front] = nose[1] === "+" ? [1, 3] : [-1, 0];
  const at = front + (nose[0] === "x" ? 0 : 2);
  const [x0, y0, z0, x1, y1, z1] = boxes.reduce((a, b) =>
    (b[at]! - a[at]!) * way > 0 ? b : a,
  );
  const yaw = degrees(from * 90 + turn);
  return {
    ...{ model: spec.model, x, y: level * STOREY + y, z, nose },
    yaw: (yaw * Math.PI) / 180,
    ...(scale === undefined ? {} : { scale }),
    body: {
      min: [side(0), side(1) - SUNK, side(2)],
      max: [side(3), side(4), side(5)],
    },
    engine: { min: [x0, y0, z0], max: [x1, y1, z1] },
  };
}

export const carsIn = ({ things = [] }: Blueprint): readonly CarSpot[] =>
  things.flatMap((thing) => spotOf(thing) ?? []);

/** Une voiture pèse quatre fois les premières, mais ne se dessine que si on la voit */
const SEEN = 0.25;
/** Ce que compte cette pièce dans la place d'une carte, en triangles (`FULL`, dans model.ts) */
export const countOf = (piece: string, triangles: number): number =>
  isCar({ piece }) ? Math.round(triangles * SEEN) : triangles;

/** Il y en a déjà assez ; `own` : le rang de celle qu'elle remplace */
export const parkedFull = (
  things: readonly Thing[],
  piece: string,
  own = -1,
): boolean =>
  isCar({ piece }) &&
  things.filter((one, at) => at !== own && isCar(one)).length >= MOST_CARS;
