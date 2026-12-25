import type { Blueprint, Hall, Place, Thing } from "./blueprint";
import { Floor, fill } from "./auto";
import { conflictOf } from "./conflicts";
import { HOUSES, housed } from "./house-list";
import { addHouse, moveHouse, settleHouse } from "./houses";
import { Lattice } from "./lattice";
import { LOTS, settleLot } from "./lots";
import { magnet } from "./magnet";
import { packed } from "./mask";
import { MODULES } from "./modules";
import { addPoint } from "./points";
import { readBlueprint } from "./read";
import { reliefOf } from "./relief";
import { type Settling, liftOf, settleThing } from "./settle-thing";
import { lift, place } from "./stamp";
import { placed } from "./thing-box";
import { objectOf } from "./objects";
import { addThing, moveThing, thingAt } from "./things";
import { resize } from "./tune";

/** Un plateau de 3,8 m au nord, un de 3 m et une fosse au sud, une rampe entre eux */
const top = { x: 4, z: 3, w: 34, d: 20, high: 3.8 } as const;
const low = { x: 4, z: 30, w: 12, d: 12, high: 3 } as const;
const pit = { x: 24, z: 30, w: 12, d: 12, high: -3 } as const;
const ramp = { x: 16, z: 32, w: 6, d: 4, to: "w" } as const;
const plan = (more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "Vallon", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 60, d: 50 },
  ...{ mounds: [top, low, pit], ramps: [ramp] },
  ...more,
});
const free: Settling = { magnet: true, turn: null, lift: 0 };
const put = (
  map: Blueprint,
  piece: string,
  at: Place,
  more: Partial<Settling> = {},
) =>
  settleThing(
    new Lattice(map),
    piece,
    { ...at, level: at.level ?? 0 },
    { ...free, ...more },
  );
const reread = (map: Blueprint) =>
  readBlueprint(JSON.parse(JSON.stringify(map)));
/** Le sol sous cet objet, d'un bout à l'autre */
const under = (map: Blueprint, thing: Thing) => {
  const [x0, , z0, x1, , z1] = placed(objectOf(thing.piece)!.box, thing);
  return reliefOf(map).range(x0 + 0.01, z0 + 0.01, x1 - 0.01, z1 - 0.01);
};

const lake = { x: 44, z: 30, w: 8, d: 8, deep: true } as const;

describe("un objet sur le relief", () => {
  it("prend la hauteur du sol : plateau, fosse, et premier étage", () => {
    const { thing, refused } = put(plan(), "tonneau", { x: 8, z: 36 });
    expect([thing.y, thing.level, refused]).toEqual([3, undefined, null]);
    const deep = put(plan(), "tonneau", { x: 30, z: 36 });
    expect([deep.thing.y, deep.refused]).toEqual([-3, null]);
    // (vu du rez-de-chaussée, un plateau d'un étage est du sol au premier)
    for (const level of [0, 1]) {
      const high = put(plan(), "tonneau", { x: 20, z: 12, level });
      expect([high.thing.level, high.thing.y ?? 0]).toEqual([1, 0]);
      expect(high.refused).toBeNull();
    }
  });

  it("s'enfonce un peu dans une pente, sans jamais flotter", () => {
    const { thing, refused } = put(plan(), "tonneau", { x: 19, z: 34 });
    expect(refused).toBeNull();
    const [floor, high] = under(plan(), thing);
    expect(thing.y).toBeCloseTo(floor, 2);
    expect(thing.y).toBeLessThan(high);
  });

  it("refuse une pente trop raide pour lui, et le fond d'un bassin", () => {
    const pools = [lake];
    const wet = plan({ pools });
    expect(put(wet, "tonneau", { x: 48, z: 34 }).refused).toBe("outside");
    expect(put(wet, "bougie", { x: 48, z: 34 }).refused).toBe("outside");
    // (dans une eau basse, on le pose au fond)
    const shallow = plan({ pools: [{ x: 44, z: 30, w: 8, d: 8 }] });
    const wade = put(shallow, "tonneau", { x: 48, z: 34 });
    expect([wade.refused, wade.thing.y]).toEqual([null, -0.35]);
    const soft = packed(
      Uint8Array.from({ length: 3000 }, (_, k) =>
        k % 60 > 36 && k % 60 < 39 && k > 600 && k < 1200 ? 1 : 0,
      ),
    );
    const steep = plan({ soft });
    expect(reliefOf(steep).steep(37, 12)).toBe(true);
    expect(put(steep, "tonneau", { x: 37.5, z: 12.5 }).refused).toBe("uneven");
    // Un long meuble s'y enfoncerait
    expect(put(plan(), "comptoir", { x: 19, z: 34 }).refused).toBe("uneven");
  });

  it("au bord d'une falaise, se range d'un côté ou de l'autre", () => {
    const map = plan();
    for (const x of [15.7, 15.9, 16.2, 16.4]) {
      const { thing, refused } = put(map, "tonneau", { x, z: 40.5 });
      expect(refused).toBeNull();
      const [floor, high] = under(map, thing);
      expect(high - floor).toBeLessThan(1e-6);
      expect(thing.y ?? 0).toBe(floor);
    }
    // Sans l'aimant, il reste où il est, et on dit pourquoi
    const still = put(map, "tonneau", { x: 16, z: 40.5 }, { magnet: false });
    expect(still.refused).toBe("uneven");
    // Le bord d'un plateau d'un étage aussi
    const edge = put(map, "tonneau", { x: 38, z: 12 });
    expect(edge.refused).toBeNull();
  });

  it("se pose sur un meuble, qui est lui-même sur un plateau ou au fond", () => {
    for (const x of [8, 30]) {
      const table = put(plan(), "table-jeu", { x, z: 36 }).thing;
      const map = plan({ things: [table] });
      const { thing, snap } = put(map, "bougie", { x, z: 36 });
      expect(snap).toBe("top");
      expect(thing.y! - table.y!).toBeGreaterThan(0.5);
      const both = addThing(map, thing).plan;
      const ray = {
        from: [x, thing.y! + 9, 36.001],
        way: [0, -1, 0],
      } as const;
      expect(thingAt(both, ray, 0)).toBe(1);
      expect(reread(both)).toEqual(both);
    }
  });

  it("retrouve de combien on l'avait monté, même en pente", () => {
    const { thing } = put(plan(), "tonneau", { x: 19, z: 34 }, { lift: 0.5 });
    expect(liftOf(new Lattice(plan()), thing)).toBeCloseTo(0.5, 2);
  });

  it("tombe sur le sol qui est là quand on change le meuble dessous", () => {
    const table = put(plan(), "table-jeu", { x: 8, z: 36 }).thing;
    const map = plan({ things: [table] });
    const { thing } = put(map, "bougie", { x: 8, z: 36 });
    const both = addThing(map, thing).plan;
    const next = moveThing(both, 0, { ...table, piece: "cactus" });
    expect(next.things![1]!.y).toBeCloseTo(3, 1);
  });

  it("vient par lots entiers, à plat seulement", () => {
    const lot = LOTS.find(({ things }) => things.length > 2)!;
    const settle = (x: number, z: number) =>
      settleLot(new Lattice(plan()), lot, { x, z, level: 0 }, 0);
    const flat = settle(50, 12);
    const high = settle(10, 38);
    expect([flat.refused, high.refused]).toEqual([null, null]);
    expect(high.things.map(({ y = 0 }) => y)).toEqual(
      flat.things.map(({ y = 0 }) => expect.closeTo(y + 3, 3)),
    );
    expect(settle(20, 12).things.every(({ level }) => level === 1)).toBe(true);
    expect(
      settleLot(new Lattice(plan()), lot, { x: 19, z: 34, level: 0 }, 0)
        .refused,
    ).not.toBeNull();
  });
});

describe("un bâtiment sur le relief", () => {
  const TALL = HOUSES.find(({ levels }) => levels === 2)!.id;
  const settle = (map: Blueprint, x: number, z: number, level = 0) =>
    settleHouse(new Lattice(map), TALL, { x, z, level }, 0);

  it("se pose sur un plateau d'un étage, avec ses meubles, et se relit", () => {
    for (const level of [0, 1]) {
      const { house, refused } = settle(plan(), 20, 12, level);
      expect(refused).toBeNull();
      expect(house.level).toBe(1);
      const map = addHouse(plan(), house);
      expect(conflictOf(map)).toBeNull();
      expect(map.things!.length).toBe(housed(house).things.length);
      expect(map.things!.every((one) => (one.level ?? 0) >= 1)).toBe(true);
      expect(reread(map)).toEqual(map);
      // On y entre, et on monte à son étage
      const floor = new Floor({
        ...map,
        ramps: [{ x: 38, z: 8, w: 8, d: 4, to: "w" }],
      });
      for (const up of [1, 2]) {
        const inside = floor.spots.filter(
          (spot) => spot.hall < -1 && spot.level === up,
        );
        expect(inside.length).toBeGreaterThan(20);
        expect(inside.some((spot) => floor.sound(spot))).toBe(true);
      }
    }
  });

  it("n'y monte pas ailleurs, et dit quand le sol n'est pas plat", () => {
    expect(settle(plan(), 50, 12)).toMatchObject({ refused: null });
    expect(settle(plan(), 50, 12).house.level).toBeUndefined();
    expect(settle(plan(), 50, 12, 1).refused).toBe("ground");
    expect(settle(plan(), 10, 36).refused).toBe("uneven");
    expect(settle(plan(), 38, 12).refused).toBe("uneven");
    expect(settle(plan({ mounds: [] }), 20, 12, 1).refused).toBe("ground");
  });

  it("descend du plateau avec tout ce qu'il contient", () => {
    const { house } = settle(plan(), 20, 12);
    const map = addHouse(plan(), house);
    const down = settleHouse(
      ...([new Lattice(map), TALL, { x: 50, z: 12, level: 0 }, 0, 0] as const),
    );
    expect(down.refused).toBeNull();
    const next = moveHouse(map, 0, down.house);
    expect(next.mounds).toBe(map.mounds);
    const base = Math.min(...next.things!.map(({ level = 0 }) => level));
    expect(base).toBe(0);
    expect(reread(next)).toEqual(next);
  });
});

describe("une salle sur le relief", () => {
  const held = (id: string) => MODULES.find((one) => one.id === id)!.stamp;
  const drop = (map: Blueprint, id: string, x: number, z: number, level = 0) =>
    magnet(new Lattice(map), held(id), { x, z, level });

  it("se pose au premier sur un plateau d'un étage, meublée", () => {
    const { at, outcome } = drop(plan(), "hall", 14, 6);
    expect(at.level).toBe(1);
    const { plan: map } = outcome as { plan: Blueprint };
    expect(map.halls.map(({ level }) => level)).toEqual([1, 1, 2]);
    expect(map.flights![0]!.level).toBe(1);
    expect(map.mounds).toEqual(plan().mounds);
    expect(reread(map)).toEqual(map);
  });

  it("refuse une pente ou une autre hauteur, et se décale si elle peut", () => {
    expect(drop(plan(), "petite", 8, 34).outcome).toEqual({
      refused: "uneven",
    });
    expect(place(plan(), held("petite"), { x: 8, z: 34, level: 0 })).toEqual({
      refused: "uneven",
    });
    // (à cheval d'une case sur le bord : elle recule)
    const { at, outcome } = drop(plan(), "petite", 37, 10);
    expect("plan" in outcome).toBe(true);
    expect([at.x, at.level]).toEqual([38, 0]);
  });

  it("garde ses fondations loin d'une fosse, et sa cave au plein", () => {
    const near = place(plan(), held("petite"), { x: 36, z: 34, level: 0 });
    expect(near).toEqual({ refused: "uneven" });
    const cellar = { x: 26, z: 32, w: 6, d: 6, level: -1, dress: "cellar" };
    const dug = { w: 6, d: 6, halls: [{ ...cellar, x: 0, z: 0, level: 0 }] };
    expect(
      place(plan(), { ...dug, spawns: [], arms: [] } as never, {
        x: 26,
        z: 32,
        level: -1,
      }),
    ).toEqual({ refused: "uneven" });
  });

  it("ne s'agrandit pas dans un plateau", () => {
    const hall: Hall = { x: 41, z: 8, w: 6, d: 6, dress: "saloon" };
    const map = plan({ halls: [hall] });
    expect("plan" in resize(map, 0, "w", 3)).toBe(true);
    expect(resize(map, 0, "w", 5)).toEqual({ refused: "uneven" });
    expect("plan" in resize(map, 0, "e", 4)).toBe(true);
  });

  it("ne perd rien du terrain quand on la déplace", () => {
    const land = plan({
      paint: packed(new Uint8Array(3000).fill(2)),
      grass: packed(new Uint8Array(3000).fill(1)),
      soft: packed(
        Uint8Array.from({ length: 3000 }, (_, k) => (k % 60 === 16 ? 1 : 0)),
      ),
      pools: [{ x: 44, z: 40, w: 6, d: 6 }],
      fences: [{ x: 40, z: 25, along: "x", long: 8 }],
    });
    const { outcome } = drop(land, "petite", 48, 10);
    const { plan: map } = outcome as { plan: Blueprint };
    const { stamp, rest } = lift(map, { kind: "hall", at: 0 });
    const next = place(rest, stamp, { x: 12, z: 8, level: 1 }) as {
      plan: Blueprint;
    };
    for (const part of [
      ...(["mounds", "ramps", "soft"] as const),
      ...(["pools", "paint", "grass", "fences"] as const),
    ]) {
      expect(next.plan[part]).toEqual(land[part]);
    }
    expect(next.plan.halls[0]!.level).toBe(1);
  });
});

describe("les points de jeu sur le relief", () => {
  const add = (map: Blueprint, x: number, z: number, level = 0) =>
    addPoint(map, new Lattice(map), { kind: "spawn" }, { x, z, level });

  it("se posent sur le sol qui est là, jamais au fond de l'eau", () => {
    const on = (x: number, z: number) =>
      (add(plan(), x, z) as { plan: Blueprint }).plan.spawns[0];
    expect(on(8, 36)).toEqual({ x: 8, z: 36 });
    expect(on(30, 36)).toEqual({ x: 30, z: 36 });
    expect(on(20, 12)).toEqual({ x: 20, z: 12, level: 1 });
    const pools = [lake];
    expect(add(plan({ pools }), 48, 34)).toEqual({ refused: "outside" });
  });

  it("se placent seuls là où l'on va et d'où l'on revient", () => {
    const pools = [lake];
    const map = plan({ pools });
    const lattice = new Lattice(map);
    const { relief } = lattice;
    const next = fill(new Floor(map), [
      ...(["spawns", "arms", "kits", "areas", "bases"] as const),
    ]);
    const all = [
      ...[...next.spawns, ...next.arms, ...next.kits!],
      ...[...next.areas!, ...next.bases!],
    ];
    expect(all.length).toBeGreaterThan(18);
    for (const { x, z, level = 0 } of all) {
      const [i, j] = [Math.floor(x), Math.floor(z)];
      expect(relief.hostile(i, j)).toBe(false);
      // (le grand plateau et la fosse n'ont pas d'accès)
      expect(level).toBe(0);
      expect(relief.heightAt(x, z)).toBeGreaterThanOrEqual(0);
    }
    // Le petit a une rampe
    const floor = new Floor(map);
    expect(floor.sound(floor.at({ x: 8.25, z: 36.25 })!)).toBe(true);
    expect(floor.at({ x: 20.25, z: 12.25, level: 1 })).toBeUndefined();
  });

  it("une zone ne compte pas le sol en contrebas", () => {
    const peak = { x: 28, z: 20, w: 3, d: 3, high: 3 } as const;
    const up = { x: 31, z: 20, w: 6, d: 3, to: "w" } as const;
    const map = plan({ mounds: [peak], ramps: [up] });
    const floor = new Floor(map);
    const open = (x: number, z: number) => floor.openness(floor.at({ x, z })!);
    expect(open(29.25, 21.25)).toBeLessThan(0.6);
    expect(open(45.25, 21.25)).toBe(1);
  });
});
