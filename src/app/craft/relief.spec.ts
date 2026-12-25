import { type Body, moveBody, surfaceAt } from "../sim/collide";
import { Nav } from "../sim/nav";
import type { Block } from "../sim/room";
import type { Blueprint } from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { GROUND, Lattice } from "./lattice";
import { packed } from "./mask";
import { readBlueprint } from "./read";
import { reliefOf } from "./relief";
import { reshape } from "./reshape";
import { SAMPLES } from "./samples";
import { settleThing } from "./settle-thing";
import { thingAt, topAt } from "./things";

const bare: Blueprint = {
  ...{ version: 1, name: "Vallon", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 30, d: 24 },
};
const map = (more: Partial<Blueprint>): Blueprint => ({ ...bare, ...more });
/** Le pinceau, passé sur ces cases */
const soft = (test: (i: number, j: number) => boolean, w = 30, d = 24) =>
  packed(
    Uint8Array.from({ length: w * d }, (_, k) =>
      test((k % w) + 0.5, Math.floor(k / w) + 0.5) ? 1 : 0,
    ),
  );
const mound = { x: 10, z: 8, w: 8, d: 8, high: 2 } as const;
/** À moins de 3 m du tour du plateau, comme le pinceau passé sur son bord */
const slopes = soft((x, z) => {
  const [a, b] = [Math.max(10 - x, x - 18), Math.max(8 - z, z - 16)];
  const out = Math.hypot(Math.max(a, 0), Math.max(b, 0)) || Math.max(a, b);
  return Math.abs(out) < 3;
});
/** Marche tout droit dans la carte, et rend la hauteur où l'on arrive */
function walk(plan: Blueprint, from: [number, number], to: [number, number]) {
  const { blocks } = buildRoom(plan);
  const [dx, dz] = shiftOf(new Lattice(plan));
  const [x, z] = [from[0] + dx, from[1] + dz];
  const y = reliefOf(plan).heightAt(...from);
  const body: Body = { x, y, z, vx: 0, vy: 0, vz: 0, grounded: true };
  const far = Math.hypot(to[0] - from[0], to[1] - from[1]);
  for (let i = 0; i < (far / 5) * 60; i++) {
    body.vx = ((to[0] - from[0]) / far) * 5;
    body.vz = ((to[1] - from[1]) / far) * 5;
    body.vy -= 20 / 60;
    moveBody(body, blocks, 1 / 60);
  }
  return body.y;
}

describe("le relief d'une carte", () => {
  it("n'existe pas sans plateau, fosse, rampe ni bassin", () => {
    expect(reliefOf(bare).flat).toBe(true);
    expect(reliefOf(map({ mounds: [], soft: slopes })).flat).toBe(true);
    expect(reliefOf(SAMPLES.moyenne).flat).toBe(true);
    expect(reliefOf(map({ mounds: [mound] })).flat).toBe(false);
  });

  it("donne le dernier posé, et rien sur le mètre du bord", () => {
    const relief = reliefOf(
      map({
        mounds: [
          { x: 0, z: 0, w: 12, d: 12, high: 3 },
          { ...mound, high: -2 },
          { x: 12, z: 10, w: 2, d: 2, high: 0 },
        ],
      }),
    );
    expect(relief.heightAt(5, 5)).toBe(3);
    expect(relief.heightAt(11, 9)).toBe(-2);
    expect(relief.heightAt(13, 11)).toBe(0);
    expect([relief.heightAt(0.5, 5), relief.heightAt(5, 0.5)]).toEqual([0, 0]);
    expect(relief.heightAt(-3, 50)).toBe(0);
  });

  it("monte à pied par ses pentes douces, même dans l'angle", () => {
    const plan = map({ mounds: [mound], soft: slopes });
    expect(walk(plan, [14, 3], [14, 12])).toBeCloseTo(2, 2);
    expect(walk(plan, [5, 3], [14, 12])).toBeCloseTo(2, 2);
    // Sans pinceau, c'est une falaise
    expect(walk(map({ mounds: [mound] }), [14, 3], [14, 12])).toBe(0);
  });

  it("relie par une rampe le sol de son pied à celui de son bout", () => {
    const ramp = { x: 6, z: 10, w: 4, d: 3, to: "e" } as const;
    const plan = map({ mounds: [mound], ramps: [ramp] });
    const relief = reliefOf(plan);
    expect(relief.heightAt(6, 11)).toBeCloseTo(0);
    expect(relief.heightAt(8, 11)).toBeCloseTo(1);
    expect(walk(plan, [3, 11.5], [14, 11.5])).toBeCloseTo(2, 2);
    // Le plateau change, la rampe suit
    const taller = map({ mounds: [{ ...mound, high: 3 }], ramps: [ramp] });
    expect(reliefOf(taller).heightAt(8, 11)).toBeCloseTo(1.5);
    // Une seule pente plane : un seul bloc
    const sloped = relief.blocks(-4).filter(({ corners }) => corners);
    expect(sloped).toHaveLength(1);
  });

  it("garde le sommet d'un plateau et le fond d'une fosse adoucis en entier", () => {
    const everywhere = soft(() => true);
    const hill = reliefOf(map({ mounds: [mound], soft: everywhere }));
    expect(hill.heightAt(14, 12)).toBe(2);
    expect(hill.heightAt(10, 12)).toBeGreaterThan(0.2);
    expect(hill.heightAt(10, 12)).toBeLessThan(1.8);
    const hole = map({ mounds: [{ ...mound, high: -2 }], soft: everywhere });
    expect(reliefOf(hole).heightAt(14, 12)).toBe(-2);
    // Un plateau sur un autre : chacun garde son cœur, et l'on y monte
    const steps = map({
      mounds: [
        { x: 4, z: 4, w: 16, d: 16, high: 1 },
        { x: 9, z: 9, w: 6, d: 6, high: 2 },
      ],
      soft: everywhere,
    });
    expect(reliefOf(steps).heightAt(12, 12)).toBe(2);
    expect(walk(steps, [2, 12], [12, 12])).toBeCloseTo(2, 1);
    // Une bosse trop étroite ne fond pas non plus
    const wall = map({ mounds: [{ ...mound, w: 2 }], soft: everywhere });
    expect(reliefOf(wall).heightAt(11, 12)).toBe(2);
  });

  it("dit où c'est trop raide", () => {
    const tall = map({
      mounds: [{ ...mound, high: 3.8 }],
      soft: soft((x, z) => x > 8 && x < 10 && z > 10 && z < 14),
    });
    expect(reliefOf(tall).steep(9, 12)).toBe(true);
    const gentle = map({ mounds: [mound], soft: slopes });
    expect(reliefOf(gentle).steep(8, 12)).toBe(false);
  });

  it("donne aux blocs la hauteur du sol partout, sans trou", () => {
    const plan = map({
      mounds: [mound, { x: 20, z: 4, w: 6, d: 6, high: -2 }],
      soft: slopes,
      pools: [{ x: 3, z: 16, w: 4, d: 4 }],
    });
    const relief = reliefOf(plan);
    const blocks = relief.blocks(-4);
    const over = (x: number, z: number) =>
      blocks.filter(
        ({ min, max }) => x > min[0] && x < max[0] && z > min[2] && z < max[2],
      );
    for (let z = 0.31; z < 24; z += 0.7) {
      for (let x = 0.31; x < 30; x += 0.7) {
        const [one, ...more] = over(x, z);
        expect(more).toHaveLength(0);
        expect(surfaceAt(one!, x, z)).toBeCloseTo(relief.heightAt(x, z), 2);
      }
    }
  });

  it("laisse les bots monter, et ressortir d'une fosse adoucie", () => {
    const plan = map({
      mounds: [mound, { x: 20, z: 4, w: 7, d: 7, high: -2 }],
      soft: soft(
        (x, z) => (x > 6 && x < 10) || (x > 19 && x < 25 && z > 2 && z < 12),
      ),
    });
    const { blocks, home } = buildRoom(plan);
    const nav = new Nav(blocks, undefined, home);
    const [dx, dz] = shiftOf(new Lattice(plan));
    const to = (x: number, y: number, z: number) =>
      nav.path({ x: 3 + dx, y: 0, z: 3 + dz }, { x: x + dx, y, z: z + dz }, []);
    expect(to(14, 2, 12)).toBe(true);
    expect(to(26, -2, 8)).toBe(true);
    expect(nav.walkable(14 + dx, 12 + dz, 2)).toBe(true);
  });
});

describe("l'eau d'un bassin", () => {
  const pool = { x: 4, z: 4, w: 8, d: 6 } as const;

  it("est 5 cm sous le sol, et son fond 30 cm ou 2,5 m plus bas", () => {
    const shallow = reliefOf(map({ pools: [pool] }));
    expect(shallow.heightAt(8, 7)).toBeCloseTo(-0.35);
    expect(shallow.waters).toEqual([
      { x0: 4, z0: 4, x1: 12, z1: 10, y: -0.05 },
    ]);
    const deep = reliefOf(map({ pools: [{ ...pool, deep: true }] }));
    expect(deep.heightAt(8, 7)).toBeCloseTo(-2.55);
  });

  it("suit une berge adoucie, sans sortir de son creux", () => {
    const relief = reliefOf(
      map({
        pools: [{ ...pool, deep: true }],
        soft: soft((x, z) => x > 9 && x < 16 && z > 4 && z < 10),
      }),
    );
    const wet = (x: number, z: number) =>
      relief.waters.some(
        ({ x0, z0, x1, z1 }) => x > x0 && x < x1 && z > z0 && z < z1,
      );
    expect(wet(8, 7)).toBe(true);
    // (la berge plonge sous l'eau jusqu'au-delà du bord du bassin)
    expect(wet(13, 7)).toBe(true);
    expect(wet(20, 7)).toBe(false);
    for (const { x0, z0, y } of relief.waters) {
      expect(relief.heightAt(x0 + 0.5, z0 + 0.5)).toBeLessThan(y + 0.6);
    }
  });

  it("se creuse aussi sur un plateau", () => {
    const top = { x: 12, z: 10, w: 4, d: 4 };
    const relief = reliefOf(map({ mounds: [mound], pools: [top] }));
    expect(relief.heightAt(14, 12)).toBeCloseTo(1.65);
    expect(relief.waters[0]!.y).toBeCloseTo(1.95);
  });

  it("reste là quand on l'adoucit en entier", () => {
    const pools = [{ x: 8, z: 8, w: 8, d: 6, deep: true as const }];
    const relief = reliefOf(map({ pools, soft: soft(() => true) }));
    expect(relief.waters.length).toBeGreaterThan(0);
    expect(relief.depth(12, 11)).toBeCloseTo(2.5);
  });

  it("est évitée par les bots quand elle est profonde", () => {
    const plan = map({ pools: [{ ...pool, deep: true }] });
    const { blocks, home, waters } = buildRoom(plan);
    const nav = new Nav(blocks, undefined, home);
    const [dx, dz] = shiftOf(new Lattice(plan));
    expect(nav.walkable(8 + dx, 7 + dz, -2.55)).toBe(false);
    expect(nav.walkable(2 + dx, 7 + dz, 0)).toBe(true);
    expect(waters).toEqual([
      { x0: 4 + dx, z0: 4 + dz, x1: 12 + dx, z1: 10 + dz, y: -0.05 },
    ]);
  });
});

describe("la grille d'une carte en relief", () => {
  const plateau = { x: 10, z: 8, w: 10, d: 8, high: 3.8 } as const;

  it("fait d'un plateau d'un étage du sol au premier", () => {
    const lattice = new Lattice(map({ mounds: [plateau] }));
    expect(lattice.cell(1, 12, 10)).toEqual({ hall: GROUND, floor: true });
    expect(lattice.cell(0, 12, 10)).toBeNull();
    expect(lattice.cell(0, 5, 5)).toEqual({ hall: GROUND, floor: true });
    expect(lattice.stepAt(1, 12.5, 10.5)).toBe(0);
    expect(lattice.high).toBe(1);
  });

  it("rend la hauteur du sol sous un point", () => {
    const lattice = new Lattice(map({ mounds: [mound] }));
    expect(lattice.stepAt(0, 14, 12)).toBe(2);
    expect(lattice.stepAt(0, 3, 3)).toBe(0);
  });

  it("ouvre une salle du premier sur le plateau contre elle", () => {
    const hall = { x: 4, z: 8, w: 6, d: 6, dress: "saloon" } as const;
    const plan = map({
      mounds: [plateau],
      halls: [
        hall,
        { ...hall, level: 1, walls: { e: [{ at: 2, kind: "door" }] } },
      ],
    });
    const lattice = new Lattice(plan);
    expect(lattice.edge(1, "z", 10, 10).kind).toBe("door");
    expect(lattice.edge(0, "z", 10, 10).kind).toBe("wall");
    // On y entre à pied, et on reste à l'étage
    expect(walk(plan, [16, 11], [6, 11])).toBeCloseTo(3.8);
  });

  it("garde une cave pleine de terre, sauf sous une fosse", () => {
    const cellar = { x: 2, z: 2, w: 6, d: 6, level: -1, dress: "saloon" };
    const pit = { x: 16, z: 10, w: 6, d: 6, high: -3 } as const;
    const plan = map({ halls: [cellar], mounds: [pit] });
    const { blocks } = buildRoom(plan);
    const [dx, dz] = shiftOf(new Lattice(plan));
    const top = (x: number, z: number) =>
      Math.max(
        ...blocks
          .filter(
            ({ min, max, edge }: Block) =>
              !edge &&
              x + dx > min[0] &&
              x + dx < max[0] &&
              z + dz > min[2] &&
              z + dz < max[2],
          )
          .map((one) => surfaceAt(one, x + dx, z + dz)),
      );
    expect(top(16.1, 13)).toBeCloseTo(-3);
    expect(top(19, 13)).toBeCloseTo(-3);
    expect(top(5, 5)).toBeCloseTo(0);
    expect(top(12, 13)).toBeCloseTo(0);
  });
});

describe("changer le relief", () => {
  const crate = { piece: "tonneau", x: 14, z: 12 };
  const plan = map({
    mounds: [{ ...mound, high: 1 }],
    things: [
      { ...crate, y: 1 },
      { piece: "bouteille", x: 14, z: 12, y: 2.05 },
      { piece: "tonneau", x: 3, z: 3 },
    ],
    spawns: [
      { x: 12, z: 10 },
      { x: 4, z: 4 },
    ],
  });

  it("emporte les objets, et ce qui est posé dessus", () => {
    const next = reshape(plan, { mounds: [{ ...mound, high: 3 }] });
    expect(next.things!.map(({ y = 0 }) => y)).toEqual([3, 4.05, 0]);
    expect(next.things!.map(({ level = 0 }) => level)).toEqual([0, 0, 0]);
    expect(next.spawns).toEqual(plan.spawns);
  });

  it("change d'étage ce qui se retrouve sur un plateau d'un étage", () => {
    const next = reshape(plan, { mounds: [{ ...mound, high: 3.8 }] });
    expect(next.things![0]).toMatchObject({ level: 1, y: 0 });
    expect(next.things![1]).toMatchObject({ level: 1, y: 1.05 });
    expect(next.spawns).toEqual([
      { x: 12, z: 10, level: 1 },
      { x: 4, z: 4 },
    ]);
    const back = reshape(next, { mounds: plan.mounds! });
    expect(back.things![0]).toMatchObject({ y: 1 });
    expect(back.things![0]!.level).toBeUndefined();
    expect(back.spawns).toEqual(plan.spawns);
  });
});

describe("un objet au fond d'une fosse", () => {
  const plan = map({
    mounds: [{ ...mound, high: -2 }],
    things: [{ piece: "tonneau", x: 14, z: 12, y: -2 }],
  });
  const down = { from: [14, 9, 12], way: [0, -1, 0] } as const;

  it("se touche et porte au rez-de-chaussée, pas à la cave", () => {
    expect(thingAt(plan, down, 0)).toBe(0);
    expect(thingAt(plan, down, -1)).toBeNull();
    expect(topAt(plan, down, 0)).toMatchObject({ x: 14, z: 12 });
  });

  it("reçoit une bouteille sur lui", () => {
    const at = { x: 14, z: 12, level: 0 };
    const free = { magnet: true, turn: null, lift: 0 };
    const { thing, refused } = settleThing(
      new Lattice(plan),
      "bouteille",
      at,
      free,
    );
    expect(refused).toBeNull();
    expect(thing.y).toBeCloseTo(-1.04, 1);
  });
});

describe("lire une carte en relief", () => {
  const full = map({
    mounds: [mound],
    ramps: [{ x: 6, z: 10, w: 4, d: 3, to: "e" }],
    soft: slopes,
    pools: [{ x: 3, z: 16, w: 4, d: 4, deep: true }],
    paint: packed(new Uint8Array(720).fill(3, 0, 90)),
    grass: packed(new Uint8Array(720).fill(1, 90, 100)),
    fences: [{ x: 20, z: 5, along: "x", long: 6 }],
  });

  it("rend tout à l'identique", () => {
    expect(readBlueprint(JSON.parse(JSON.stringify(full)))).toEqual(full);
  });

  it("lit à plat un masque abîmé, et refuse une hauteur inconnue", () => {
    const cut = { ...full, soft: slopes.slice(0, 9) };
    expect(readBlueprint(cut)!.soft).toBeUndefined();
    const odd = { ...full, mounds: [{ ...mound, high: 7 }] };
    expect(readBlueprint(odd)).toBeNull();
  });

  it("oublie un relief qui passerait dans une salle", () => {
    const hall = { x: 9, z: 9, w: 6, d: 6, dress: "saloon" };
    const read = readBlueprint({ ...full, halls: [hall] })!;
    expect(read.halls).toHaveLength(1);
    expect(reliefOf(read).flat).toBe(true);
  });

  it("garde l'étal d'une carte d'avant, sous son nouveau nom", () => {
    const old = { ...bare, things: [{ piece: "pasteques", x: 5, z: 5 }] };
    expect(readBlueprint(old)!.things![0]!.piece).toBe("etal-primeurs");
  });
});
