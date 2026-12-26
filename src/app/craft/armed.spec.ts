import type {
  Blueprint,
  Gadget,
  GadgetKind,
  Hall,
  Where,
  Wire,
} from "./blueprint";
import { ownerOf, doubled } from "./carried";
import { type Fault, inspect } from "./check";
import {
  type Tip,
  addGadget,
  moveGadget,
  troubleOf,
  turnGadget,
} from "./gadgets";
import { Lattice } from "./lattice";
import { readBlueprint } from "./read";
import { repair } from "./repair";
import { lift } from "./stamp";
import { type Target, isLinked, link, swept } from "./wires";
import { DESK } from "./works";

const room = (more: Partial<Hall> = {}): Hall => ({
  ...{ x: 4, z: 4, w: 8, d: 8, dress: "saloon" },
  walls: { s: [{ at: 3, kind: "door" }] },
  ...more,
});
/** Une pièce fermée de 8 × 8 m, une porte au sud, au milieu d'un champ */
const mapOf = (more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "essai", halls: [room()], arms: [] },
  ...{ ground: { x: 0, z: 0, w: 30, d: 30 }, spawns: [{ x: 24, z: 24 }] },
  ...more,
});
const CELL = mapOf();
const at = (x: number, z: number, level = 0): Where => ({ x, z, level });
const add = (from: Blueprint, kind: GadgetKind, spot: Where) =>
  addGadget(from, new Lattice(from), kind, spot);
/** Le même geste, quand il doit réussir : la carte, et la pièce posée */
const added = (from: Blueprint, kind: GadgetKind, spot: Where) => {
  const done = add(from, kind, spot);
  if ("refused" in done) {
    throw new Error(done.refused);
  }
  return { plan: done.plan, one: done.plan.gadgets![done.picked.at]! };
};
const move = (from: Blueprint, rank: number, tip: Tip, spot: Where) =>
  moveGadget(from, new Lattice(from), rank, tip, spot);
const trouble = (from: Blueprint, rank = 0) =>
  troubleOf(from, new Lattice(from), from.gadgets![rank]!);

describe("poser une tourelle", () => {
  it("prend 1,8 m de côté, et tire là où il y a de la place", () => {
    const { one, plan } = added(CELL, "turret", at(5.1, 8));
    expect(one).toMatchObject({ kind: "turret", z: 8, to: "e" });
    // (à 0,9 m du mur au moins)
    expect(one.x).toBeGreaterThanOrEqual(5.1);
    expect(trouble(plan)).toBeNull();
    // Personne d'autre ne se pose dessus, et elle se déplace d'un rien
    expect(add(plan, "plate", at(one.x, 8))).not.toMatchObject({
      plan: { gadgets: [{}, { x: one.x, z: 8 }] },
    });
    expect(move(plan, 0, "start", at(one.x + 0.5, 8))).toMatchObject({
      plan: { gadgets: [{ x: one.x + 0.5, z: 8, to: "e" }] },
    });
    expect(turnGadget(plan, 0, "start").gadgets![0]!.to).toBe("s");
  });

  it("n'est qu'une par carte, comme le lustre et le plafond piégé", () => {
    for (const [kind, spot] of [
      ["turret", at(20, 20)],
      ["lustre", at(8, 8)],
      ["ceiling", at(8, 4.5)],
    ] as const) {
      const { plan } = added(CELL, kind, spot);
      expect(add(plan, kind, spot)).toEqual({ refused: "only" });
      expect(move(plan, 0, "start", spot)).toHaveProperty("plan");
    }
  });
});

describe("accrocher un lustre qui tombe", () => {
  it("va sous un plafond, à un mètre des murs, sans prendre le sol", () => {
    const { one, plan } = added(CELL, "lustre", at(8, 8));
    expect(one).toEqual({ id: 1, kind: "lustre", x: 8, z: 8 });
    expect(trouble(plan)).toBeNull();
    const { one: near } = added(CELL, "lustre", at(4.4, 8));
    expect(near.x).toBe(5.5);
    // Une dalle juste dessous
    expect(added(plan, "plate", at(8, 8)).one).toMatchObject({ x: 8, z: 8 });
    const over = mapOf({ gadgets: [{ id: 3, kind: "plate", x: 8, z: 8 }] });
    expect(added(over, "lustre", at(8, 8)).one).toMatchObject({ x: 8, z: 8 });
  });

  it("refuse le plein air", () => {
    expect(add(CELL, "lustre", at(20, 20))).toEqual({ refused: "hook" });
    const open = mapOf({ halls: [room({ top: "open" })] });
    expect(add(open, "lustre", at(8, 8))).toEqual({ refused: "hook" });
  });
});

describe("un plafond piégé", () => {
  it("accroche sa poulie au mur de la pièce, du côté où elle est fermée", () => {
    const { one, plan } = added(CELL, "ceiling", at(8, 4.6));
    expect(one).toEqual({ id: 1, kind: "ceiling", x: 8, z: 4.175, to: "s" });
    expect(trouble(plan)).toBeNull();
    // (le doigt un peu dehors : la poulie va quand même dedans)
    expect(added(CELL, "ceiling", at(8, 3.9)).one.to).toBe("s");
  });

  it("refuse une pièce ouverte, sans toit, trop haute ou avec un escalier", () => {
    const refused = (hall: Partial<Hall>, more: Partial<Blueprint> = {}) =>
      add(
        mapOf({ halls: [room(hall)], ...more }),
        ...(["ceiling", at(8, 4.6)] as const),
      );
    expect(refused({ walls: { s: "none" } })).toEqual({ refused: "chamber" });
    expect(refused({ top: "open" })).toEqual({ refused: "chamber" });
    expect(refused({ tall: 2 })).toEqual({ refused: "chamber" });
    expect(
      refused({ top: "terrace" }, { flights: [{ x: 5, z: 9, to: "e" }] }),
    ).toEqual({ refused: "chamber" });
    expect(add(CELL, "ceiling", at(20, 20))).toEqual({ refused: "wall" });
  });

  it("se plaint quand sa pièce s'ouvre", () => {
    const { plan } = added(CELL, "ceiling", at(8, 4.6));
    expect(trouble({ ...plan, halls: [room({ walls: { s: "none" } })] })).toBe(
      "chamber",
    );
  });
});

describe("un ordinateur et ses caméras", () => {
  it("met son bureau contre un mur, et garde la place devant", () => {
    const { one, plan } = added(CELL, "computer", at(8, 4.6));
    expect(one).toEqual({ id: 1, kind: "computer", x: 8, z: 4.175, to: "s" });
    expect(trouble(plan)).toBeNull();
    // Dans un angle, le bureau s'écarte de l'autre mur
    const { one: corner } = added(CELL, "computer", at(4.6, 4.4));
    const along = corner.to === "s" ? corner.x : corner.z;
    expect(along).toBeGreaterThanOrEqual(4.175 + DESK.wide / 2);
    // Il se décale sans se gêner lui-même
    expect(move(plan, 0, "start", at(8.5, 4.6))).toMatchObject({
      plan: { gadgets: [{ x: 8.5, to: "s" }] },
    });
  });

  it("refuse sans place devant, ou sur ce qui est déjà au sol", () => {
    const crates = [6, 7, 8, 9, 10].map((x) => ({
      ...{ piece: "comptoir" as const, x, z: 5.4 },
    }));
    const full = mapOf({ things: crates });
    expect(add(full, "computer", at(8, 4.4))).toEqual({ refused: "seat" });
    const { plan } = added(CELL, "computer", at(8, 4.6));
    expect(trouble({ ...plan, things: crates })).toBe("seat");
    expect(add(CELL, "computer", at(20, 20))).toEqual({ refused: "wall" });
    // Un bouton au-dessus du bureau, non ; une caméra, oui
    expect(add(plan, "button", at(8, 4.6))).toEqual({ refused: "taken" });
    expect(added(plan, "camera", at(8, 4.6)).one).toMatchObject({ x: 8 });
    const pad = mapOf({ gadgets: [{ id: 1, kind: "plate", x: 8, z: 5 }] });
    const { one } = added(pad, "computer", at(8, 4.6));
    expect(Math.abs(one.x - 8)).toBeGreaterThan(1);
  });

  it("accroche une caméra haut sur un mur, même au-dessus du vide", () => {
    const { one, plan } = added(CELL, "camera", at(4.5, 8));
    expect(one).toEqual({ id: 1, kind: "camera", x: 4.175, z: 8, to: "e" });
    expect(trouble(plan)).toBeNull();
    expect(add(CELL, "camera", at(20, 20))).toEqual({ refused: "wall" });
  });

  it("n'est relié qu'à des caméras, trois au plus, dans l'ordre", () => {
    const gadget = (id: number, kind: GadgetKind): Gadget => ({
      ...{ id, kind, x: 4 + id, z: 4.175, to: "s" },
    });
    const plan = mapOf({
      gadgets: [
        gadget(1, "computer"),
        ...[2, 3, 4, 5].map((id) => gadget(id, "camera")),
        gadget(6, "button"),
        { id: 7, kind: "turret", x: 20, z: 20, to: "n" },
      ],
    });
    const lattice = new Lattice(plan);
    let now = plan;
    const wire = (from: number, to: Target) => {
      const done = link(now, lattice, from, to);
      if ("plan" in done) {
        now = done.plan;
      }
      return done;
    };
    for (const id of [4, 2, 5]) {
      wire(1, { gadget: id });
    }
    expect(now.wires).toEqual([4, 2, 5].map((to) => ({ from: 1, to })));
    expect(wire(1, { gadget: 3 })).toEqual({ refused: "eyes" });
    wire(1, { gadget: 2 });
    wire(1, { gadget: 3 });
    expect(now.wires).toEqual([4, 5, 3].map((to) => ({ from: 1, to })));
    // Ni un ordinateur vers une tourelle, ni un bouton vers une caméra
    expect(wire(1, { gadget: 7 })).toEqual({ refused: "sort" });
    expect(wire(6, { gadget: 3 })).toEqual({ refused: "sort" });
    expect(wire(6, { gadget: 1 })).toEqual({ refused: "sort" });
    wire(6, { gadget: 7 });
    expect(isLinked(now, lattice, 6, { gadget: 7 })).toBe(true);
    const wrong: Wire[] = [
      ...[2, 3, 4, 5].map((to) => ({ from: 1, to })),
      { from: 6, to: 3 },
      ...[{ from: 1, to: 7 } as const, { from: 6, to: 7 } as const],
    ];
    expect(swept({ ...plan, wires: wrong }).wires).toEqual([
      ...[2, 3, 4].map((to) => ({ from: 1, to })),
      { from: 6, to: 7 },
    ]);
  });
});

describe("contrôler, relire et copier ces cinq-là", () => {
  const faultsOf = (plan: Blueprint) =>
    inspect(plan).faults.filter(({ kind }) =>
      ["broken", "blocked", "idle"].includes(kind),
    );
  const sorts = (plan: Blueprint) =>
    faultsOf(plan).map((one) => [one.kind, "what" in one ? one.what : null]);

  it("dit qu'un plafond sans fil ni arme ne sert à rien", () => {
    const { plan } = added(CELL, "ceiling", at(8, 4.6));
    expect(sorts(plan)).toEqual([["idle", "ceiling"]]);
    const armed = { ...plan, arms: [{ x: 8, z: 8, slot: 2 }] } as Blueprint;
    expect(sorts(armed)).toEqual([]);
    const far = { ...plan, arms: [{ x: 20, z: 8, slot: 2 }] } as Blueprint;
    expect(sorts(far)).toEqual([["idle", "ceiling"]]);
    const { plan: more, one } = added(plan, "plate", at(20, 20));
    expect(sorts({ ...more, wires: [{ from: one.id, to: 1 }] })).toEqual([]);
  });

  it("dit qu'un ordinateur sans caméra, ou l'inverse, ne sert à rien", () => {
    const { plan } = added(CELL, "computer", at(8, 4.6));
    expect(sorts(plan)).toEqual([["idle", "computer"]]);
    const { plan: both } = added(plan, "camera", at(4.5, 8));
    expect(sorts(both)).toEqual([]);
    const { plan: alone } = added(CELL, "camera", at(4.5, 8));
    const [fault] = faultsOf(alone);
    expect(fault).toMatchObject({ kind: "idle", what: "camera" });
    expect(repair(alone, fault as Fault)).toBe(alone);
    // (une quatrième caméra que personne ne montre)
    const { plan: two } = added(both, "camera", at(8, 11.6));
    const wired = { ...two, wires: [{ from: 1, to: 3 }] };
    expect(faultsOf(wired)).toMatchObject([
      { kind: "idle", what: "camera", pick: { at: 1 } },
    ]);
  });

  it("retire ce qui a perdu son plafond ou sa pièce", () => {
    const { plan } = added(CELL, "lustre", at(8, 8));
    const open = { ...plan, halls: [room({ top: "open" })] };
    const [fault] = faultsOf(open);
    expect(fault).toMatchObject({ kind: "broken", why: "hook" });
    expect(repair(open, fault as Fault).gadgets).toEqual([]);
  });

  it("n'en relit qu'un de chaque, et garde les caméras d'un ordinateur", () => {
    const gadgets: Gadget[] = [
      { id: 1, kind: "turret", x: 20, z: 20, to: "e" },
      { id: 2, kind: "turret", x: 24, z: 20, to: "e" },
      { id: 3, kind: "computer", x: 8, z: 4.175, to: "s" },
      { id: 4, kind: "camera", x: 4.175, z: 8, to: "e" },
      { id: 5, kind: "plate", x: 15, z: 20 },
    ];
    const read = readBlueprint({
      ...mapOf({ gadgets }),
      wires: [
        { from: 3, to: 4 },
        { from: 5, to: 2 },
        { from: 5, to: 1 },
      ],
    })!;
    expect(read.gadgets!.map(({ id }) => id)).toEqual([1, 3, 4, 5]);
    expect(read.wires).toEqual([
      { from: 3, to: 4 },
      { from: 5, to: 1 },
    ]);
  });

  it("une salle les emmène ; sa copie n'a pas un second plafond", () => {
    const gadgets: Gadget[] = [
      { id: 1, kind: "ceiling", x: 8, z: 4.175, to: "s" },
      { id: 2, kind: "lustre", x: 8, z: 8 },
      { id: 3, kind: "computer", x: 4.175, z: 8, to: "e" },
      { id: 4, kind: "camera", x: 11.825, z: 6, to: "w" },
      { id: 5, kind: "turret", x: 20, z: 20, to: "n" },
    ];
    const plan = mapOf({ gadgets, wires: [{ from: 3, to: 4 }] });
    const lattice = new Lattice(plan);
    expect(ownerOf(lattice, 0).hangs(gadgets[0] as never, 0)).toBe(true);
    const { stamp, rest } = lift(plan, { kind: "hall", at: 0 });
    expect(stamp.gadgets!.map(({ id }) => id)).toEqual([1, 2, 3, 4]);
    expect(rest.gadgets!.map(({ id }) => id)).toEqual([5]);
    const twin = doubled(plan, stamp, at(4, 4));
    expect(twin.gadgets!.map(({ kind }) => kind)).toEqual([
      ...["computer", "camera"],
    ]);
    const [desk, eye] = twin.gadgets!;
    expect(twin.wires).toEqual([{ from: desk!.id, to: eye!.id }]);
  });
});
