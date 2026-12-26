import type { Block } from "./room";
import { LIFT } from "./movers";
import { PAD } from "./pads";
import { flightTo } from "./leaps";
import { type Point, type Works, isLive } from "./works";

/** Un passage qui ne se marche pas ; `at` : le rang du mécanisme dans sa liste */
export interface Link {
  readonly kind: "warp" | "fling" | "ride";
  readonly at: number;
  /** Pour une plateforme et un téléporteur : par quel bout on entre */
  readonly end: 0 | 1;
  readonly from: Point;
  readonly to: Point;
  /** Ce qu'il coûte, en mètres de marche */
  readonly cost: number;
  readonly open: () => boolean;
}

/** Un passage qu'une porte ferme : `shut`, on ne peut pas l'ouvrir soi-même */
export interface Guard extends Pick<Block, "min" | "max"> {
  readonly shut: () => boolean;
}

/** Ce que les chemins savent des mécanismes */
export interface Ways {
  readonly links: readonly Link[];
  readonly guards: readonly Guard[];
  /** Où l'on ne passe pas par hasard : sur un téléporteur ou un tremplin */
  readonly pads: readonly (Point & { readonly wide: number })[];
}

export const NO_WAYS: Ways = { links: [], guards: [], pads: [] };

/** Ce qu'un robot fait de chemin en une seconde (m) */
const PACE = 3.5;

/** Les passages d'une arène ; leur état est lu à chaque recherche de chemin */
export function waysOf(works: Works | null): Ways {
  if (!works) {
    return NO_WAYS;
  }
  const { spec, movers } = works;
  const links: Link[] = [];
  spec.portals.forEach(({ ends, by }, at) => {
    const open = () => isLive(works, by);
    for (const end of [0, 1] as const) {
      const [from, to] = [ends[end], ends[end ? 0 : 1]];
      links.push({ kind: "warp", at, end, from, to, cost: 1, open });
    }
  });
  spec.springs.forEach((spring, at) => {
    const { to, by } = spring;
    const cost = 1 + flightTo(spring, to).time * PACE;
    const open = () => isLive(works, by);
    links.push({ kind: "fling", at, end: 0, from: spring, to, cost, open });
  });
  movers.forEach(({ spot }, at) => {
    const { kind, min, max, way, by } = spot;
    // (une plateforme commandée part quand un autre le décide : ils n'y montent pas)
    if (kind !== "platform" || by.length > 0) {
      return;
    }
    const [x, z] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
    const here = { x, y: max[1], z };
    const there = { x: x + way[0], y: max[1] + way[1], z: z + way[2] };
    const time = Math.hypot(...way) / LIFT.speed;
    // (la traversée, et la moitié d'un aller-retour à l'attendre)
    const cost = (2 * time + 2 * LIFT.pause) * PACE;
    const open = () => true;
    for (const end of [0, 1] as const) {
      const [from, to] = end ? [there, here] : [here, there];
      links.push({ kind: "ride", at, end, from, to, cost, open });
    }
  });
  const guards = movers.flatMap(({ spot }, at) =>
    spot.kind === "platform"
      ? []
      : [
          {
            ...{ min: spot.min, max: spot.max },
            shut: () => spot.by.length > 0 && movers[at]!.goal === 0,
          },
        ],
  );
  const pads = [
    ...spec.portals.flatMap(({ ends }) =>
      ends.map(({ x, y, z }) => ({ x, y, z, wide: PAD.portal })),
    ),
    ...spec.springs.map(({ x, y, z }) => ({ x, y, z, wide: PAD.spring })),
  ];
  return { links, guards, pads };
}
