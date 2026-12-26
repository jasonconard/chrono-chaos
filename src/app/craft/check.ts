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
  type Gadget,
  type GadgetKind,
  POINTS,
  type Place,
  type PointKind,
} from "./blueprint";
import { Clutter } from "./clutter";
import { type Trouble, troubleOf } from "./gadgets";
import type { Lattice } from "./lattice";
import { ledgesOf } from "./ledges";
import { AREAS, BASES, modesOf } from "./modes";
import { pitsOf } from "./pits";
import { placeAt, pointsOf } from "./points";
import {
  BOUNDS,
  FRAGILE,
  fragileIn,
  isMarked,
  lackIn,
  unseenIn,
} from "./quests";
import { chamberAt } from "./surprises";
import { seenBy } from "./wires";
import { isSwitch } from "./works";

export { modesOf } from "./modes";

/** Ce qui ne va pas sur une carte */
export type Fault =
  | {
      readonly kind: "spawns" | "arms" | "kits" | "areas" | "bases";
      readonly have: number;
      readonly want: number;
    }
  /** Le défi : il lui faut des anneaux, des cartons, ou de quoi casser */
  | {
      readonly kind: "marks" | "props";
      readonly have: number;
      readonly want: number;
    }
  /** On n'y entre pas, ou plus de la moitié est bouchée */
  | { readonly kind: "lonely" | "cramped"; readonly hall: number }
  /** On y tombe, et on n'en ressort pas */
  | { readonly kind: "pit"; readonly at: Place }
  /** Un point où l'on n'arrive pas */
  | { readonly kind: "lost"; readonly pick: Choice }
  /** Un carton qu'on ne voit pas depuis son poste */
  | { readonly kind: "unseen"; readonly pick: Choice }
  /** Sa porte donne à moins d'un mètre d'un vide : à chacun de voir */
  | { readonly kind: "ledge"; readonly pick: Choice }
  /** Un déclencheur qui ne commande rien, ou une pièce que rien ne sert : à chacun de voir */
  | { readonly kind: "idle"; readonly pick: Choice; readonly what: GadgetKind }
  /** Un mécanisme qui a perdu ce qui le porte : son mur, sa porte, son sol, son plafond… */
  | {
      readonly kind: "broken";
      readonly pick: Choice;
      readonly what: GadgetKind;
      readonly why: Exclude<Trouble, "flight" | "ride" | "end">;
    }
  /** Quelque chose gêne son vol ou son trajet, ou son arrivée a perdu son sol */
  | {
      readonly kind: "blocked";
      readonly pick: Choice;
      readonly what: GadgetKind;
      readonly why: "flight" | "ride" | "end";
    };

export interface Report {
  /** Du plus grave au plus léger ; huit au plus */
  readonly faults: readonly (Fault & {
    readonly blocks: readonly GameMode[];
    readonly at: Place | null;
  })[];
  readonly modes: readonly GameMode[];
}

/** Ce défaut-là se laisse au joueur : un choix, un fil, ou un défi qu'il est seul à voir */
const BY_HAND = ["ledge", "idle", "marks", "props"] as const;
type ByHand = (typeof BY_HAND)[number];
export const isByHand = <T extends Fault>(
  fault: T,
): fault is Extract<T, { kind: ByHand }> =>
  (BY_HAND as readonly string[]).includes(fault.kind);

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
    ...questIn(plan, floor.lattice),
    // (en sortir rend aussi les points qui sont au fond)
    ...pitsOf(floor).map(
      ({ at }) => ({ kind: "pit", at, blocks: [] }) as const,
    ),
    ...lostIn(floor).map(({ pick, at }) => ({
      ...({ kind: "lost", pick, blocks: [], at } as const),
    })),
    ...stuckIn(plan, floor.lattice),
    ...lonely.map((hall) => room("lonely", hall)),
    ...ledgesOf(plan, floor.lattice).map(
      (ledge) => ({ kind: "ledge", ...ledge, blocks: [] }) as const,
    ),
    ...idleIn(plan, floor.lattice),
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

const placeOf = ({ x, z, level = 0 }: Place) => placeAt({ x, z, level });

/** Ce qui empêche de tenter le défi, et les cartons qui ne serviront pas */
function questIn(plan: Blueprint, lattice: Lattice): Report["faults"] {
  const { quest, marks = [] } = plan;
  const kind = lackIn(plan);
  const lack =
    kind === "marks" && quest && isMarked(quest.kind)
      ? [marks.length, BOUNDS[quest.kind].least]
      : kind === "props"
        ? [fragileIn(plan), FRAGILE]
        : null;
  return [
    ...(kind && lack
      ? [{ kind, have: lack[0]!, want: lack[1]!, blocks: [], at: null }]
      : []),
    ...unseenIn(plan, lattice).map((at) => ({
      ...{ kind: "unseen" as const, pick: { kind: "mark" as const, at } },
      ...{ blocks: [], at: placeOf(marks[at]!) },
    })),
  ];
}

/** Les mécanismes qui ne marcheront pas : sans mur, sans porte, sans sol, ou bouchés */
function stuckIn(plan: Blueprint, lattice: Lattice): Report["faults"] {
  return (plan.gadgets ?? []).flatMap((gadget, at): Report["faults"] => {
    const why = troubleOf(plan, lattice, gadget);
    const { kind: what, end } = gadget;
    const own = { pick: { kind: "gadget", at }, what, blocks: [] } as const;
    switch (why) {
      case null:
        return [];
      case "flight":
      case "ride":
      case "end":
        return [
          {
            ...{ kind: "blocked", ...own, why },
            at: placeOf(why === "end" && end ? end : gadget),
          },
        ];
      default:
        return [{ kind: "broken", ...own, why, at: placeOf(gadget) }];
    }
  });
}

/** Ce qui ne sert à rien : un bouton sans fil, un ordinateur sans caméra… */
const idleIn = (plan: Blueprint, lattice: Lattice): Report["faults"] =>
  (plan.gadgets ?? []).flatMap((gadget, at): Report["faults"] =>
    serves(plan, lattice, gadget)
      ? []
      : [
          {
            ...{ kind: "idle", pick: { kind: "gadget", at }, blocks: [] },
            ...{ what: gadget.kind, at: placeOf(gadget) },
          },
        ],
  );

/** Sert-il à quelque chose dans cette carte ? */
function serves(plan: Blueprint, lattice: Lattice, gadget: Gadget): boolean {
  const { arms, gadgets = [], wires = [] } = plan;
  const { id, kind } = gadget;
  if (isSwitch(kind)) {
    return wires.some(({ from }) => from === id);
  }
  switch (kind) {
    case "ceiling": {
      const room = chamberAt(lattice, gadget);
      const inside = ({ x, z, level = 0 }: Place) =>
        level === room?.level &&
        Math.floor(x) >= room.x &&
        Math.floor(x) < room.x + room.w &&
        Math.floor(z) >= room.z &&
        Math.floor(z) < room.z + room.d;
      // (sans fil, l'arme de la pièce le déclenche ; sans pièce, c'est un autre défaut)
      return (
        !room ||
        arms.some(inside) ||
        wires.some((wire) => "to" in wire && wire.to === id)
      );
    }
    case "computer":
      return gadgets.some((one) => one.kind === "camera");
    case "camera":
      return seenBy(plan, gadget).length > 0;
    default:
      return true;
  }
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
      // (un carton se regarde, on n'y va pas)
      const card = kind === "mark" && floor.plan.quest?.kind === "range";
      const fine =
        card ||
        (floor.reaches(place) &&
          !slips(place) &&
          (!born || floor.stands({ x, z, level })));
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
