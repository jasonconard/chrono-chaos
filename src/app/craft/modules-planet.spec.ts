import type { Block } from "../sim/room";
import { fillPoints } from "./auto";
import type { Blueprint } from "./blueprint";
import { buildRoom } from "./build-room";
import { inspect } from "./check";
import { DRESSES } from "./dresses";
import { Lattice } from "./lattice";
import { hangs } from "./lots";
import { MODULES } from "./modules";
import { objectOf } from "./objects";
import { blockedBy } from "./obstacles";
import { SHAPES } from "./shapes";
import { hasSign } from "./sheets";
import { place } from "./stamp";
import { ridersOf } from "./things";

const BARE: Blueprint = {
  ...{ version: 1, name: "essai", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 48, d: 48 },
};
const planet = MODULES.filter(({ id }) => id.startsWith("planet/"));
const short = (id: string) => id.slice("planet/".length);
const moduleOf = (id: string) =>
  planet.find((one) => one.id === `planet/${id}`)!;
/** Cette salle, posée au milieu d'un terrain nu, ou d'une carte */
function put(id: string, x = 10, z = 10, plan = BARE): Blueprint {
  const { stamp, sunk } = moduleOf(id);
  const outcome = place(plan, stamp, { x, z, level: sunk ? -1 : 0 });
  if ("refused" in outcome) {
    throw new Error(`${id} : ${outcome.refused}`);
  }
  return outcome.plan;
}
const over = (a: Block, b: Block) =>
  [0, 1, 2].every(
    (k) => a.min[k]! < b.max[k]! - 1e-6 && b.min[k]! < a.max[k]! - 1e-6,
  );

describe("les salles de la Planète K", () => {
  it("sont quinze, dans l'ordre de la bande", () => {
    expect(planet.map(({ id }) => short(id))).toEqual([
      ...["petite", "grande", "couloir", "angle", "escalier"],
      ...["bunker", "tourelle", "quartiers", "vaisseau", "couveuse"],
      ...["cour", "tranchee", "cratere", "cave", "grotte"],
    ]);
    expect(planet.filter(({ sunk }) => sunk).map(({ id }) => id)).toEqual([
      ...["planet/cave", "planet/grotte"],
    ]);
  });

  it("ont un nom court et des enseignes qui existent", () => {
    for (const { name, stamp } of planet) {
      expect(name.length, name).toBeLessThanOrEqual(12);
      expect(stamp.signs?.filter(({ image }) => !hasSign(image)) ?? []).toEqual(
        [],
      );
    }
  });

  for (const { id, stamp } of planet.filter((one) => one.stamp.halls.length)) {
    it(`${short(id)} : ses meubles ne se touchent pas, et ce qui pend a son mur`, () => {
      const plan = put(short(id));
      const lattice = new Lattice(plan);
      const { things = [] } = plan;
      expect(things).toHaveLength(stamp.things!.length);
      things.forEach((thing, k) => {
        const name = `${thing.piece} ${thing.x - 10} ${thing.z - 10}`;
        const { hold } = objectOf(thing.piece)!;
        expect(hold !== "wall" || hangs(lattice, thing), name).toBe(true);
        if (SHAPES[thing.piece]) {
          const under = things.findIndex((_, i) =>
            ridersOf(plan, i).includes(k),
          );
          const mine = new Set([k, under, ...ridersOf(plan, k)]);
          expect(blockedBy(lattice, thing, mine), name).toBeNull();
        }
      });
    });

    it(`${short(id)} : on y entre à pied, on en ressort, et rien ne bloque`, () => {
      const { plan, lonely } = fillPoints(put(short(id)));
      expect(lonely).toEqual([]);
      const kinds = inspect(plan).faults.map(({ kind }) => kind);
      const bad = ["broken", "blocked", "idle", "pit", "lost", "cramped"];
      expect(kinds.filter((kind) => bad.includes(kind))).toEqual([]);
    });

    it(`${short(id)} : chaque salle fermée a sa lampe`, () => {
      const lit = (stamp.things ?? []).filter(({ piece }) =>
        /lampe-|projecteur|cristaux/.test(piece),
      );
      for (const { x, z, w, d, level = 0, tall = 1, dress } of stamp.halls) {
        if (DRESSES[dress]!.outside) {
          continue;
        }
        const mine = lit.filter((one) => {
          const at = (one.level ?? 0) + Math.floor((one.y ?? 0) / 3.8);
          const here = one.x > x && one.x < x + w && one.z > z && one.z < z + d;
          return here && at >= level && at < level + tall;
        });
        expect(mine.length, `${dress} ${x} ${z}`).toBeGreaterThan(0);
      }
    });
  }

  it("le bunker a sa chicane et deux meurtrières au sud", () => {
    const plan = put("bunker");
    const lattice = new Lattice(plan);
    const south = Array.from(
      { length: 8 },
      (_, k) => lattice.edge(0, "x", 10 + k, 19).kind,
    );
    expect(south.filter((kind) => kind === "window")).toHaveLength(4);
    // (de la porte, on ne voit pas la salle : il faut tourner)
    const [hall, chicane] = plan.halls;
    expect(chicane!.x).toBe(hall!.x + hall!.w);
    const inner = Array.from(
      { length: chicane!.d },
      (_, k) => lattice.edge(0, "z", chicane!.x, chicane!.z + k).kind,
    );
    expect(inner.slice(0, 2)).toEqual(["arch", "arch"]);
    expect(new Set(inner.slice(2))).toEqual(new Set(["wall"]));
  });

  it("la tourelle regarde le nord par-dessus ses sacs ; il n'y en a qu'une par carte", () => {
    const plan = put("tourelle");
    expect(plan.gadgets!.map(({ kind, to }) => [kind, to])).toEqual([
      ["turret", "n"],
    ]);
    expect(new Lattice(plan).edge(0, "x", 14, 10).kind).toBe("parapet");
    const two = put("tourelle", 30, 10, plan);
    expect(two.halls).toHaveLength(2 * plan.halls.length);
    expect(two.gadgets).toHaveLength(1);
  });

  it("le vaisseau fait quatorze mètres, un trou dans le flanc", () => {
    const plan = put("vaisseau");
    expect(moduleOf("vaisseau").stamp.w).toBe(14);
    const lattice = new Lattice(plan);
    const flank = Array.from(
      { length: 9 },
      (_, k) => lattice.edge(0, "x", 10 + k, 18).kind,
    );
    expect(flank.filter((kind) => kind === "none")).toHaveLength(3);
    expect(plan.halls.map(({ dress }) => dress)).toEqual([
      "planet/hull",
      "planet/bridge",
    ]);
  });

  it("la couveuse tourne autour de son réacteur", () => {
    const { things = [], w, d } = moduleOf("couveuse").stamp;
    const heart = things.find(({ piece }) => piece === "planet/reacteur")!;
    expect(Math.hypot(heart.x - w / 2, heart.z - d / 2)).toBeLessThan(0.5);
    const count = (piece: string) =>
      things.filter((one) => one.piece === `planet/${piece}`).length;
    expect(count("cocon")).toBeGreaterThanOrEqual(4);
    expect(count("oeuf")).toBeGreaterThanOrEqual(5);
  });

  it("on entre dans la grotte par deux escaliers, et elle luit", () => {
    const { flights, things = [] } = moduleOf("grotte").stamp;
    expect(flights).toHaveLength(2);
    const glow = things.filter(({ piece }) => piece === "planet/cristaux");
    expect(glow.length).toBeGreaterThanOrEqual(5);
  });

  it("la tranchée est ouverte sur le ciel, bordée de sacs, et passe sous un abri", () => {
    const plan = put("tranchee");
    const open = plan.halls.filter(({ dress }) => DRESSES[dress]!.outside);
    expect(open).toHaveLength(2);
    const lattice = new Lattice(plan);
    for (const { x, z, w, d } of open) {
      for (let k = 0; k < w; k++) {
        expect(lattice.edge(0, "x", x + k, z).kind).toBe("parapet");
        expect(lattice.edge(0, "x", x + k, z + d).kind).toBe("parapet");
      }
    }
  });

  it("aucun bloc n'en traverse un autre, meubles compris", () => {
    for (const { id } of planet.filter(({ stamp }) => stamp.halls.length)) {
      const solid = buildRoom(put(short(id))).blocks.filter(
        ({ open, hidden }) => !open && !hidden,
      );
      const bad = solid.flatMap((a, i) =>
        solid.slice(i + 1).filter((b) => over(a, b)),
      );
      expect([id, bad]).toEqual([id, []]);
    }
  });
});
