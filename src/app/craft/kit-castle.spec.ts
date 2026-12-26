import type { Blueprint, Hall } from "./blueprint";
import { ARCH_TOP, HALF, OPENINGS } from "./blueprint";
import { type Kit, readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { Lattice } from "./lattice";
import { OBJECTS } from "./objects";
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
/** Ce qui remplit une ouverture : l'aire de ce qui regarde la salle, et de son dos (m²) */
function filling(piece: string, top: number): { front: number; back: number } {
  const area = { front: 0, back: 0 };
  for (const { places, index } of partsOf(kit, piece)!) {
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => [
        ...places.subarray(3 * index[i + k]!, 3 * index[i + k]! + 3),
      ]) as [number[], number[], number[]];
      const all = [a, b, c];
      const flat = all.every((p) => Math.abs(p[2]! - a[2]!) < 1e-4);
      const within = all.every(
        ([x, y]) => x! > 0.17 && x! < 1.83 && y! >= 2 - 1e-4 && y! < top + 1e-3,
      );
      if (!flat || !within) {
        continue;
      }
      const turn =
        ((b[0]! - a[0]!) * (c[1]! - a[1]!) -
          (b[1]! - a[1]!) * (c[0]! - a[0]!)) /
        2;
      if (turn < 0 && a[2]! < 0.02) {
        area.back -= turn;
      } else if (turn > 0 && Math.abs(a[2]! - HALF) < 1e-3) {
        area.front += turn;
      }
    }
  }
  return area;
}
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
  ...["toit-coin-e", "faitage", "panneau", "chaine"],
];

describe("le kit du château", () => {
  it("a ses pièces à lui, à la place de celles du western", () => {
    expect(PIECES.filter((one) => !kit.has(`castle/${one}`))).toEqual([]);
    expect(PIECES.filter((one) => !partsOf(kit, one))).toEqual([]);
  });

  it("aucun objet ne porte le nom d'une pièce : l'un effacerait l'autre", () => {
    const objects = OBJECTS.filter(({ era }) => era === "castle");
    expect(objects.length).toBeGreaterThan(70);
    for (const { id } of objects) {
      const slots = new Set(partsOf(kit, id)!.map(({ slot }) => slot));
      expect([id, [...slots]]).toEqual([id, ["planche"]]);
      expect(PIECES).not.toContain(id.slice("castle/".length));
    }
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

  it("au-dessus d'un arc, la matière du mur continue sans se retourner", () => {
    const off = new Set<string>();
    for (const [name, { high }] of ARCHED) {
      for (const [piece, slot] of [
        [`mur-${name}`, "high"],
        [`facade-${name}`, "siding"],
      ] as const) {
        const { places, uvs } = kit
          .get(`castle/${piece}`)!
          .find((part) => part.slot === slot)!;
        for (let i = 0; i < places.length / 3; i++) {
          const [x, y, z] = places.subarray(3 * i, 3 * i + 3);
          // (en mètres : la matière avance avec le mur, et se répète tous les deux mètres)
          const shift = (uvs[2 * i]! - x! + 4) % 2;
          const front = Math.abs(z! - HALF) < 1e-3 && y! <= high + 1e-3;
          if (front && Math.min(shift, 2 - shift) > 0.01) {
            off.add(piece);
          }
        }
      }
    }
    expect([...off]).toEqual([]);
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

  it("ce qui remplit le haut d'un arc a son dos, qu'on voit de la salle d'à côté", () => {
    for (const [name, { high }] of ARCHED) {
      for (const piece of sides(name)) {
        const { front, back } = filling(`castle/${piece}`, high);
        expect([piece, front > 0.05]).toEqual([piece, true]);
        expect([piece, back]).toEqual([piece, expect.closeTo(front, 3)]);
      }
    }
  });

  it("son arche reste sous celle du western : rien à voir entre les deux", () => {
    const curve = (x: number) =>
      2.45 + 0.4 * Math.sin((Math.PI * (x - HALF)) / (2 - 2 * HALF));
    const inside = points("castle/mur-arche").filter(
      ([x, y, z]) => x! > 0.2 && x! < 1.8 && y! > 2 && z! === 0,
    );
    expect(inside.length).toBeGreaterThan(0);
    for (const x of new Set(inside.map((p) => p[0]!))) {
      const under = inside.filter((p) => p[0] === x).map((p) => p[1]!);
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
