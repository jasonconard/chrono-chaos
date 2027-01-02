import { type Blueprint, type Horizon, type Mood, STOREY } from "./blueprint";
import { shiftOf } from "./build-room";
import { CAPS } from "./caps";
import { countOf } from "./cars";
import { landOf } from "./cliffs";
import { soften } from "./contact";
import { weightOf } from "./extras";
import { type Extra, extrasIn } from "./extras-at";
import { type Fixtures, fixturesOf } from "./fixtures";
import { type Placard, placardsIn } from "./placards";
import { glowOf } from "./glow";
import type { Kit, KitPart } from "./kit";
import { Lattice } from "./lattice";
import { type Placed, placeCut, placePieces } from "./place-pieces";
import { shapeOf } from "./rim-pieces";
import { horizonOf } from "./rims";
import { type Layout, erasOf, layoutOf } from "./sheets";
import { type SoilMap, soilMap } from "./soil-map";
import { ZONE, type Zone, weld } from "./weld";

/** Ce que l'éditeur montre : un étage vu de haut, ou la carte entière, toits compris */
export interface Shown {
  readonly level: number;
  readonly roofs: boolean;
}

/** Une carte à dessiner en maquette ; sa vraie lumière se calcule pour jouer (bake.ts) */
export interface Model {
  readonly shown: Shown;
  readonly zones: readonly Zone[];
  /** Où est chaque planche dans l'image que ces maillages attendent (sheets.ts) */
  readonly layout: Layout;
  readonly ground: Zone | null;
  /** La roche de ses flancs, s'il est sculpté */
  readonly rock: Zone | null;
  /** Ses sols peints ; nul s'il n'a que celui de l'horizon */
  readonly soils: SoilMap | null;
  /** Le fond des fosses (m) ; zéro sans relief */
  readonly low: number;
  /** Le poids de toute la carte, étages cachés compris */
  readonly triangles: number;
  /** De la grille au monde (build-room.ts) */
  readonly shift: readonly [number, number];
  /** L'heure choisie, qui change le ciel de la maquette ; sans elle, le soir */
  readonly hour?: Mood["hour"];
  /** Ce qui l'entoure, et change la matière du terrain ; sans lui, le désert */
  readonly horizon?: Horizon;
  /** Ses lampes (glow.ts), maillage par maillage, puis le terrain et sa roche ; sans elle, éteintes */
  readonly glow?: readonly Uint8Array[];
  /** Ses boutons, ses portes…, dans le repère du monde comme en jeu ; sans elle, aucun */
  readonly fixtures?: Fixtures;
  /** Ce qui est écrit sur ses pancartes, à cet étage, dans le repère de la carte */
  readonly placards: readonly Placard[];
  /** Ses figurants, dans le même repère ; sans elle, aucun */
  readonly extras?: readonly Extra[];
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
    return placePieces(lattice, true);
  }
  const limit = (level + 1) * STOREY;
  const whole = fullKit(kit);
  return placeCut(lattice, level).map((one) => {
    const tall = one.scale?.[1] ?? 1;
    const parts = shapeOf(whole, one);
    return parts && !one.outside && one.y + tall * topOf(parts) > limit + 1e-3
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
  const all = placePieces(lattice, true);
  const top = shown.roofs ? Infinity : shown.level;
  const { ground: earth, rock: cliffs } = landOf(lattice, top);
  const layout = layoutOf(erasOf(plan));
  const seen = shown.roofs ? all : seenOf(lattice, kit, shown);
  const zones = weld(seen, ...([fullKit(kit), ZONE, layout] as const));
  soften([...zones, earth, ...(cliffs ? [cliffs] : [])], lattice, top);
  const buried = !shown.roofs && shown.level < 0;
  const full = zones.filter(({ count }) => count > 0);
  const ground = buried || earth.count === 0 ? null : earth;
  const rock = buried || !cliffs?.count ? null : cliffs;
  const land = [ground, rock].filter((zone) => zone !== null);
  const shift = shiftOf(lattice);
  const extras = extrasIn(plan.things ?? [], shift);
  return {
    ...{ shown, zones: full, layout, ground, rock, low: lattice.relief.low },
    hour: plan.mood?.hour ?? "dusk",
    ...{ horizon: horizonOf(plan), soils: soilMap(plan) },
    glow: glowOf([...full, ...land], lattice, top),
    triangles: all.reduce(
      (sum, one) => sum + countOf(one.piece, weigh(shapeOf(kit, one))),
      (earth.index.length + (cliffs?.index.length ?? 0)) / 3 + weightOf(plan),
    ),
    shift,
    fixtures: fixturesOf(plan, lattice),
    placards: placardsIn(
      plan.things ?? [],
      [0, 0],
      new Map(
        seen.flatMap(({ thing, sides = 0 }) =>
          thing === undefined ? [] : [[plan.things![thing]!, sides] as const],
        ),
      ),
    ),
    ...(extras.length > 0 && { extras }),
  };
}
