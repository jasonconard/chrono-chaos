import { STRIDE, type Samples } from "./bake";
import { type Era, HALF, type House, STOREY, type Side } from "./blueprint";
import { type Dress, DRESSES, type Paint, dressOf } from "./dresses";
import { housed } from "./house-list";
import type { Axis, Grid } from "./lattice";

/** Le milieu d'un passage à battants, au sol, dans le repère de la carte (m) */
export interface Doorway {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** L'axe du mur */
  readonly along: Axis;
  /** La porte d'un bâtiment : plus large et plus haute que celle d'une salle */
  readonly tall?: true;
  /** Une salle d'un autre univers à côté : ses battants ont la forme des siens */
  readonly era?: Era;
  /** Et celle de son habillage, s'il en a une à lui (`Dress.form`) */
  readonly form?: string;
  /** La matière de leur cadre, celle de cette salle ; sans elle, celle du saloon */
  readonly leaf?: Paint;
}

/** Du milieu du passage à ses gonds : le tableau du chambranle (design/kit/western.py) */
export const HINGE = 1 - HALF - 0.004;

/** Les battants d'un bâtiment : du milieu du passage à ses gonds (m), et leur taille */
export const TALL = { half: 1.2, scale: [1.46, 1.2, 1] } as const;
/** Son plancher (m) */
const SILL = 0.2;

/** Les passages à battants d'un bâtiment, au milieu de ses murs, et leur côté */
export function batwingsOf(house: House): (Doorway & { readonly to: Side })[] {
  const { spec, doors } = housed(house);
  const y = (house.level ?? 0) * STOREY + SILL;
  return (spec.swings ? doors : []).map(({ x, z, to }) => {
    const inward = to === "n" || to === "w" ? HALF : -HALF;
    const [along, at] =
      to === "n" || to === "s"
        ? (["x", { x, z: z + inward }] as const)
        : (["z", { x: x + inward, z }] as const);
    return { ...at, y, along, to, tall: true };
  });
}

/** Des deux salles d'une porte, celle qui y met la sienne (`Dress.hatch`) */
export const hatchOf = (sides: readonly Dress[]): Dress | undefined =>
  sides.find(({ hatch }) => hatch);

/** Des deux salles d'une porte, celle dont on voit les battants ; un porche ne passe qu'à défaut */
export const leafOwner = (sides: readonly Dress[]): Dress | undefined =>
  hatchOf(sides) ??
  sides.find(({ era }) => era) ??
  sides.find(({ outside }) => !outside) ??
  sides[0];

/** L'habillage dont un battant prend les couleurs : celui de son univers, et de sa forme */
export const leafDress = (era: Era, form?: string): Dress => {
  const all = Object.values(DRESSES).filter((dress) => dress.era === era);
  return (
    all.find((dress) => dress.form === form) ?? all[0] ?? DRESSES["saloon"]!
  );
};

/** Chaque passage à battants de la carte, étage par étage */
export function doorsOf(grid: Grid): Doorway[] {
  const { low, high } = grid;
  const { x, z, w, d } = grid.bounds;
  const found: Doorway[] = [];
  for (let level = low; level <= high; level++) {
    for (const along of ["x", "z"] as const) {
      for (let j = z; j <= z + d; j++) {
        for (let i = x; i <= x + w; i++) {
          const { kind, part, a, b } = grid.edge(level, along, i, j);
          if (kind === "swing" && part === 0) {
            // (celui d'une salle d'un autre univers, s'il y en a une à côté)
            const sides = [a, b].flatMap((cell) => {
              const hall = cell && grid.halls[cell.hall];
              return hall ? [dressOf(hall)] : [];
            });
            const { era, form, paints } = leafOwner(sides) ?? {};
            found.push({
              ...(along === "x" ? { x: i + 1, z: j } : { x: i, z: j + 1 }),
              ...{ y: level * STOREY, along },
              ...{ ...(era && { era }), leaf: paints?.leaf },
              ...(form ? { form } : {}),
            });
          }
        }
      }
    }
  }
  return [...found, ...(grid.plan.houses ?? []).flatMap(batwingsOf)];
}

/** Les deux battants, fermés, du passage qui commence à ce point de la grille */
export const leavesOf = (along: Axis, i: number, j: number) =>
  along === "x" ? leavesAt(along, i + 1, j) : leavesAt(along, i, j + 1);

/** Les deux battants, fermés, d'un passage dont on connaît le milieu */
export const leavesAt = (along: Axis, x: number, z: number, half = HINGE) =>
  along === "x"
    ? ([
        { x: x - half, z, turn: 0 },
        { x: x + half, z, turn: 180 },
      ] as const)
    : ([
        { x, z: z + half, turn: 90 },
        { x, z: z - half, turn: 270 },
      ] as const);

/** Autour d'un passage, les points des murs qui l'éclairent : jusqu'où, et entre quelles hauteurs (m) */
const AROUND = { reach: 1.5, low: 0.3, high: 2.3 } as const;

/**
 * La lumière de chaque passage (bake.ts, STRIDE nombres chacun) : celle des murs d'à côté,
 * les plus proches d'abord, ou à défaut du point le plus proche. Les battants bougent, on ne
 * calcule donc pas la leur.
 */
export function lightAround(
  doors: readonly Doorway[],
  { count, places }: Samples,
  light: Float32Array,
): Float32Array {
  const out = new Float32Array(STRIDE * doors.length);
  const { reach, low, high } = AROUND;
  doors.forEach((door, at) => {
    const own = out.subarray(STRIDE * at, STRIDE * (at + 1));
    let [sum, best, far] = [0, -1, Infinity];
    for (let i = 0; i < count; i++) {
      const dx = places[3 * i]! - door.x;
      const up = places[3 * i + 1]! - door.y;
      const dz = places[3 * i + 2]! - door.z;
      const flat = dx * dx + dz * dz;
      const d2 = flat + up * up;
      if (d2 < far) {
        [best, far] = [i, d2];
      }
      if (flat < reach * reach && up > low && up < high) {
        const part = 1 / (0.1 + flat);
        sum += part;
        for (let k = 0; k < STRIDE; k++) {
          own[k]! += part * light[STRIDE * i + k]!;
        }
      }
    }
    if (sum > 0) {
      own.forEach((value, k) => (own[k] = value / sum));
    } else if (best >= 0) {
      own.set(light.subarray(STRIDE * best, STRIDE * (best + 1)));
    }
  });
  return out;
}
