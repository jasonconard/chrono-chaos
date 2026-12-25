import type { Blueprint, Mound } from "./blueprint";
import { brushed, flattened } from "./brush";
import { conflictOf } from "./conflicts";
import { packed, unpacked } from "./mask";
import { readBlueprint } from "./read";
import { reliefOf } from "./relief";

const bare: Blueprint = {
  ...{ version: 1, name: "Vallon", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 40, d: 30 },
};
const map = (more: Partial<Blueprint>): Blueprint => ({ ...bare, ...more });
const mound = { x: 10, z: 8, w: 8, d: 8, high: 2 } as const;
const hall = { x: 20, z: 8, w: 6, d: 6, dress: "saloon" } as const;
const cells = (plan: Blueprint, what: "soft" | "paint" | "grass") =>
  unpacked(plan[what], 1200, 6);
const at = (x: number, z: number) => ({ x, z });
/** Le sol, tous les demi-mètres, sauf où `skip` le dit */
const floors = (
  plan: Blueprint,
  skip: (x: number, z: number) => boolean = () => false,
) => {
  const relief = reliefOf(plan);
  return Array.from({ length: 80 * 60 }, (_, k) => {
    const [x, z] = [(k % 80) / 2 + 0.25, Math.floor(k / 80) / 2 + 0.25];
    return skip(x, z) ? null : relief.heightAt(x, z);
  });
};
/** Sous un pinceau passé tout droit d'ouest en est, à `more` près */
const under =
  (x0: number, x1: number, line: number, radius: number) =>
  (x: number, z: number) => {
    const [i, j] = [Math.floor(x) + 0.5, Math.floor(z) + 0.5];
    const run = Math.max(x0 - i, 0, i - x1);
    return Math.hypot(run, j - line) <= radius + 1e-6;
  };

describe("passer le pinceau", () => {
  it("peint les cases sous le doigt, d'un point à l'autre", () => {
    const one = brushed(bare, "paint", at(10.5, 10.5), at(10.5, 10.5), 1, 3);
    expect([...cells(one, "paint")].filter((v) => v === 3)).toHaveLength(5);
    const line = brushed(bare, "paint", at(5.5, 5.5), at(15.5, 5.5), 2, 4);
    const all = cells(line, "paint");
    const paints = under(5.5, 15.5, 5.5, 2);
    all.forEach((v, k) =>
      expect(v).toBe(paints((k % 40) + 0.5, Math.floor(k / 40) + 0.5) ? 4 : 0),
    );
  });

  it("repeint, efface, et n'écrit plus rien quand tout est effacé", () => {
    const [a, b] = [at(8, 8), at(20, 8)];
    const red = brushed(bare, "paint", a, b, 2, 2);
    const mixed = brushed(red, "paint", at(14, 8), at(14, 8), 1, 5);
    expect(new Set(cells(mixed, "paint"))).toEqual(new Set([0, 2, 5]));
    const none = brushed(mixed, "paint", a, b, 3, 0);
    expect(none.paint).toBeUndefined();
    const grass = brushed(bare, "grass", a, b, 1, 1);
    expect(brushed(grass, "grass", a, b, 1, 0).grass).toBeUndefined();
  });

  it("rend la même carte quand rien ne change, et dix fois comme une", () => {
    const plan = map({ mounds: [mound] });
    const [a, b] = [at(9, 9), at(11, 15)];
    const once = brushed(plan, "soft", a, b, 2, 1);
    let ten = once;
    for (let k = 0; k < 9; k++) {
      ten = brushed(ten, "soft", a, b, 2, 1);
    }
    expect(ten).toBe(once);
    expect(floors(once)).not.toEqual(floors(plan));
    expect(brushed(bare, "soft", at(90, 90), at(95, 90), 3, 1)).toBe(bare);
  });

  it("adoucit un bord : on y monte, et ce qui est dessus suit", () => {
    const plan = map({
      mounds: [mound],
      things: [{ piece: "tonneau", x: 9, z: 12 }],
    });
    const next = brushed(plan, "soft", at(10, 6), at(10, 18), 3, 1);
    const relief = reliefOf(next);
    expect(relief.steep(9, 12)).toBe(false);
    expect(relief.heightAt(10, 12)).toBeGreaterThan(0.6);
    const { y = 0 } = next.things![0]!;
    expect(y).toBeGreaterThan(0.2);
    expect(y).toBeLessThan(relief.heightAt(9, 12));
  });

  it("laisse son mètre au bord du terrain", () => {
    const plan = map({ mounds: [{ x: 1, z: 1, w: 8, d: 8, high: 2 }] });
    const next = brushed(plan, "soft", at(0, 0), at(0, 10), 2, 1);
    expect(cells(next, "soft")[5 * 40]).toBe(0);
    expect(cells(next, "soft")[5 * 40 + 1]).toBe(1);
  });

  it("contourne salles, bâtiments et escaliers, sans s'arrêter pour autant", () => {
    const plan = map({
      mounds: [{ ...mound, w: 10 }],
      halls: [hall],
      houses: [{ id: "bank", x: 10, z: 17 }],
      flights: [{ x: 28, z: 4, to: "s" }],
    });
    expect(conflictOf(plan)).toBeNull();
    let next = plan;
    for (const z of [9, 13, 16, 18]) {
      const from = z > 15 ? 5 : 17;
      next = brushed(next, "soft", at(from, z), at(35, z), 3, 1);
      expect(conflictOf(next)).toBeNull();
    }
    const soft = cells(next, "soft");
    expect(soft[10 * 40 + 22]).toBe(0);
    expect(soft[10 * 40 + 19]).toBe(1);
    expect(soft[19 * 40 + 12]).toBe(0);
    const y = reliefOf(next).heightAt(18, 11);
    expect(y).toBeGreaterThan(0.3);
    expect(y).toBeLessThan(1.8);
  });

  it("ne creuse pas au pied d'une salle, même par petites touches", () => {
    const pit = { x: 10, z: 8, w: 9, d: 8, high: -3 } as const;
    let next = map({ mounds: [pit], halls: [hall] });
    expect(conflictOf(next)).toBeNull();
    for (let x = 24; x > 12; x -= 0.5) {
      next = brushed(next, "soft", at(x, 12), at(x - 0.5, 12), 3, 1);
      expect(conflictOf(next)).toBeNull();
    }
    expect(reliefOf(next).steep(17, 10)).toBeDefined();
    expect(cells(next, "soft")[12 * 40 + 15]).toBe(1);
  });
});

describe("aplanir", () => {
  const [a, b] = [at(8, 12), at(20, 12)];
  const inside = under(8, 20, 12, 2);

  it("remet le sol à zéro sous le doigt, et ne change rien ailleurs", () => {
    const plan = map({
      mounds: [mound, { x: 16, z: 4, w: 8, d: 6, high: -2 }],
    });
    const next = flattened(plan, a, b, 2);
    const now = floors(next);
    floors(plan).forEach((y, k) => {
      const [x, z] = [(k % 80) / 2 + 0.25, Math.floor(k / 80) / 2 + 0.25];
      expect(now[k]).toBe(inside(x, z) ? 0 : y);
    });
    // Un second passage ne change plus rien
    expect(flattened(next, a, b, 2)).toBe(next);
    // Le plateau reste d'un seul tenant : on peut le reprendre
    expect(next.mounds!.filter(({ high }) => high === 2)).toEqual([mound]);
  });

  it("laisse une carte propre après dix plateaux empilés", () => {
    const mounds = Array.from({ length: 10 }, (_, k): Mound => ({
      ...{ x: 10 + (k % 3), z: 8 + (k % 2), w: 8, d: 8 },
      high: ([1, 2, 3, -2] as const)[k % 4]!,
    }));
    let next = map({ mounds });
    for (let z = 7; z < 19; z += 1.5) {
      next = flattened(next, at(6, z), at(24, z), 2);
    }
    expect(next).toEqual(bare);
    expect(JSON.stringify(next)).toBe(JSON.stringify(bare));
  });

  it("oublie ceux qui étaient dessous, et rogne celui qui reste", () => {
    const plan = map({ mounds: [mound, mound, { ...mound, high: 1 }] });
    const next = flattened(plan, at(8, 14), at(20, 14), 2);
    expect(next.mounds).toEqual([{ ...mound, d: 4, high: 1 }]);
    // Un plateau loin du doigt reste tel quel, même caché
    const far = { x: 30, z: 20, w: 4, d: 4, high: 1 } as const;
    const kept = flattened(map({ mounds: [far, far, mound] }), a, b, 2);
    expect(kept.mounds!.slice(0, 2)).toEqual([far, far]);
  });

  it("ne multiplie pas les morceaux, passage après passage", () => {
    let next = map({ mounds: [{ x: 4, z: 4, w: 30, d: 20, high: 3 }] });
    const counts: number[] = [];
    for (let turn = 0; turn < 6; turn++) {
      for (let k = 0; k < 40; k++) {
        const angle = (k / 40) * 2 * Math.PI + turn * 0.01;
        const spot = (more: number) =>
          at(19 + 8 * Math.cos(angle + more), 14 + 6 * Math.sin(angle + more));
        next = flattened(next, spot(0), spot(0.16), 2);
      }
      counts.push(next.mounds!.length);
    }
    expect(Math.max(...counts)).toBeLessThan(60);
    expect(counts.at(-1)!).toBeLessThanOrEqual(counts[0]! + 4);
    expect(readBlueprint(JSON.parse(JSON.stringify(next)))).toEqual(next);
  });

  it("efface les pentes, et ce qui était dessus redescend", () => {
    const soft = packed(
      new Uint8Array(1200).fill(1, 12 * 40 + 8, 12 * 40 + 12),
    );
    const plan = map({
      ...{ mounds: [mound], soft },
      things: [{ piece: "tonneau", x: 14, z: 12, y: 2 }],
    });
    const next = flattened(plan, a, b, 2);
    expect(next.soft).toBeUndefined();
    expect(next.things![0]!.y).toBe(0);
  });

  it("ôte la rampe qu'il touche, et celle qui ne mène plus nulle part", () => {
    const ramp = { x: 6, z: 11, w: 4, d: 3, to: "e" } as const;
    const plan = map({ mounds: [mound], ramps: [ramp] });
    const cut = flattened(plan, at(7, 12), at(7, 12), 1);
    expect(cut.ramps).toBeUndefined();
    expect(cut.mounds).toEqual([mound]);
    let next = plan;
    for (let z = 9; z < 17; z += 2) {
      next = flattened(next, at(13, z), at(19, z), 2);
    }
    for (let z = 9; z < 17; z += 2) {
      next = flattened(next, at(12, z), at(12, z), 1);
    }
    expect(flattened(next, at(11, 8), at(11, 16), 1)).toEqual(bare);
  });

  it("coupe un bassin, sans changer le niveau de ce qui reste", () => {
    const pool = { x: 6, z: 6, w: 20, d: 12, deep: true } as const;
    const plan = map({ pools: [pool] });
    let next = plan;
    for (let k = 0; k < 5; k++) {
      next = flattened(next, at(4, 12 + k / 5), at(28, 12 + k / 5), 2);
    }
    const cut = (x: number, z: number) =>
      under(4, 28, 12, 3)(x, z) || under(4, 28, 13, 3)(x, z);
    expect(floors(next, cut)).toEqual(floors(plan, cut));
    expect(reliefOf(next).depth(15, 12)).toBe(0);
    expect(reliefOf(next).depth(15, 7)).toBeGreaterThan(2);
    expect(next.pools!.length).toBeLessThanOrEqual(4);
    expect(next.pools!.every(({ deep }) => deep)).toBe(true);
  });

  it("n'enlève pas le plateau sous un bâtiment, mais aplanit autour", () => {
    const top = { x: 6, z: 4, w: 20, d: 20, high: 3.8 } as const;
    const plan = map({
      mounds: [top],
      houses: [{ id: "bank", x: 10, z: 8, level: 1 }],
    });
    const next = flattened(plan, at(4, 12), at(30, 12), 3);
    expect(conflictOf(next)).toBeNull();
    const relief = reliefOf(next);
    expect(relief.heightAt(12.5, 12.5)).toBe(3.8);
    expect(relief.heightAt(24.5, 12.5)).toBe(0);
  });

  it("garde la peinture et les herbes", () => {
    const [paint, grass] = [2, 1].map((v) =>
      packed(new Uint8Array(1200).fill(v)),
    );
    const next = flattened(map({ mounds: [mound], paint, grass }), a, b, 2);
    expect([next.paint, next.grass]).toEqual([paint, grass]);
  });
});
