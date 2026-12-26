import type { Blueprint, Hall } from "./blueprint";
import { ARCH_TOP, HALF, OPENINGS } from "./blueprint";
import { type Kit, readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { Lattice } from "./lattice";
import { placePieces } from "./place-pieces";
import { partsOf, shapeOf } from "./rim-pieces";

const kit: Kit = readKit(kitOnDisk());
/** Les sommets d'une pièce : x, y, z */
const points = (piece: string): (readonly number[])[] =>
  partsOf(kit, piece)!.flatMap(({ places }) =>
    Array.from({ length: places.length / 3 }, (_, i) => [
      ...places.subarray(3 * i, 3 * i + 3),
    ]),
  );
const box = (piece: string) =>
  [Math.min, Math.max].flatMap((far) =>
    [0, 1, 2].map((k) => far(...points(piece).map((p) => p[k]!))),
  );
const sides = (name: string) => [`mur-${name}`, `facade-${name}`];
/** Un raccord, et le bas de son arc (m) */
const ARCHED = [
  ...([
    ["porte", OPENINGS.door],
    ["fenetre", OPENINGS.window],
    ["vitre", OPENINGS.glass],
    ["baie", OPENINGS.curtain],
    ["arche", { low: 0, high: ARCH_TOP }],
  ] as const),
];
const PIECES = [
  ...["mur", "facade", "angle", "angle-facade", "bande", "parapet"],
  ...ARCHED.flatMap(([name]) => sides(name)),
  ...["parapet-angle", "chaperon", "chaperon-angle", "poutre", "poteau"],
  ...["balustrade", "potelet", "frise", "battant", "escalier", "rampe-o"],
  ...["rampe-e", "toit-bas", "toit-cote-o", "toit-cote-e", "toit-coin-o"],
  ...["toit-coin-e", "faitage"],
];

describe("le kit du château", () => {
  it("a ses pièces à lui, à la place de celles du western", () => {
    expect(PIECES.filter((one) => !kit.has(`castle/${one}`))).toEqual([]);
    expect(PIECES.filter((one) => !partsOf(kit, one))).toEqual([]);
  });

  it("ne déborde jamais d'une matière, qui fait deux mètres de côté", () => {
    const over = new Set<string>();
    for (const piece of PIECES) {
      for (const { slot, uvs } of kit.get(`castle/${piece}`)!) {
        if (uvs.some((v) => v < -0.001 || v > 2.001)) {
          over.add(`${piece} ${slot}`);
        }
      }
    }
    expect([...over]).toEqual([]);
  });

  it("ferme ses murs à la même place et à la même hauteur", () => {
    for (const piece of PIECES.filter((one) => /^(mur|facade)/.test(one))) {
      const [mine, theirs] = [box(`castle/${piece}`), box(piece)];
      for (const k of [0, 1, 3, 4]) {
        expect([piece, k, mine[k]]).toEqual([
          ...[piece, k, expect.closeTo(theirs[k]!, 2)],
        ]);
      }
      // (rien derrière le milieu du mur : l'autre moitié est à la salle voisine)
      expect(mine[2]).toBeGreaterThanOrEqual(-1e-6);
    }
  });

  it("ses arcs laissent libre tout ce que l'ouverture laisse passer sous 2 m", () => {
    const [left, right] = [HALF + 0.005, 2 - HALF - 0.005];
    for (const [name, { low, high }] of ARCHED) {
      for (const piece of sides(name)) {
        const inside = points(`castle/${piece}`).filter(
          ([x, y]) =>
            x! > left && x! < right && y! > low + 0.001 && y! < high - 0.03,
        );
        // (il y a bien un arc)
        expect([piece, inside.length > 0]).toEqual([piece, true]);
        const lowest = Math.min(...inside.map((p) => p[1]!));
        expect([piece, lowest >= 2]).toEqual([piece, true]);
      }
    }
  });

  it("une arche contre celle du western : la sienne est toujours dessous, et fermée derrière", () => {
    const curve = (x: number) =>
      2.45 + 0.4 * Math.sin((Math.PI * (x - HALF)) / (2 - 2 * HALF));
    const back = points("castle/mur-arche").filter(
      ([x, , z]) => x! > HALF && x! < 2 - HALF && z! > 0.001 && z! < 0.02,
    );
    expect(back.length).toBeGreaterThan(0);
    for (const x of new Set(back.map((p) => p[0]!))) {
      const under = back.filter((p) => p[0] === x).map((p) => p[1]!);
      expect(Math.min(...under)).toBeLessThan(curve(x) + 0.02);
    }
  });

  it("une salle ne pèse pas plus d'un tiers de plus que la même au western", () => {
    const weigh = (dress: string, more: Partial<Hall>) => {
      const hall: Hall = {
        ...{ x: 6, z: 6, w: 10, d: 8, dress },
        walls: {
          s: [{ at: 4, kind: "door" }],
          n: [{ at: 4, kind: "window" }],
        },
        ...more,
      };
      const plan: Blueprint = {
        ...{ version: 1, name: "essai", spawns: [], arms: [], halls: [hall] },
        ground: { x: 0, z: 0, w: 24, d: 24 },
      };
      return placePieces(new Lattice(plan)).reduce(
        (sum, one) =>
          sum +
          shapeOf(kit, one)!.reduce((all, { index }) => all + index.length, 0) /
            3,
        0,
      );
    };
    for (const more of [
      ...([{ top: "gable" }, { top: "terrace", rim: "rail" }] as const),
      { top: "gable", tall: 2 } as const,
    ]) {
      const [mine, theirs] = [
        weigh("castle/keep", more),
        weigh("saloon", more),
      ];
      expect(mine / theirs).toBeLessThan(1.3);
    }
  });
});
