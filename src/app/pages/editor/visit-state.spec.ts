import { TestBed } from "@angular/core/testing";
import { type Blueprint, type Hall, STOREY } from "../../craft/blueprint";
import { buildRoom, shiftOf } from "../../craft/build-room";
import { Lattice } from "../../craft/lattice";
import { objectOf } from "../../craft/objects";
import { Sight } from "../../craft/sight";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { DecorState } from "./decor-state";
import { EditorState } from "./editor-state";
import { VisitState } from "./visit-state";

const wall = "wall" as const;
const room: Hall = {
  ...{ x: 4, z: 4, w: 16, d: 12, dress: "saloon" },
  walls: { n: wall, s: wall, e: wall, w: wall },
};
const PLAN: Blueprint = {
  ...{ version: 1, name: "Le Bar", spawns: [], arms: [], halls: [room] },
  ground: { x: 0, z: 0, w: 40, d: 40 },
};
const table = { piece: "table-jeu", x: 12, z: 10 };

describe("retoucher pendant la visite", () => {
  const open = async (more: Partial<Blueprint> = {}) => {
    const shelf = new MemoryShelf();
    const plan = { ...PLAN, ...more };
    await shelf.put({
      ...{ id: "a", name: "Le Bar", plan, photo: "", touched: 1, before: null },
    });
    TestBed.configureTestingModule({
      providers: [
        ...[EditorState, DecorState, VisitState],
        { provide: SHELF, useValue: shelf },
      ],
    });
    const state = TestBed.inject(EditorState);
    await state.open("a");
    const visit = TestBed.inject(VisitState);
    visit.enter();
    /** On regarde de ce point vers celui-là, en mètres sur la grille */
    const gaze = (
      from: readonly [number, number, number],
      to: readonly [number, number, number],
    ) => {
      const lattice = new Lattice(visit.seen());
      const { blocks } = buildRoom(lattice.plan, lattice);
      const [dx, dz] = shiftOf(lattice);
      const way = to.map((v, k) => v - from[k]!);
      const long = Math.hypot(...way);
      visit.gaze(new Sight(lattice, blocks), {
        ...{ x: from[0] + dx, y: from[1], z: from[2] + dz },
        ...{ dx: way[0]! / long, dy: way[1]! / long, dz: way[2]! / long },
      });
    };
    return { state, visit, gaze, decor: TestBed.inject(DecorState) };
  };
  const things = (state: EditorState) => state.plan().things ?? [];

  it("choisit ce qu'on vise, et l'oublie dès qu'on regarde ailleurs", async () => {
    const { visit, gaze, decor } = await open({ things: [table] });
    gaze([12, 1.6, 14], [12, 0.7, 10]);
    expect(decor.spec()).toMatchObject({ id: "table-jeu" });
    expect(visit.far()).toBeGreaterThan(2);
    expect(visit.far()).toBeLessThan(5);
    gaze([12, 1.6, 14], [6, 1, 14]);
    expect(decor.thing()).toBeNull();
  });

  it("prend, promène, tourne et pose ; une seule étape à défaire", async () => {
    const { state, visit, gaze, decor } = await open({ things: [table] });
    gaze([12, 1.6, 14], [12, 0.7, 10]);
    visit.order("hold");
    expect(decor.carried()).not.toBeNull();
    expect(visit.seen().things).toEqual([]);
    expect(things(state)).toEqual([table]);
    gaze([12, 1.6, 14], [8, 0, 13]);
    visit.order("turn");
    visit.order("hold");
    expect(decor.carried()).toBeNull();
    const [moved] = things(state);
    expect(Math.hypot(moved!.x - 8, moved!.z - 13)).toBeLessThan(1);
    expect(moved!.turn).toBe(90);
    visit.order("undo");
    expect(things(state)).toEqual([table]);
    expect(decor.thing()).toBeNull();
    visit.order("redo");
    expect(things(state)).toEqual([moved]);
  });

  it("annule en tenant : l'objet n'a pas bougé", async () => {
    for (const order of ["cancel", "undo", "remove"] as const) {
      const { state, visit, gaze, decor } = await open({ things: [table] });
      gaze([12, 1.6, 14], [12, 0.7, 10]);
      visit.order("hold");
      gaze([12, 1.6, 14], [8, 0, 13]);
      visit.order(order);
      expect(decor.carried()).toBeNull();
      expect(things(state)).toEqual([table]);
      TestBed.resetTestingModule();
    }
  });

  it("supprime et copie ce qu'on vise, et rien sinon", async () => {
    const { state, visit, gaze, decor } = await open({ things: [table] });
    visit.order("remove");
    visit.order("copy");
    visit.order("turn");
    visit.order("swap");
    expect(things(state)).toEqual([table]);
    expect(visit.shopping()).toBe(false);
    gaze([12, 1.6, 14], [12, 0.7, 10]);
    visit.order("copy");
    expect(decor.carried()).toMatchObject({ from: null });
    visit.order("cancel");
    gaze([12, 1.6, 14], [12, 0.7, 10]);
    visit.order("remove");
    expect(things(state)).toEqual([]);
  });

  it("ajoute depuis la bande, devant soi", async () => {
    const { state, visit, gaze, decor } = await open();
    gaze([12, 1.6, 14], [9, 0, 12]);
    visit.order("add");
    expect(visit.shopping()).toBe(true);
    // (la bande ouverte, le regard ne change plus rien)
    gaze([12, 1.6, 14], [12, 0, 8]);
    visit.take(objectOf("table-jeu")!);
    expect(visit.shopping()).toBe(false);
    const [landed] = decor.drawn();
    expect(Math.hypot(landed!.x - 9, landed!.z - 12)).toBeLessThan(1.5);
    visit.order("hold");
    expect(things(state)).toHaveLength(1);
  });

  it("remplace ce qu'on vise par ce qu'on choisit", async () => {
    const { state, visit, gaze, decor } = await open({ things: [table] });
    gaze([12, 1.6, 14], [12, 0.7, 10]);
    visit.order("swap");
    expect(visit.shopping()).toBe(true);
    expect(decor.shelf()).toBe("furniture");
    visit.take(objectOf("comptoir")!);
    expect(things(state)).toMatchObject([{ piece: "comptoir" }]);
    expect(visit.shopping()).toBe(false);
    visit.order("add");
    visit.close();
    expect(visit.shopping()).toBe(false);
  });

  it("pose sur le meuble qu'on regarde, pas sur celui d'à côté", async () => {
    const { state, visit, gaze } = await open({ things: [table] });
    visit.order("add");
    visit.take(objectOf("bougie")!);
    gaze([12, 1.6, 13], [12, 0.85, 10]);
    visit.order("hold");
    expect(things(state)[1]!.y).toBeGreaterThan(0.5);
  });

  it("accroche au mur à la hauteur qu'on regarde", async () => {
    const { state, visit, gaze } = await open();
    const hang = (y: number) => {
      gaze([12, 1.6, 8], [12, y, 4]);
      visit.take(objectOf("cible")!);
      gaze([12, 1.6, 8], [12, y, 4]);
      visit.order("hold");
      return things(state).at(-1)!.y!;
    };
    const [low, high] = [hang(0.8), hang(2.7)];
    expect(high - low).toBeCloseTo(1.9, 0);
    expect(things(state)).toHaveLength(2);
  });

  it("travaille à l'étage où l'on marche, et rend celui d'avant en sortant", async () => {
    const up: Hall = { ...room, level: 1 };
    const above = { ...table, level: 1 };
    const { state, visit, gaze } = await open({
      ...{ halls: [room, up], things: [above] },
    });
    expect(state.level()).toBe(0);
    gaze([12, 1.6 + STOREY, 14], [12, 0.7 + STOREY, 10]);
    visit.order("hold");
    gaze([12, 1.6 + STOREY, 14], [8, STOREY, 13]);
    visit.order("hold");
    expect(things(state)[0]).toMatchObject({ level: 1 });
    expect(things(state)[0]!.x).toBeLessThan(10);
    gaze([12, 1.6 + STOREY, 14], [8, STOREY + 0.5, 13]);
    visit.order("hold");
    visit.leave();
    expect(state.level()).toBe(0);
    expect(state.picked()).toBeNull();
    expect(things(state)).toHaveLength(1);
  });
});
