import type { Block } from "../sim/room";
import { fillPoints } from "./auto";
import { type Blueprint, STOREY } from "./blueprint";
import { buildRoom } from "./build-room";
import { inspect } from "./check";
import { lampsOf } from "./lamps";
import { DRESSES } from "./dresses";
import { Lattice } from "./lattice";
import { hangs } from "./lots";
import { MODULES, passagesOf } from "./modules";
import { objectOf } from "./objects";
import { blockedBy } from "./obstacles";
import { GUSTAVE } from "./sample-small";
import { SHAPES } from "./shapes";
import { eraIn } from "./sheets";
import { type Outcome, place, turned } from "./stamp";
import { ridersOf } from "./things";
import { resize } from "./tune";

const BARE: Blueprint = {
  ...{ version: 1, name: "essai", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 40, d: 40 },
};
const done = (outcome: Outcome): Blueprint => {
  if ("refused" in outcome) {
    throw new Error(outcome.refused);
  }
  return outcome.plan;
};
const moduleOf = (id: string) => MODULES.find((one) => one.id === id)!;
const over = (a: Block, b: Block) =>
  [0, 1, 2].every(
    (k) => a.min[k]! < b.max[k]! - 1e-6 && b.min[k]! < a.max[k]! - 1e-6,
  );
const clashes = (plan: Blueprint) => {
  const solid = buildRoom(plan).blocks.filter(({ open }) => !open);
  return solid.flatMap((a, i) => solid.slice(i + 1).filter((b) => over(a, b)));
};

describe("les modules", () => {
  it("sont huit, dans l'ordre de la bande", () => {
    const town = MODULES.filter(({ id }) => eraIn(id) === "town");
    expect(town.map(({ id }) => id)).toEqual([
      ...["petite", "grande", "couloir", "angle"],
      ...["escalier", "hall", "cour", "cave"],
    ]);
    expect(town.map(({ stamp: { w, d } }) => [w, d])).toEqual([
      [4, 4],
      [10, 8],
      [6, 2],
      [5, 5],
      [2, 6],
      [8, 10],
      [7, 6],
      [8, 4],
    ]);
  });

  it("ont un nom qui tient sur une ligne de sa vignette", () => {
    const long = MODULES.filter(({ name }) => name.length > 12);
    expect(long.map(({ name }) => name)).toEqual([]);
  });

  it("un univers a les siens, habillés à sa façon", () => {
    for (const { id, name, stamp } of MODULES) {
      const eras = stamp.halls.map(({ dress }) => DRESSES[dress]!.era);
      const own = eraIn(id) === "town" ? undefined : eraIn(id);
      expect(eras.filter((one) => one !== own)).toEqual([]);
      expect(name.length, name).toBeLessThanOrEqual(14);
    }
  });

  for (const { id, stamp, sunk } of MODULES) {
    it(`${id} : se pose sur un terrain nu, dans les quatre sens`, () => {
      // (un escalier monte du dehors sur le toit d'une grande salle)
      const climbs = id.endsWith("escalier");
      const grande = moduleOf("grande").stamp;
      const base = climbs
        ? done(place(BARE, grande, { x: 10, z: 2, level: 0 }))
        : BARE;
      let one = stamp;
      for (let quarter = 0; quarter < (climbs ? 1 : 4); quarter++) {
        const at = { x: 10, z: 10, level: sunk ? -1 : 0 };
        const plan = done(place(base, one, at));
        expect(clashes(plan)).toEqual([]);
        // (aucun mécanisme cassé, et des boutons qu'on atteint)
        const kinds = inspect(plan).faults.map(({ kind }) => kind);
        for (const bad of ["broken", "blocked", "idle", "pit"] as const) {
          expect(kinds).not.toContain(bad);
        }
        if (!climbs && !sunk) {
          expect(passagesOf(plan, 0).length).toBeGreaterThan(0);
        }
        one = turned(one);
      }
    });
  }

  it("un escalier tient aussi dans une salle assez longue", () => {
    const large = done(
      place(BARE, moduleOf("grande").stamp, { x: 10, z: 4, level: 0 }),
    );
    const { stamp } = moduleOf("escalier");
    const at = { x: 12, z: 6, level: 0 };
    // Il lui faut dix cases : deux au pied, six de marches, deux en haut
    expect(place(large, stamp, at)).toEqual({ refused: "stairs" });
    const plan = done(place(large, turned(stamp), at));
    expect(plan.halls[0]!.top).toBe("terrace");
    expect(clashes(plan)).toEqual([]);
    const longer = done(resize(large, 0, "s", 2));
    expect(clashes(done(place(longer, stamp, at)))).toEqual([]);
  });

  it("chaque salle fermée a sa lampe, et rien ne la gêne", () => {
    for (const { stamp, sunk } of MODULES.filter(
      ({ id }) => !id.endsWith("cour") && id !== "tower/toit",
    )) {
      const at = { x: 10, z: 10, level: sunk ? -1 : 0 };
      const plan = stamp.halls.length ? done(place(BARE, stamp, at)) : BARE;
      const lattice = new Lattice(plan);
      const lit = lampsOf(plan, [0, 0]).map(
        ({ x, y, z }) =>
          lattice.cell(Math.floor(y / STOREY), Math.floor(x), Math.floor(z))
            ?.hall,
      );
      expect(new Set(lit)).toEqual(new Set(plan.halls.map((_, k) => k)));
    }
  });

  it("on entre à pied dans la cave et sur la mezzanine, et on en ressort", () => {
    const at = { x: 10, z: 10, level: 0 };
    for (const [id, level] of [
      ["cave", -1],
      ["hall", 0],
      ["tower/hall", 0],
      ["tower/facade", 0],
      ["tower/parking", -1],
      // (par la cabine, qu'un robot sait appeler)
      ["tower/ascenseur", 0],
      ["castle/guet", 0],
      ["castle/porche", 0],
      ["castle/trone", 0],
      ["castle/bibliotheque", 0],
      ["castle/rempart", 0],
      ["castle/cachots", -1],
      ["castle/cave", -1],
    ] as const) {
      const plan = done(place(BARE, moduleOf(id).stamp, { ...at, level }));
      expect(fillPoints(plan).lonely).toEqual([]);
    }
  });

  it("l'ascenseur a sa cabine et quatre boutons, la façade sa nacelle", () => {
    const at = { x: 10, z: 10, level: 0 };
    const lift = buildRoom(
      done(place(BARE, moduleOf("tower/ascenseur").stamp, at)),
    ).works!;
    expect(lift.switches).toHaveLength(4);
    expect(lift.movers).toHaveLength(1);
    expect(lift.movers[0]!).toMatchObject({
      ...{ kind: "platform", style: "tower", by: [0, 1, 2, 3] },
    });
    const front = buildRoom(
      done(place(BARE, moduleOf("tower/facade").stamp, at)),
    );
    expect(front.works!.movers[0]!.hung).toBeGreaterThan(3);
    expect(front.panes!.filter(({ firm }) => firm)).toHaveLength(9);
  });

  it("le château a les siennes, et leurs meubles ne se touchent pas", () => {
    const own = MODULES.filter(({ id }) => eraIn(id) === "castle");
    expect(own.map(({ id }) => id.slice("castle/".length))).toEqual([
      ...["petite", "grande", "couloir", "angle", "escalier"],
      ...["guet", "porche", "rempart", "cour", "trone", "chapelle"],
      ...["bibliotheque", "cachots", "cave"],
    ]);
    for (const { id, stamp, sunk } of own) {
      if (stamp.halls.length === 0) {
        continue;
      }
      const at = { x: 10, z: 10, level: sunk ? -1 : 0 };
      const plan = done(place(BARE, stamp, at));
      const lattice = new Lattice(plan);
      const { things = [] } = plan;
      things.forEach((thing, k) => {
        const name = `${id} ${thing.piece} ${thing.x - 10} ${thing.z - 10}`;
        // (ce qui est au mur a bien un mur derrière lui)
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
    }
  });

  it("la tour de guet a sa terrasse, et une porte vers le rempart d'à côté", () => {
    const at = { x: 10, z: 10, level: 0 };
    const tower = done(place(BARE, moduleOf("castle/guet").stamp, at));
    // (sans voisin, sa porte de l'étage est murée)
    expect(new Lattice(tower).edge(1, "z", 16, 18).kind).toBe("wall");
    const { stamp } = moduleOf("castle/rempart");
    const both = done(place(tower, stamp, { x: 16, z: 17, level: 0 }));
    const lattice = new Lattice(both);
    expect(lattice.edge(1, "z", 16, 18).kind).toBe("door");
    const roofs = lattice.halls.filter(({ roof }) => roof);
    expect(roofs.map(({ level }) => level).sort()).toEqual([1, 1, 2]);
    expect(lattice.edge(2, "x", 12, 10).kind).toBe("battlement");
    expect(clashes(both)).toEqual([]);
    expect(fillPoints(both).lonely).toEqual([]);
  });

  it("la salle du trône a sa tribune et deux escaliers, la chapelle ses vitraux", () => {
    const at = { x: 10, z: 10, level: 0 };
    const throne = moduleOf("castle/trone").stamp;
    expect(throne.flights).toHaveLength(2);
    const hall = new Lattice(done(place(BARE, throne, at)));
    expect(hall.edge(1, "x", 17, 13).kind).toBe("rail");
    // (on arrive en haut de l'escalier)
    expect(hall.edge(1, "x", 10, 13).kind).toBe("none");
    const chapel = buildRoom(
      done(place(BARE, moduleOf("castle/chapelle").stamp, at)),
    );
    expect(chapel.panes!.length).toBeGreaterThan(5);
  });

  it("le porche a sa herse et trois boutons, la bibliothèque son passage secret", () => {
    const at = { x: 10, z: 10, level: 0 };
    const works = (id: string) =>
      buildRoom(done(place(BARE, moduleOf(id).stamp, at))).works!;
    const gate = works("castle/porche");
    expect(gate.switches).toHaveLength(3);
    expect(gate.movers).toHaveLength(1);
    expect(gate.movers[0]!).toMatchObject({
      ...{ kind: "gate", style: "castle", by: [0, 1, 2] },
    });
    const secret = works("castle/bibliotheque");
    expect(secret.movers.map(({ kind }) => kind)).toEqual(["secret"]);
  });

  it("l'angle est ouvert entre ses deux bras, et le hall sur sa mezzanine", () => {
    const at = { x: 10, z: 10, level: 0 };
    const angle = new Lattice(done(place(BARE, moduleOf("angle").stamp, at)));
    expect(angle.edge(0, "x", 10, 12).kind).toBe("none");
    const hall = new Lattice(done(place(BARE, moduleOf("hall").stamp, at)));
    expect(hall.edge(0, "x", 14, 12).kind).toBe("none");
    expect(hall.edge(1, "x", 14, 12).kind).toBe("rail");
    // (on arrive en haut de l'escalier)
    expect(hall.edge(1, "x", 10, 12).kind).toBe("none");
    expect(hall.cell(1, 14, 14)?.floor).toBe(false);
    expect(hall.cell(1, 14, 11)?.floor).toBe(true);
  });
});

describe("les passages d'une salle", () => {
  it("sont ses portes et ses arches, une fois chacune", () => {
    // La porte de service de la cuisine, et l'arche du bar
    expect(passagesOf(GUSTAVE, 1)).toEqual([
      { level: 0, axis: "z", i: 14, j: 5 },
      { level: 0, axis: "z", i: 20, j: 5 },
    ]);
    // (la cuisine, la porte de côté, et celle du porche)
    expect(passagesOf(GUSTAVE, 0)).toHaveLength(3);
  });

  it("s'ouvrent sur tous les étages d'un grand hall", () => {
    const tall: Blueprint = {
      ...BARE,
      halls: [
        { x: 4, z: 4, w: 6, d: 6, tall: 2, dress: "saloon" },
        {
          ...{ x: 10, z: 4, w: 4, d: 6, level: 1, dress: "saloon" },
          walls: { w: "arch" },
        },
      ],
    };
    // (l'arche donne sur le vide du hall : elle est murée)
    expect(passagesOf(tall, 0)).toEqual([]);
    const flat = {
      ...tall,
      halls: [
        { ...tall.halls[0]!, level: 1, tall: 1 as const },
        tall.halls[1]!,
      ],
    };
    expect(passagesOf(flat, 0)).toEqual([{ level: 1, axis: "z", i: 10, j: 6 }]);
  });
});
