import { Nav } from "./nav";
import { Block, ROOM } from "./room";
import { NO_WAYS } from "./ways";

const nav = new Nav(ROOM.blocks);
const path = (from: [number, number], to: [number, number]) => {
  const out: number[] = [];
  const found = nav.path(
    { x: from[0], y: 0, z: from[1] },
    { x: to[0], y: nav.heightAt(to[0], to[1]), z: to[1] },
    out,
  );
  return { found, out };
};

describe("Nav", () => {
  it("trouve le sol, les caisses et les plateformes", () => {
    expect(nav.heightAt(0, 0)).toBeCloseTo(0);
    expect(nav.heightAt(9.5, -6.5)).toBeCloseTo(1.8);
    expect(nav.heightAt(-10, -7)).toBeCloseTo(1.2);
  });

  it("refuse l'intérieur d'un pilier", () => {
    expect(nav.walkable(-4.5, -1.5)).toBe(false);
  });

  it("passe la porte pour sortir du départ", () => {
    const { found, out } = path([0, 7.5], [0, 0]);
    expect(found).toBe(true);
    expect(out.length).toBeLessThan(24);
  });

  it("monte sur la plateforme par la rampe, sans mur à franchir", () => {
    const { found, out } = path([10, 3], [8, -8]);
    expect(found).toBe(true);
    for (let i = 1; i < out.length; i++) {
      const rise = nav.height(out[i]!) - nav.height(out[i - 1]!);
      expect(rise).toBeLessThan(0.56);
    }
    expect(out.some((cell) => nav.z(cell) > -2 && nav.x(cell) > 9)).toBe(true);
  });

  it("relie tous les points de départ entre eux", () => {
    const [first, ...others] = ROOM.spawns;
    for (const { x, z } of others) {
      expect(path([first!.x, first!.z], [x, z]).found).toBe(true);
      expect(path([x, z], [first!.x, first!.z]).found).toBe(true);
    }
  });

  it("voit une ligne droite libre, et le mur qui la coupe", () => {
    expect(nav.straight(-2, 0, 0, 2, 0)).toBe(true);
    expect(nav.straight(-2, 0, 2, -2, 7)).toBe(false);
  });
});

describe("Nav, au pied d'un talisman", () => {
  /** Une caisse trop haute à enjamber, un talisman dessus */
  const floor: Block = { look: "crate", min: [-5, -1, -5], max: [5, 0, 5] };
  const crate: Block = { look: "crate", min: [-1, 0, -1], max: [1, 1.6, 1] };
  const [ground, top] = [
    { x: -4, y: 0, z: 0 },
    { x: 0, y: 1.6, z: 0 },
  ];
  let lit = true;
  const ward = { min: [-1, 1.6, -1], max: [1, 4, 1], shut: () => lit } as const;
  const guarded = new Nav([floor, crate], undefined, undefined, NO_WAYS, [
    ward,
  ]);

  it("un yōkai ne s'y hisse pas tant qu'il brûle, et y monte une fois éteint", () => {
    guarded.spirit = true;
    expect(guarded.path(ground, top, [])).toBe(false);
    lit = false;
    expect(guarded.path(ground, top, [])).toBe(true);
    lit = true;
  });

  it("un joueur et un bot ordinaire s'en moquent", () => {
    guarded.spirit = false;
    expect(guarded.path(ground, top, [])).toBe(true);
  });
});

describe("Nav, devant un obstacle bas", () => {
  const across = (high: number) => {
    const low = new Nav([
      { look: "floor", min: [-8, -0.5, -8], max: [8, 0, 8] },
      { look: "wall", min: [-0.75, 0, -8], max: [0.75, high, 8] },
    ]);
    const out: number[] = [];
    return (
      low.straight(-3, 0, 0, 3, 0) &&
      low.path({ x: -3, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }, out)
    );
  };

  it("passe par-dessus jusqu'à 55 cm, comme un joueur", () => {
    expect(across(0.5)).toBe(true);
    expect(across(0.7)).toBe(false);
  });
});

describe("Nav, dans une maison à étage", () => {
  const box = (
    min: Block["min"],
    max: Block["max"],
    rise?: Block["rise"],
  ): Block => ({ look: "plank", min, max, ...(rise ? { rise } : {}) });
  const house = new Nav([
    box([-8, -0.5, -8], [8, 0, 8]),
    // L'étage, troué au-dessus de l'escalier
    box([-4, 3, -4], [4, 3.4, 2]),
    box([-6, 0, 2], [0, 3.4, 4], "x+"),
    box([0, 3, 2], [4, 3.4, 4]),
  ]);
  const below = { x: -2, y: 0, z: -2 };
  const above = { x: -2, y: 3.4, z: -2 };

  it("connaît les deux sols d'un même endroit", () => {
    expect(house.heightAt(-2, -2, 0)).toBeCloseTo(0);
    expect(house.heightAt(-2, -2, 3.4)).toBeCloseTo(3.4);
    expect(house.heightAt(-2, -2)).toBeCloseTo(0);
  });

  it("monte et redescend par l'escalier, sans traverser le plancher", () => {
    for (const [from, to] of [
      [below, above],
      [above, below],
    ] as const) {
      const out: number[] = [];
      expect(house.path(from, to, out)).toBe(true);
      expect(house.height(out[0]!)).toBeCloseTo(from.y);
      expect(house.height(out.at(-1)!)).toBeCloseTo(to.y);
      expect(out.some((cell) => house.z(cell) > 2)).toBe(true);
      for (let i = 1; i < out.length; i++) {
        const rise = house.height(out[i]!) - house.height(out[i - 1]!);
        expect(rise).toBeLessThan(0.56);
        expect(rise).toBeGreaterThan(-2.21);
      }
    }
  });

  it("marche tout droit à son étage, sans confondre avec l'autre", () => {
    expect(house.straight(-3, 3.4, -3, 3, -3)).toBe(true);
    expect(house.straight(-3, 0, -3, 7, -3)).toBe(true);
    expect(house.straight(-3, 3.4, -3, 7, -3)).toBe(false);
  });

  it("ne croit pas passer à travers le plancher le long d'un mur", () => {
    // (une cloison à l'étage, une hauteur de saut d'un étage entier)
    const floors = [
      box([-8, -0.5, -8], [8, 0, 8]),
      box([-4, 3, -4], [4, 3.4, 2]),
      box([-6, 0, 2], [0, 3.4, 4], "x+"),
      box([0, 3, 2], [4, 3.4, 4]),
      box([1.1, 3.4, -4], [1.45, 6, 1]),
    ];
    const tall = new Nav(floors, 3.7);
    const out: number[] = [];
    const high = { x: 0.2, y: 3.4, z: -2 };
    expect(tall.path(high, { x: 0.2, y: 0, z: -2 }, out)).toBe(true);
    for (let i = 1; i < out.length; i++) {
      const [a, b] = [out[i - 1]!, out[i]!];
      const [x, z] = [tall.x(b), tall.z(b)];
      const through = floors.filter(
        ({ min, max, rise }) =>
          !rise &&
          x > min[0] &&
          x < max[0] &&
          z > min[2] &&
          z < max[2] &&
          max[1] > tall.height(b) + 0.01 &&
          min[1] < tall.height(a) + 1.7,
      );
      expect([x, z, through]).toEqual([x, z, []]);
    }
  });

  it("ne croit pas retomber à la cave en sautant un meuble dont l'arrivée est prise", () => {
    // (un globe, un fauteuil juste derrière, et une cave sous tout le plancher)
    const cellar = new Nav([
      box([-6, -4, -6], [6, -3.8, 6]),
      box([-6, -0.4, -6], [4, 0, 6]),
      box([4, -3.8, -3], [6, 0, 3], "z+"),
      box([-0.4, 0, -0.4], [0.4, 0.9, 0.4]),
      box([-1.2, 0, 0.6], [1.2, 1.6, 1.8]),
    ]);
    const floors = new Set<number>();
    cellar.eachCell((cell) => {
      floors.add(Math.round(cellar.height(cell)));
      cellar.eachCell((next) => {
        if (cellar.leaps(cell, next)) {
          const fall = cellar.height(cell) - cellar.height(next);
          expect(fall, `${cellar.x(cell)}, ${cellar.z(cell)}`).toBeLessThan(2);
        }
      });
    });
    expect(floors).toContain(0);
    expect(floors).toContain(-4);
  });

  it("propose les deux étages au hasard", () => {
    let pick = 0;
    const heights = Array.from({ length: 200 }, () =>
      house.height(house.anywhere(() => (pick = (pick + 0.618) % 1))),
    );
    expect(heights.some((y) => y === 0)).toBe(true);
    expect(heights.some((y) => Math.abs(y - 3.4) < 0.01)).toBe(true);
  });
});
