import type { Blueprint } from "./blueprint";
import { landAt } from "./land-at";
import { packed } from "./mask";
import type { Ray } from "./pick";
import { reliefOf } from "./relief";

const bare: Blueprint = {
  ...{ version: 1, name: "Vallon", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 40, d: 30 },
};
const map = (more: Partial<Blueprint>): Blueprint => ({ ...bare, ...more });
const mound = { x: 10, z: 8, w: 8, d: 8, high: 3 } as const;
const down = (x: number, z: number): Ray => ({
  ...{ from: [x, 40, z], way: [0, -1, 0] },
});
/** Un regard de la maquette : d'un endroit en l'air vers ce point */
const toward = (from: Ray["from"], to: Ray["from"]): Ray => ({
  from,
  way: [to[0] - from[0], to[1] - from[1], to[2] - from[2]],
});

describe("le terrain sous le doigt", () => {
  it("est à zéro sur une carte plate ; hors du terrain, il n'y a rien", () => {
    const { spot, y, pick } = landAt(bare, toward([5, 20, 40], [12, 0, 9]))!;
    expect([spot.x, spot.z, y]).toEqual([
      ...[expect.closeTo(12, 2), expect.closeTo(9, 2), expect.closeTo(0, 6)],
    ]);
    expect(pick).toBeNull();
    expect(landAt(map({ mounds: [mound] }), down(-5, 60))).toBeNull();
    expect(landAt(map({ mounds: [mound] }), down(40.01, 5))).toBeNull();
    expect(landAt({ ...bare, ground: undefined }, down(5, 5))).toBeNull();
    const up: Ray = { from: [5, 20, 5], way: [0, 1, 0.2] };
    expect(landAt(bare, up)).toBeNull();
  });

  it("est le dessus du plateau qui cache le sol derrière lui", () => {
    const plan = map({ mounds: [mound] });
    const ray = toward([14, 20, 40], [14, 3, 12]);
    const { spot, y, pick } = landAt(plan, ray)!;
    expect(y).toBeCloseTo(3);
    expect(spot.z).toBeCloseTo(12);
    expect(pick).toEqual({ kind: "mound", at: 0 });
  });

  it("est le flanc qu'on touche, et c'est le plateau ou la fosse qu'on reprend", () => {
    const low = toward([14, 10, 30], [14, 1, 16]);
    const flank = landAt(map({ mounds: [mound] }), low)!;
    expect(flank.y).toBeCloseTo(1);
    expect(flank.spot.z).toBeCloseTo(16, 1);
    expect(flank.pick).toEqual({ kind: "mound", at: 0 });
    const pit = map({ mounds: [{ ...mound, high: -3 }] });
    const inner = landAt(pit, toward([14, 10, 30], [14, -1, 8]))!;
    expect(inner.y).toBeCloseTo(-1);
    expect(inner.pick).toEqual({ kind: "mound", at: 0 });
  });

  it("suit les pentes exactement comme le relief", () => {
    const soft = packed(
      Uint8Array.from({ length: 1200 }, (_, k) => ((k * 7) % 11 < 7 ? 1 : 0)),
    );
    const plan = map({
      mounds: [mound, { x: 20, z: 6, w: 9, d: 9, high: -2 }],
      ...{ soft, ramps: [{ x: 6, z: 10, w: 4, d: 3, to: "e" as const }] },
    });
    const relief = reliefOf(plan);
    for (let k = 0; k < 400; k++) {
      const [x, z] = [(k * 7.31) % 40, (k * 3.17) % 30];
      const from = [20 + (k % 9), 25, 45 - (k % 5)] as const;
      const hit = landAt(plan, toward(from, [x, 0, z]))!;
      const { spot, y } = hit;
      // Sur le sol, ou contre un flanc : au plus à sa hauteur
      expect(y).toBeLessThanOrEqual(relief.heightAt(spot.x, spot.z) + 1e-3);
      const [low] = relief.range(
        ...([spot.x - 0.02, spot.z - 0.02] as const),
        ...([spot.x + 0.02, spot.z + 0.02] as const),
      );
      expect(y).toBeGreaterThanOrEqual(low - 0.05);
    }
  });

  it("s'arrête à la surface de l'eau, et reprend le bassin", () => {
    const plan = map({ pools: [{ x: 10, z: 8, w: 8, d: 8, deep: true }] });
    const { y, pick } = landAt(plan, toward([14, 20, 40], [14, -0.05, 12]))!;
    expect(y).toBeCloseTo(-0.05);
    expect(pick).toEqual({ kind: "pool", at: 0 });
  });

  it("reprend la dernière chose posée là", () => {
    const plan = map({
      mounds: [
        mound,
        { ...mound, high: 1 },
        { x: 14, z: 8, w: 2, d: 2, high: 0 },
      ],
      ramps: [{ x: 6, z: 10, w: 4, d: 3, to: "e" }],
      pools: [{ x: 11, z: 9, w: 2, d: 2 }],
      fences: [{ x: 11, z: 14, along: "x", long: 6 }],
    });
    const pick = (x: number, z: number) => landAt(plan, down(x, z))!.pick;
    expect(pick(17, 9)).toEqual({ kind: "mound", at: 1 });
    expect(pick(7, 11)).toEqual({ kind: "ramp", at: 0 });
    expect(pick(12, 10)).toEqual({ kind: "pool", at: 0 });
    expect(pick(13, 14.2)).toEqual({ kind: "fence", at: 0 });
    // (du sol remis à plat ne se reprend pas)
    expect(pick(15, 9)).toBeNull();
    expect(pick(30, 20)).toBeNull();
  });

  it("touche une clôture vue de côté", () => {
    const plan = map({ fences: [{ x: 11, z: 14, along: "x", long: 6 }] });
    const ray = toward([14, 8, 30], [14, 0.7, 14]);
    expect(landAt(plan, ray)!.pick).toEqual({ kind: "fence", at: 0 });
    const beside = toward([22, 8, 30], [22, 0.7, 14]);
    expect(landAt(plan, beside)!.pick).toBeNull();
  });
});
