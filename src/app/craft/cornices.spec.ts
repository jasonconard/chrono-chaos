import type { Blueprint, Hall } from "./blueprint";
import { HALF, STOREY } from "./blueprint";
import { Lattice } from "./lattice";
import { type Placed, placeCut, placePieces } from "./place-pieces";

const plan = (...halls: Hall[]): Blueprint => ({
  ...{ version: 1, name: "essai", spawns: [], arms: [], halls },
  ground: { x: 0, z: 0, w: 30, d: 30 },
});
const house = (more: Partial<Hall> = {}): Hall => ({
  ...{ x: 6, z: 6, w: 10, d: 8, dress: "alley/flat" },
  ...more,
});
const crowns = (from: Blueprint) => {
  const found = placePieces(new Lattice(from)).filter(({ piece }) =>
    piece.startsWith("corniche-toit"),
  );
  const only = (piece: string) => found.filter((one) => one.piece === piece);
  return {
    runs: only("corniche-toit"),
    corners: only("corniche-toit-angle"),
    ends: only("corniche-toit-bout"),
  };
};
/** Coupée en biais, ou d'équerre contre un mur */
const cuts = (runs: readonly Placed[]) =>
  runs.flatMap(({ clip = [] }) => clip.map((plane) => plane.join()));

describe("la corniche sous un toit plat", () => {
  it("fait le tour du dernier étage, coins compris, portes ou pas", () => {
    for (const tall of [1, 2] as const) {
      const { runs, corners, ends } = crowns(
        plan(
          house({
            ...{ tall, walls: { s: [{ at: 4, kind: "door" }], e: "curtain" } },
          }),
        ),
      );
      expect(runs).toHaveLength(36);
      expect(corners).toHaveLength(4);
      expect(ends).toHaveLength(0);
      const y = (tall - 1) * STOREY;
      expect([...runs, ...corners].every((one) => one.y === y)).toBe(true);
      expect(cuts(runs)).toEqual([]);
    }
  });

  it("n'est qu'à Bourbon Alley, et jamais entre deux étages", () => {
    expect(crowns(plan(house({ dress: "saloon" }))).runs).toHaveLength(0);
    expect(crowns(plan(house({ dress: "manor/hall" }))).runs).toHaveLength(0);
    const two = crowns(plan(house(), house({ level: 1 })));
    expect(new Set(two.runs.map(({ y }) => y))).toEqual(new Set([STOREY]));
    // (une cour n'a pas de toit)
    expect(crowns(plan(house({ dress: "alley/lane" }))).runs).toHaveLength(0);
  });

  it("deux salles qui se touchent n'en ont pas entre elles, et un angle rentrant se coupe en biais", () => {
    const { runs, corners, ends } = crowns(
      plan(house(), house({ x: 16, z: 6, w: 4, d: 4 })),
    );
    // (le tour des deux, moins ce qu'elles partagent)
    expect(runs).toHaveLength(36 + 16 - 8);
    expect(corners).toHaveLength(5);
    expect(ends).toHaveLength(0);
    expect(cuts(runs).sort()).toEqual(["-1,0,1,0", "1,0,1,1"]);
  });

  it("s'arrête au nu d'un mur plus haut, et se ferme au bout d'un mur", () => {
    const annex = crowns(
      plan(house({ tall: 2 }), house({ x: 16, z: 8, w: 4, d: 4 })),
    );
    const low = annex.runs.filter(({ y }) => y === 0);
    expect(low).toHaveLength(4 + 4 + 4);
    expect(cuts(low).sort()).toEqual(
      [`-1,0,0,${-HALF}`, `1,0,0,${1 - HALF}`].sort(),
    );
    // Le même mur continue plus haut : la corniche a un bout
    const flush = crowns(
      plan(house({ tall: 2 }), house({ x: 16, z: 6, w: 4, d: 8 })),
    );
    expect(flush.ends).toHaveLength(2);
    expect(flush.ends.map(({ scale }) => scale?.[0] ?? 1).sort()).toEqual([
      ...[-1, 1],
    ]);
  });

  it("s'ouvre là où un escalier de secours arrive sur le toit", () => {
    const lane = house({ x: 6, z: 14, w: 10, d: 9, dress: "alley/lane" });
    const flights = [{ x: 10, z: 14, to: "n" }] as const;
    const { runs, ends } = crowns({
      ...plan(house({ top: "terrace" }), lane),
      flights,
    });
    // (le jeu met le milieu du terrain, en 15, à l'origine)
    const south = runs.filter(({ z, turn }) => z === -1 && turn === 0);
    expect(south.map(({ x }) => x + 15)).toEqual([6, 7, 8, 9, 12, 13, 14, 15]);
    expect(ends.map(({ x, z }) => [x + 15, z + 15])).toEqual([
      ...[
        [10, 14],
        [12, 14],
      ],
    ]);
  });

  it("vue de haut, elle part avec le toit qu'on retire", () => {
    const lattice = new Lattice(plan(house()));
    const names = placeCut(lattice, 0).map(({ piece }) => piece);
    expect(names.filter((one) => one.startsWith("corniche"))).toEqual([]);
  });
});
