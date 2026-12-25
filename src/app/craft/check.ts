import type { GameMode } from "../sim/world";
import {
  Floor,
  GIVES,
  SLOTS,
  SPAWNS,
  lonelyIn,
  middleOf,
  moreSpawns,
} from "./auto";
import {
  type Blueprint,
  type Choice,
  POINTS,
  type Place,
  type PointKind,
} from "./blueprint";
import { Clutter } from "./clutter";
import { ledgesOf } from "./ledges";
import { AREAS, BASES, modesOf } from "./modes";
import { pitsOf } from "./pits";
import { placeAt, pointsOf } from "./points";

export { modesOf } from "./modes";

/** Ce qui ne va pas sur une carte */
export type Fault =
  | {
      readonly kind: "spawns" | "arms" | "kits" | "areas" | "bases";
      readonly have: number;
      readonly want: number;
    }
  /** On n'y entre pas, ou plus de la moitié est bouchée */
  | { readonly kind: "lonely" | "cramped"; readonly hall: number }
  /** On y tombe, et on n'en ressort pas */
  | { readonly kind: "pit"; readonly at: Place }
  /** Un point où l'on n'arrive pas */
  | { readonly kind: "lost"; readonly pick: Choice }
  /** Sa porte donne à moins d'un mètre d'un vide : à chacun de voir */
  | { readonly kind: "ledge"; readonly pick: Choice };

export interface Report {
  /** Du plus grave au plus léger ; huit au plus */
  readonly faults: readonly (Fault & {
    readonly blocks: readonly GameMode[];
    readonly at: Place | null;
  })[];
  readonly modes: readonly GameMode[];
}

/** Au-delà, on ne lirait plus */
const MOST = 8;

/** Cherche ce qui manque, les salles où l'on n'entre pas et les points hors d'atteinte */
export function inspect(plan: Blueprint): Report {
  const modes = modesOf(plan);
  if (modes.length === 0) {
    return { faults: [], modes };
  }
  const floor = new Floor(plan);
  const { arms, kits = [], areas = [], bases = [], spawns } = plan;
  const count = (
    kind: "spawns" | "arms" | "kits" | "areas" | "bases",
    have: number,
    want: number,
    blocks: readonly GameMode[] = [],
  ): Report["faults"] =>
    have < want ? [{ kind, have, want, blocks, at: null }] : [];
  const room = (kind: "lonely" | "cramped", hall: number) => {
    const { level = 0, ...rect } = plan.halls[hall]!;
    const at = placeAt({ ...middleOf(rect), level });
    return { kind, hall, blocks: [], at } as const;
  };
  const lonely = lonelyIn(floor);
  const faults: Report["faults"] = [
    ...count(
      ...(["areas", areas.length, AREAS] as const),
      (["hourglass", "zones"] as const).filter((one) => !modes.includes(one)),
    ),
    ...count("bases", bases.length, BASES, ["heist"]),
    // (en sortir rend aussi les points qui sont au fond)
    ...pitsOf(floor).map(
      ({ at }) => ({ kind: "pit", at, blocks: [] }) as const,
    ),
    ...lostIn(floor).map(({ pick, at }) => ({
      ...({ kind: "lost", pick, blocks: [], at } as const),
    })),
    ...lonely.map((hall) => room("lonely", hall)),
    ...ledgesOf(plan, floor.lattice).map(
      (ledge) => ({ kind: "ledge", ...ledge, blocks: [] }) as const,
    ),
    // (sur une petite carte, autant qu'il en tient)
    ...count(
      ...(["spawns", spawns.length] as const),
      spawns.length < SPAWNS.most ? moreSpawns(floor).length : 0,
    ),
    ...count("arms", new Set(arms.map(({ slot }) => slot)).size, SLOTS.length),
    ...count(
      "kits",
      new Set(kits.map(({ gives }) => gives)).size,
      GIVES.length,
    ),
    ...plan.halls
      .map((_, hall) => hall)
      .filter((hall) => !lonely.includes(hall) && isCramped(floor, hall))
      .map((hall) => room("cramped", hall)),
  ];
  return { faults: faults.slice(0, MOST), modes };
}

/** Les points où l'on n'arrive pas ; un combattant doit aussi pouvoir s'y tenir debout */
export function lostIn(floor: Floor): { pick: Choice; at: Place }[] {
  const { lattice } = floor;
  /** Au fond de l'eau, ou sur une pente trop raide */
  const slips = ({ x, z, level = 0 }: Place) => {
    const [i, j] = [Math.floor(x), Math.floor(z)];
    return level === 0 && lattice.earth(i, j) && lattice.relief.hostile(i, j);
  };
  return (Object.keys(POINTS) as PointKind[]).flatMap((kind) =>
    pointsOf(floor.plan, kind).flatMap((place, at) => {
      const { x, z, level = 0 } = place;
      const born = kind === "spawn" || kind === "gate";
      const fine =
        floor.reaches(place) &&
        !slips(place) &&
        (!born || floor.stands({ x, z, level }));
      return fine ? [] : [{ pick: { kind, at }, at: placeAt({ x, z, level }) }];
    }),
  );
}

/** Plus de la moitié de ce sol est hors d'atteinte, à cause de ses meubles */
export function isCramped(floor: Floor, hall: number): boolean {
  const { w, d } = floor.lattice.halls[hall]!;
  // (quatre places par case : la moitié atteinte, inutile de chercher)
  if ((floor.size.get(hall) ?? 0) >= 2 * w * d) {
    return false;
  }
  const own = [...Clutter.of(floor, hall).nooks.values()].filter(
    (nook) => nook.hall === hall,
  );
  const reached = own.filter((nook) => nook.reached).length;
  const free = own.filter(({ under }) => under.length === 0).length;
  // (les meubles d'une petite chambre en prennent vite la moitié : on compte ce qui
  // reste autour, sauf s'il n'en reste presque rien)
  return reached < free / 2 || reached < own.length / 5;
}
