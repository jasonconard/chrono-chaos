import {
  type Blueprint,
  type Choice,
  type Place,
  type Rect,
  type Side,
  isDoorway,
} from "./blueprint";
import { housed } from "./house-list";
import { type Lattice, each } from "./lattice";
import { placeAt } from "./points";
import { voidsOf } from "./rims";

/** Un pas devant une porte : si près du vide, on y tombe en sortant (m) */
const PACE = 1;
/** La moitié du passage d'une porte de bâtiment (m) */
const HALF_DOOR = 0.6;

interface Ledge {
  readonly pick: Choice;
  /** Le milieu de sa porte */
  readonly at: Place;
}

/** Les portes qui donnent à moins d'un mètre d'un vide : la première de chaque salle */
export function ledgesOf(plan: Blueprint, lattice: Lattice): readonly Ledge[] {
  const voids = voidsOf(plan);
  if (voids.length === 0) {
    return [];
  }
  const { x, z, w, d } = plan.ground!;
  /** Ce qui sépare ce rectangle d'un bord (m) */
  const gap = (side: Side, rect: Rect): number =>
    ({
      ...{ n: rect.z - z, s: z + d - rect.z - rect.d },
      ...{ w: rect.x - x, e: x + w - rect.x - rect.w },
    })[side];
  /** On tombe en sortant de cette case : au bord, une salle a toujours un mur ou une rampe */
  const falls = (i: number, j: number): boolean =>
    voids.some((side) => {
      if (gap(side, { x: i, z: j, w: 1, d: 1 }) > 0) {
        return false;
      }
      const axis = side === "n" || side === "s" ? "x" : "z";
      const [ei, ej] = [i + (side === "e" ? 1 : 0), j + (side === "s" ? 1 : 0)];
      return lattice.edge(0, axis, ei, ej).kind === "none";
    });
  const found = new Map<number, Ledge>();
  const look = (axis: "x" | "z", i: number, j: number) => {
    const { kind, part, a, b } = lattice.edge(0, axis, i, j);
    if (!isDoorway(kind) || part !== 0) {
      return;
    }
    const [di, dj] = axis === "x" ? [1, 0] : [0, 1];
    // (les deux cases d'un côté du passage, puis celles de l'autre)
    const near = [0, 1].some((back) =>
      [0, 1].some((k) => falls(i + k * di - back * dj, j + k * dj - back * di)),
    );
    const hall = [a, b].map((cell) => cell?.hall ?? -1).find((own) => own >= 0);
    if (near && hall !== undefined && !found.has(hall)) {
      const at = placeAt({ x: i + di, z: j + dj, level: 0 });
      found.set(hall, { pick: { kind: "hall", at: hall }, at });
    }
  };
  each({ x, z, w: w + 1, d: d + 1 }, (i, j) => {
    look("x", i, j);
    look("z", i, j);
  });
  const houses = (plan.houses ?? []).flatMap((house, at): Ledge[] => {
    const door = housed(house).doors.find(({ x: dx, z: dz, to }) => {
      const across = to === "n" || to === "s";
      const [px, pz] = [
        dx - (across ? HALF_DOOR : to === "w" ? PACE : 0),
        dz - (across ? (to === "n" ? PACE : 0) : HALF_DOOR),
      ];
      const step = {
        ...{ x: px, z: pz },
        w: across ? 2 * HALF_DOOR : PACE,
        d: across ? PACE : 2 * HALF_DOOR,
      };
      return voids.some((side) => gap(side, step) < 0);
    });
    return door
      ? [
          {
            pick: { kind: "house", at },
            at: placeAt({ x: door.x, z: door.z, level: house.level ?? 0 }),
          },
        ]
      : [];
  });
  return [...found.values(), ...houses];
}
