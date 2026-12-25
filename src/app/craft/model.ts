import { type Blueprint, STOREY } from "./blueprint";
import { shiftOf } from "./build-room";
import { CAPS } from "./caps";
import { soften } from "./contact";
import type { Kit, KitPart } from "./kit";
import { Lattice } from "./lattice";
import { type Placed, placeCut, placePieces } from "./place-pieces";
import { type Zone, terrain, weld } from "./weld";

/** Ce que l'éditeur montre : un étage vu de haut, ou la carte entière, toits compris */
export interface Shown {
  readonly level: number;
  readonly roofs: boolean;
}

/** Une carte à dessiner en maquette, sans sa lumière : elle se calcule pour jouer */
export interface Model {
  readonly shown: Shown;
  readonly zones: readonly Zone[];
  readonly ground: Zone | null;
  /** Le poids de toute la carte, étages cachés compris */
  readonly triangles: number;
  /** De la grille au monde (build-room.ts) */
  readonly shift: readonly [number, number];
}

/** Une carte pleine, en triangles : au-delà, un téléphone ne suit plus */
export const FULL = 240_000;

/** Le kit, et ce qui ferme les murs coupés */
const kits = new WeakMap<Kit, Kit>();
function fullKit(kit: Kit): Kit {
  let full = kits.get(kit);
  if (!full) {
    kits.set(kit, (full = new Map([...kit, ...CAPS])));
  }
  return full;
}

const sizes = new WeakMap<readonly KitPart[], number>();
/** Le haut d'une pièce, dans son repère (m) */
function topOf(parts: readonly KitPart[]): number {
  let top = sizes.get(parts);
  if (top === undefined) {
    top = -Infinity;
    for (const { places } of parts) {
      for (let k = 1; k < places.length; k += 3) {
        top = Math.max(top, places[k]!);
      }
    }
    sizes.set(parts, top);
  }
  return top;
}

/** Les pièces qu'on voit, coupées au plafond de l'étage regardé */
export function seenOf(
  lattice: Lattice,
  kit: Kit,
  { level, roofs }: Shown,
): Placed[] {
  if (roofs) {
    return placePieces(lattice);
  }
  const limit = (level + 1) * STOREY;
  const whole = fullKit(kit);
  return placeCut(lattice, level).map((one) => {
    const tall = one.scale?.[1] ?? 1;
    const parts = whole.get(one.piece);
    return parts && one.y + tall * topOf(parts) > limit + 1e-3
      ? {
          ...one,
          clip: [...(one.clip ?? []), [0, 1, 0, (limit - one.y) / tall]],
        }
      : one;
  });
}

const weigh = (parts: readonly KitPart[] | undefined): number =>
  parts?.reduce((sum, { index }) => sum + index.length / 3, 0) ?? 0;

/** Ce que l'éditeur dessine à chaque geste */
export function modelOf(plan: Blueprint, kit: Kit, shown: Shown): Model {
  const lattice = new Lattice(plan);
  const all = placePieces(lattice);
  const earth = terrain(lattice);
  const zones = weld(
    shown.roofs ? all : seenOf(lattice, kit, shown),
    fullKit(kit),
  );
  soften([...zones, earth], lattice);
  const buried = !shown.roofs && shown.level < 0;
  return {
    shown,
    zones: zones.filter(({ count }) => count > 0),
    ground: buried || earth.count === 0 ? null : earth,
    triangles: all.reduce(
      (sum, { piece }) => sum + weigh(kit.get(piece)),
      earth.index.length / 3,
    ),
    shift: shiftOf(lattice),
  };
}
