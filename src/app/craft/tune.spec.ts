import type { Blueprint, Hall, Part } from "./blueprint";
import { CELLS } from "./cells";
import { DRESSES, FINISHES, dressOf } from "./dresses";
import { Lattice } from "./lattice";
import { GUSTAVE } from "./sample-small";
import type { Outcome } from "./stamp";
import { resize, setDress, setFinish, setHeight, setTop } from "./tune";

const room = (
  x: number,
  z: number,
  w: number,
  d: number,
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: "saloon", ...more });
const plan = (
  halls: readonly Hall[],
  more: Partial<Blueprint> = {},
): Blueprint => ({
  ...{ version: 1, name: "essai", halls, spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 30, d: 30 },
  ...more,
});
const done = (outcome: Outcome): Blueprint => {
  if ("refused" in outcome) {
    throw new Error(outcome.refused);
  }
  return outcome.plan;
};
const hall = (outcome: Outcome, at = 0): Hall => done(outcome).halls[at]!;

describe("la taille d'une salle", () => {
  it("change en tirant un côté, et les ouvertures restent en face", () => {
    const outcome = resize(GUSTAVE, 0, "w", 2);
    expect(outcome).toMatchObject({ picked: { kind: "hall", at: 0 } });
    expect(hall(outcome)).toMatchObject({
      ...{ x: 2, w: 12, z: 3, d: 8 },
      walls: { s: [{ at: 3 }, { at: 6 }, { at: 9 }] },
    });
    // (le côté tiré garde les siennes où elles étaient)
    expect(hall(outcome).walls!.w).toEqual(GUSTAVE.halls[0]!.walls!.w);
    expect(hall(resize(GUSTAVE, 0, "n", 1))).toMatchObject({
      ...{ x: 4, w: 10, z: 2, d: 9 },
      walls: {
        w: [{ at: 2 }, { at: 6 }],
        s: [{ at: 1 }, { at: 4 }, { at: 7 }],
      },
    });
  });

  it("fait disparaître l'ouverture qui n'a plus sa place", () => {
    expect(hall(resize(GUSTAVE, 0, "w", -2)).walls!.s).toEqual([
      { at: 2, kind: "door" },
      { at: 5, kind: "glass" },
    ]);
  });

  it("allonge ou raccourcit la balustrade du bout", () => {
    const south = (side: "e" | "w", by: number) =>
      hall(
        resize(
          plan([
            room(6, 6, 8, 3, {
              walls: {
                s: [
                  { at: 0, kind: "rail", long: 3 },
                  { at: 5, kind: "none", long: 3 },
                ],
              },
            }),
          ]),
          ...([0, side, by] as const),
        ),
      ).walls!.s;
    expect(south("e", 2)).toEqual([
      { at: 0, kind: "rail", long: 3 },
      { at: 5, kind: "none", long: 5 },
    ]);
    expect(south("w", 2)).toEqual([
      { at: 0, kind: "rail", long: 5 },
      { at: 7, kind: "none", long: 3 },
    ]);
    expect(south("w", -4)).toEqual([{ at: 1, kind: "none", long: 3 }]);
  });

  it("s'arrête à deux cases, au voisin et au bord du terrain", () => {
    expect(hall(resize(GUSTAVE, 0, "w", -50))).toMatchObject({ x: 12, w: 2 });
    expect(resize(GUSTAVE, 0, "e", 1)).toEqual({ refused: "occupied" });
    expect(resize(GUSTAVE, 0, "w", 5)).toEqual({ refused: "outside" });
  });

  it("laisse dehors ce qui en sort, s'il y a un sol", () => {
    const things = [
      { piece: "tonneau", x: 5, z: 5 },
      { piece: "tonneau", x: 13, z: 5 },
    ];
    const shrunk = (more: Partial<Blueprint>) =>
      done(resize(plan([room(4, 4, 10, 6)], { things, ...more }), 0, "e", -4))
        .things;
    expect(shrunk({})).toEqual(things);
    expect(shrunk({ ground: undefined })).toEqual([things[0]]);
  });

  it("emmène les enseignes du mur, et enlève celles qui n'en ont plus", () => {
    const sign = { image: "bar", y: 2, wide: 1, high: 1 };
    const signs = [
      { ...sign, x: 6, z: 10.2, to: "s" as const },
      { ...sign, x: 13, z: 10.2, to: "s" as const },
      { ...sign, x: 6, z: 9.8, to: "n" as const },
      { ...sign, x: 6, z: 4.2, to: "s" as const },
    ];
    const house = plan([room(4, 4, 10, 6)], { signs });
    const places = (outcome: Outcome) =>
      done(outcome).signs?.map(({ x, z }) => [x, z]);
    expect(places(resize(house, 0, "s", 2))).toEqual([
      [6, 12.2],
      [13, 12.2],
      [6, 11.8],
      [6, 4.2],
    ]);
    expect(places(resize(house, 0, "e", -4))).toEqual([
      [6, 10.2],
      [6, 9.8],
      [6, 4.2],
    ]);
  });

  it("ne bouche pas un escalier", () => {
    const house = plan([room(4, 4, 6, 10, { top: "terrace" })], {
      flights: [{ x: 5, z: 6, to: "n" }],
    });
    expect(resize(house, 0, "n", -1)).toEqual({ refused: "stairs" });
    expect(resize(house, 0, "n", 1)).toHaveProperty("plan");
  });
});

describe("la hauteur et le toit", () => {
  const stacked = plan([
    room(4, 4, 6, 6),
    room(4, 4, 6, 6, { level: 1 }),
    room(12, 4, 6, 6, { level: 3 }),
  ]);

  it("monte d'un étage, sauf sous une salle ou tout en haut", () => {
    expect(setHeight(stacked, 0, "two")).toEqual({ refused: "occupied" });
    expect(setHeight(stacked, 2, "two")).toEqual({ refused: "outside" });
    const tall = setHeight(stacked, 1, "two");
    expect(hall(tall, 1).tall).toBe(2);
    expect(hall(setHeight(done(tall), 1, "one"), 1).tall ?? 1).toBe(1);
  });

  it("s'ouvre au ciel, et se referme", () => {
    const open = setHeight(stacked, 1, "open");
    expect(hall(open, 1)).toMatchObject({ top: "open" });
    expect(new Lattice(done(open)).roofed(1, 5, 5)).toBe(false);
    expect(hall(setHeight(done(open), 1, "one"), 1).top).toBeUndefined();
  });

  it("choisit le toit, ou le rend à l'appareil", () => {
    const flat = setTop(stacked, 1, "flat");
    expect(hall(flat, 1).top).toBe("flat");
    expect(hall(setTop(done(flat), 1, null), 1).top).toBeUndefined();
    const house = plan([room(4, 4, 6, 10, { top: "terrace" })], {
      flights: [{ x: 5, z: 6, to: "n" }],
    });
    // (l'escalier y arrive)
    expect(setTop(house, 0, "gable")).toEqual({ refused: "stairs" });
  });

  it("ne laisse rien flotter sur une terrasse disparue", () => {
    const things = [{ piece: "tonneau", x: 6, z: 6, level: 1 }];
    const house = plan([room(4, 4, 6, 6, { top: "terrace" })], { things });
    expect(done(setTop(house, 0, "gable")).things).toEqual([]);
  });
});

describe("l'habillage", () => {
  it("change d'un coup, et oublie les finitions d'avant", () => {
    const brick = setFinish(GUSTAVE, 0, "walls", "brick");
    expect(hall(brick).finish).toEqual({ walls: "brick" });
    const both = setFinish(done(brick), 0, "floor", "tile");
    expect(hall(both).finish).toEqual({ walls: "brick", floor: "tile" });
    expect(hall(setDress(done(both), 0, "barn"))).toMatchObject({
      ...{ dress: "barn", finish: undefined },
    });
  });

  it("d'une seule partie ne touche pas aux autres", () => {
    const { paints } = dressOf({ dress: "saloon" });
    const walls = dressOf({ dress: "saloon", finish: { walls: "stripes" } });
    expect(walls.paints.high).not.toEqual(paints.high);
    for (const slot of ["siding", "roof", "floor", "ceiling"] as const) {
      expect(walls.paints[slot]).toEqual(paints[slot]);
    }
    const front = dressOf({ dress: "saloon", finish: { facade: "teal" } });
    expect(front.paints.siding).not.toEqual(paints.siding);
    expect(front.paints.high).toEqual(paints.high);
    // (demandé pour chaque case : le même objet à chaque fois)
    const finish = { walls: "stripes" };
    expect(dressOf({ dress: "saloon", finish })).toBe(walls);
  });

  it("répond aux balles comme sa matière", () => {
    const look = (walls: string) =>
      dressOf({ dress: "saloon", finish: { walls } }).look;
    expect([look("brick"), look("log"), look("rien")]).toEqual([
      ...["stone", "plank", "siding"],
    ]);
  });

  it("donne un vrai sol à une cour de terre battue", () => {
    expect(dressOf({ dress: "yard" }).bare).toBe(true);
    const paved = dressOf({ dress: "yard", finish: { floor: "slab" } });
    expect(paved.bare).toBeUndefined();
    expect(paved.outside).toBe(true);
  });

  it("de la façade suit la salle jusqu'au bord de sa terrasse", () => {
    const finish = { facade: "adobe", floor: "tile" };
    const { halls } = new Lattice(
      plan([room(4, 4, 6, 6, { top: "terrace", finish })]),
    );
    expect(halls[1]).toMatchObject({ roof: true });
    expect(halls[1]!.finish).toEqual({ facade: "adobe" });
  });

  it("n'emploie que des matières de la planche", () => {
    const counts = Object.fromEntries(
      Object.entries(FINISHES).map(([part, all]) => [
        ...[part, Object.keys(all).filter((id) => !id.includes("/")).length],
      ]),
    );
    // (celles des autres univers : dresses-tower.spec.ts, dresses-castle.spec.ts)
    expect(counts).toEqual({ walls: 10, floor: 4, ceiling: 3, facade: 11 });
    for (const part of Object.keys(FINISHES) as Part[]) {
      for (const [id, { name, paints }] of Object.entries(FINISHES[part])) {
        expect(name).not.toBe("");
        if (id.includes("/")) continue;
        // (un emplacement vidé : pas de volets sur la pierre)
        for (const [cell] of Object.values(paints).filter((one) => one)) {
          expect(CELLS).toHaveProperty(cell);
        }
      }
    }
    for (const { paints, era } of Object.values(DRESSES)) {
      if (era) continue;
      for (const [cell] of Object.values(paints)) {
        expect(CELLS).toHaveProperty(cell);
      }
    }
  });
});
