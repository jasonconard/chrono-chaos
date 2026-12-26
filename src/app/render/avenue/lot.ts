import type { Side } from "../../craft/blueprint";
import type { Edges } from "../desert";
import type { Site } from "../horizon-site";

/** Le trottoir du pâté de la carte (m) */
export const CURB = 3.5;
/** L'avenue à quatre voies est au sud, où donnent les façades ; des rues ailleurs (m) */
export const ROADS: Readonly<Record<Side, number>> = {
  ...{ n: 8, s: 14, w: 8, e: 8 },
};
/** Le trottoir d'en face, jusqu'aux façades (m) */
export const WALK = 4;
/** Du côté d'un vide, la parcelle voisine est un chantier : sa fosse s'arrête là (m) */
export const PIT = 26;
/** La chaussée est un peu plus basse que les trottoirs (m) */
export const LOW = -0.15;
/** Les pâtés d'en face, du milieu de la carte à leur fond (m) ; ils ont au moins un rang */
const FULL = 94;
const ONE_ROW = 18.5;

type Point = readonly [x: number, z: number];

/**
 * Un côté d'un rectangle, vu de dehors : on le suit de gauche à droite (`run`), et on
 * s'enfonce dans le rectangle (`deep`).
 */
export interface Edge {
  readonly side: Side;
  readonly long: number;
  /** Les côtés à sa gauche et à sa droite */
  readonly before: Side;
  readonly after: Side;
  /** Un objet posé là regarde dehors (rad) */
  readonly turn: number;
  readonly at: (run: number, deep: number) => Point;
}

export function edgeOf({ left, right, back, front }: Edges, side: Side): Edge {
  const [wide, tall] = [right - left, front - back];
  switch (side) {
    case "s":
      return {
        ...{ side, long: wide, before: "w", after: "e", turn: 0 },
        at: (run, deep) => [left + run, front - deep],
      };
    case "n":
      return {
        ...{ side, long: wide, before: "e", after: "w", turn: Math.PI },
        at: (run, deep) => [right - run, back + deep],
      };
    case "e":
      return {
        ...{ side, long: tall, before: "s", after: "n", turn: Math.PI / 2 },
        at: (run, deep) => [right - deep, front - run],
      };
    case "w":
      return {
        ...{ side, long: tall, before: "n", after: "s", turn: -Math.PI / 2 },
        at: (run, deep) => [left + deep, back + run],
      };
  }
}

/** Ce rectangle, chaque côté poussé d'autant (m) */
export const grown = (
  { left, right, back, front }: Edges,
  by: (side: Side) => number,
): Edges => ({
  ...{ left: left - by("w"), right: right + by("e") },
  ...{ back: back - by("n"), front: front + by("s") },
});

/** Un pâté d'immeubles d'en face, et ses côtés qui donnent sur une rue */
export interface Block {
  readonly edges: Edges;
  readonly streets: readonly Side[];
  /** Celui qui regarde la carte */
  readonly faces: Side;
  /** En face d'un côté de la carte, plutôt que d'un de ses coins */
  readonly straight: boolean;
}

/** Le pâté de la carte, et les rues qui en font le tour */
export class Lot {
  /** La carte et ses fosses, sans leur trottoir */
  readonly pit: Edges;
  /** Le bord des rues : du côté de la carte, puis du côté d'en face */
  readonly inner: Edges;
  readonly outer: Edges;
  readonly blocks: readonly Block[];
  /** Du milieu de la carte au fond des pâtés (m) */
  readonly far: number;

  constructor(readonly site: Pick<Site, "edges" | "open" | "middle">) {
    const { edges, middle } = site;
    this.pit = grown(edges, (side) => (this.opens(side) ? PIT : 0));
    this.inner = grown(this.pit, () => CURB);
    this.outer = grown(this.inner, (side) => ROADS[side]);
    const { inner, outer } = this;
    const [mx, mz] = middle;
    const streets = Math.max(
      ...[mx - outer.left, outer.right - mx],
      ...[mz - outer.back, outer.front - mz],
    );
    this.far = Math.max(FULL, streets + WALK + ONE_ROW);
    const { far } = this;
    const xs = [
      ...([
        [mx - far, outer.left],
        [inner.left, inner.right],
        [outer.right, mx + far],
      ] as const),
    ];
    const zs = [
      ...([
        [mz - far, outer.back],
        [inner.back, inner.front],
        [outer.front, mz + far],
      ] as const),
    ];
    this.blocks = zs.flatMap(([back, front], j) =>
      xs.flatMap(([left, right], i): Block[] => {
        if (i === 1 && j === 1) {
          return [];
        }
        const streets: Side[] = [
          ...(j > 0 ? (["n"] as const) : []),
          ...(j < 2 ? (["s"] as const) : []),
          ...(i > 0 ? (["w"] as const) : []),
          ...(i < 2 ? (["e"] as const) : []),
        ];
        const faces = j === 0 ? "s" : j === 2 ? "n" : i === 0 ? "e" : "w";
        const edges = { left, right, back, front };
        return [{ edges, streets, faces, straight: i === 1 || j === 1 }];
      }),
    );
  }

  opens(side: Side): boolean {
    return this.site.open.includes(side);
  }

  /** Du bord de la carte à la chaussée, de ce côté (m) */
  gap(side: Side): number {
    return CURB + (this.opens(side) ? PIT : 0);
  }
}
