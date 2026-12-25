import type { Blueprint } from "./blueprint";
import { shiftOf } from "./build-room";
import { TUFTS, grassParts, tuftsOf } from "./grass";
import { readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { GROUND, Lattice } from "./lattice";
import { packed } from "./mask";
import { FULL, modelOf } from "./model";
import { placeCut, placePieces } from "./place-pieces";
import { reliefOf } from "./relief";
import { casts } from "./workshop";

const kit = readKit(kitOnDisk());
const masked = (
  w: number,
  d: number,
  value: (i: number, j: number) => number,
) =>
  packed(
    Uint8Array.from({ length: w * d }, (_, k) =>
      value(k % w, Math.floor(k / w)),
    ),
  );
const meadow = (more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "Pré", halls: [], spawns: [], arms: [] },
  ...{ ground: { x: 0, z: 0, w: 40, d: 25 }, grass: masked(40, 25, () => 1) },
  ...more,
});
const cellsOf = (plan: Blueprint) => {
  const cells = new Map<string, number>();
  for (const { x, z } of tuftsOf(new Lattice(plan))) {
    const key = `${Math.floor(x)},${Math.floor(z)}`;
    cells.set(key, (cells.get(key) ?? 0) + 1);
  }
  return cells;
};

describe("les herbes", () => {
  it("en mettent trois touffes au plus par case, toujours au même endroit", () => {
    const cells = cellsOf(meadow());
    expect(cells.size).toBe(1000);
    expect(Math.max(...cells.values())).toBe(3);
    expect(tuftsOf(new Lattice(meadow()))).toEqual(
      tuftsOf(new Lattice(meadow())),
    );
    // (une touffe ne dépend que de sa case : peindre à côté ne la bouge pas)
    const half = meadow({ grass: masked(40, 25, (i) => (i < 20 ? 1 : 0)) });
    const kept = tuftsOf(new Lattice(meadow())).filter(({ x }) => x < 20);
    expect(tuftsOf(new Lattice(half))).toEqual(kept);
  });

  it("pèsent moins de 8 % de la jauge pour 1 000 m²", () => {
    const weight = (plan: Blueprint) =>
      modelOf(plan, kit, { level: 0, roofs: false }).triangles;
    const own = weight(meadow()) - weight(meadow({ grass: undefined }));
    expect(own).toBeGreaterThan(0.03 * FULL);
    expect(own).toBeLessThan(0.08 * FULL);
  });

  it("suivent le sol, et ne poussent ni sur la roche ni sous l'eau", () => {
    const plan = meadow({
      mounds: [
        { x: 4, z: 4, w: 8, d: 8, high: 3 },
        { x: 20, z: 6, w: 6, d: 6, high: 2 },
      ],
      soft: masked(40, 25, (i, j) =>
        i > 1 && i < 6 && j > 5 && j < 10 ? 1 : 0,
      ),
      pools: [{ x: 30, z: 5, w: 6, d: 6, deep: true }],
    });
    const relief = reliefOf(plan);
    let high = 0;
    for (const { x, y, z } of tuftsOf(new Lattice(plan))) {
      expect(relief.steep(Math.floor(x), Math.floor(z))).toBe(false);
      expect(relief.depth(Math.floor(x), Math.floor(z))).toBe(0);
      expect(y).toBeCloseTo(relief.heightAt(x, z), 1);
      high += y > 1.9 ? 1 : 0;
    }
    expect(high).toBeGreaterThan(100);
  });

  it("laissent les salles, les bâtiments et les objets", () => {
    const plan = meadow({
      halls: [{ x: 2, z: 2, w: 6, d: 5, dress: "saloon" }],
      houses: [{ id: "barber", x: 20, z: 6 }],
      things: [{ piece: "comptoir", x: 12, z: 12 }],
    });
    const lattice = new Lattice(plan);
    for (const { x, z } of tuftsOf(lattice)) {
      const [i, j] = [Math.floor(x), Math.floor(z)];
      expect(lattice.cell(0, i, j)!.hall).toBe(GROUND);
      expect(lattice.houseAt(0, i, j)).toBeNull();
      expect(Math.abs(x - 12) < 0.5 && Math.abs(z - 12) < 0.2).toBe(false);
    }
    expect(cellsOf(plan).size).toBeGreaterThan(850);
  });

  it("ont la couleur du sol peint sous elles", () => {
    const plan = meadow({
      mood: { horizon: "manor" },
      paint: masked(40, 25, (i) => (i < 10 ? 1 + 1 : i < 20 ? 1 + 0 : 0)),
    });
    const eras = (from: number, to: number) =>
      new Set(
        tuftsOf(new Lattice(plan))
          .filter(({ x }) => x > from && x < to)
          .map(({ era }) => era),
      );
    expect(eras(0, 10)).toEqual(new Set(["castle"]));
    expect(eras(10, 20)).toEqual(new Set(["town"]));
    expect(eras(20, 40)).toEqual(new Set(["manor"]));
    const lit = (name: string) => grassParts(name)![0]!.tints!.join();
    expect(lit("herbe:castle:0")).not.toBe(lit("herbe:town:0"));
  });

  it("se posent comme des pièces basses, sans ombre au soleil", () => {
    const lattice = new Lattice(meadow());
    const [dx] = shiftOf(lattice);
    const pieces = placePieces(lattice).filter(({ piece }) =>
      piece.startsWith("herbe:"),
    );
    const tufts = tuftsOf(lattice);
    expect(pieces).toHaveLength(tufts.length);
    expect(pieces[0]!.x).toBeCloseTo(tufts[0]!.x + dx);
    expect(pieces.some((one) => casts(lattice, one))).toBe(false);
    for (const era of ["town", "castle", "tower", "alley", "planet", "manor"]) {
      for (let k = 0; k < TUFTS; k++) {
        const [part] = grassParts(`herbe:${era}:${k}`)!;
        const ys = part!.places.filter((_, i) => i % 3 === 1);
        expect(Math.max(...ys)).toBeLessThan(0.42);
        expect(part!.index.length / 3).toBeLessThanOrEqual(8);
      }
    }
  });

  it("se voient de haut, sauf d'une cave", () => {
    const lattice = new Lattice(
      meadow({ mounds: [{ x: 4, z: 4, w: 8, d: 8, high: 3.8 }] }),
    );
    const seen = (level: number) =>
      placeCut(lattice, level).filter(({ piece }) => piece.startsWith("herbe"))
        .length;
    expect(seen(0)).toBe(tuftsOf(lattice).length);
    expect(seen(-1)).toBe(0);
  });
});
