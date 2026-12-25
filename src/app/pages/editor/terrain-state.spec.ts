import { TestBed } from "@angular/core/testing";
import type { Blueprint, Hall } from "../../craft/blueprint";
import { unpacked } from "../../craft/mask";
import { readBlueprint } from "../../craft/read";
import { reliefOf } from "../../craft/relief";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { EditorState } from "./editor-state";
import { TerrainState } from "./terrain-state";

const PLAN: Blueprint = {
  ...{ version: 1, name: "Vallon", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 40, d: 30 },
};
const hall: Hall = { x: 4, z: 4, w: 8, d: 6, dress: "saloon" };

describe("le terrain dans l'éditeur", () => {
  const open = async (more: Partial<Blueprint> = {}) => {
    const shelf = new MemoryShelf();
    const plan = { ...PLAN, ...more };
    await shelf.put({
      ...{ id: "a", name: "Vallon", plan, photo: "", touched: 1, before: null },
    });
    TestBed.configureTestingModule({
      providers: [
        ...[EditorState, TerrainState, { provide: SHELF, useValue: shelf }],
      ],
    });
    const state = TestBed.inject(EditorState);
    await state.open("a");
    const land = TestBed.inject(TerrainState);
    /** Un trait du doigt, d'un point à l'autre */
    const draw = (from: [number, number], ...to: [number, number][]) => {
      land.begin({ x: from[0], z: from[1] });
      to.forEach(([x, z]) => land.aim({ x, z }));
    };
    return { state, land, draw };
  };

  it("trace un plateau, le choisit, le défait et le refait", async () => {
    const { state, land, draw } = await open();
    land.use("mound");
    land.high.set(3);
    draw([14.2, 10.4], [18, 12], [21.7, 17.1]);
    // (il se voit déjà, mais la carte n'a pas changé)
    expect(land.busy()).toBe(true);
    expect(land.seen()!.mounds).toEqual([
      { x: 14, z: 10, w: 8, d: 8, high: 3 },
    ]);
    expect(land.word()).toBe("Plateau de 3 m, 8 × 8 m");
    expect(state.plan().mounds).toBeUndefined();
    expect(land.put()).toBe(true);
    expect(land.busy()).toBe(false);
    expect(state.plan().mounds).toHaveLength(1);
    expect(state.picked()).toEqual({ kind: "mound", at: 0 });
    state.undo();
    expect(state.plan().mounds ?? []).toHaveLength(0);
    state.redo();
    expect(state.plan().mounds).toHaveLength(1);
    state.remove();
    expect(state.plan().mounds ?? []).toHaveLength(0);
    expect(state.picked()).toBeNull();
  });

  it("creuse, fait des bassins et des rampes à la profondeur choisie", async () => {
    const { state, land, draw } = await open();
    land.use("pit");
    land.low.set(3);
    draw([14, 10], [20, 16]);
    land.put();
    expect(state.plan().mounds).toMatchObject([{ high: -3 }]);
    land.use("pool");
    land.deep.set(true);
    draw([26, 10], [32, 16]);
    expect(land.word()).toContain("on s’y noie");
    land.put();
    expect(state.plan().pools).toMatchObject([{ deep: true }]);
    land.use("ramp");
    draw([4, 20], [4.5, 24]);
    land.put();
    expect(state.plan().ramps).toMatchObject([{ w: 3, to: "s" }]);
  });

  it("refuse en disant pourquoi, et ne pose rien", async () => {
    const { state, land, draw } = await open({ halls: [hall] });
    land.use("mound");
    draw([8, 6], [18, 14]);
    expect(land.marks()).toMatchObject({ ok: false });
    expect(land.word()).toBe("Une salle est là");
    // (ce qui ne tient pas ne se dessine pas)
    expect(land.seen()).toBeNull();
    expect(land.put()).toBe(false);
    expect(state.notice()).toBe("Une salle est là");
    expect(land.busy()).toBe(false);
    expect(state.plan().mounds).toBeUndefined();
  });

  it("reprend un plateau : le déplace, l'étire, le monte, le copie", async () => {
    const mound = { x: 10, z: 10, w: 6, d: 6, high: 2 } as const;
    const crate = { piece: "tonneau", x: 13, z: 13, y: 2 };
    const { state, land } = await open({ mounds: [mound], things: [crate] });
    state.choose({ kind: "mound", at: 0 });
    expect(land.name()).toBe("Plateau");
    land.lift({ x: 12, z: 12 });
    land.aim({ x: 16.4, z: 13 });
    land.put();
    expect(state.plan().mounds).toEqual([{ ...mound, x: 14, z: 11 }]);
    land.pull("e", 3);
    expect(land.busy()).toBe(true);
    land.pull("e", 2);
    land.put();
    expect(state.plan().mounds).toEqual([{ ...mound, x: 14, z: 11, w: 8 }]);
    land.raise(3);
    expect(state.plan().mounds![0]!.high).toBe(3);
    // (défaire rend chaque étape)
    state.undo();
    expect(state.plan().mounds![0]).toMatchObject({ high: 2, w: 8 });
    land.copy();
    expect(state.plan().mounds).toHaveLength(2);
    expect(state.picked()).toEqual({ kind: "mound", at: 1 });
    expect(state.plan().things).toHaveLength(1);
  });

  it("annule ce qu'on traîne sans rien changer", async () => {
    const mound = { x: 10, z: 10, w: 6, d: 6, high: 2 } as const;
    const { state, land } = await open({ mounds: [mound] });
    const before = state.plan();
    state.choose({ kind: "mound", at: 0 });
    land.lift({ x: 12, z: 12 });
    land.aim({ x: 20, z: 20 });
    land.cancel();
    expect(state.plan()).toBe(before);
    expect(state.picked()).toEqual({ kind: "mound", at: 0 });
    // Revenu à sa place : pas d'étape de plus
    land.lift({ x: 12, z: 12 });
    land.aim({ x: 12.2, z: 12 });
    expect(land.put()).toBe(true);
    expect(state.plan()).toBe(before);
    expect(state.canUndo()).toBe(false);
  });

  it("peint en un seul trait à défaire, et l'efface", async () => {
    const { state, land, draw } = await open();
    const before = state.plan();
    const painted = () =>
      unpacked(state.plan().paint, 40 * 30, 6).filter((v) => v === 5).length;
    land.use("paint");
    land.soil.set(5);
    land.radius.set(2);
    draw([10, 10], [14, 10], [18, 12]);
    // (on le voit grandir pendant le trait)
    const during = painted();
    expect(during).toBeGreaterThan(20);
    expect(state.canUndo()).toBe(false);
    land.put();
    expect(painted()).toBe(during);
    state.undo();
    expect(state.plan()).toBe(before);
    state.redo();
    land.soil.set(0);
    draw([8, 11], [20, 11]);
    land.put();
    expect(painted()).toBeLessThan(during / 3);
  });

  it("rend le trait interrompu", async () => {
    const { state, land, draw } = await open();
    const before = state.plan();
    land.use("grass");
    draw([10, 10], [14, 10]);
    expect(state.plan().grass).toBeDefined();
    land.cancel();
    expect(state.plan()).toBe(before);
    expect(land.busy()).toBe(false);
    // Changer d'outil en plein trait l'arrête aussi
    draw([10, 10], [14, 10]);
    land.use("flat");
    expect(state.plan()).toBe(before);
    expect(land.busy()).toBe(false);
  });

  it("dit quand une pente reste trop raide pour y monter", async () => {
    const mound = { x: 14, z: 10, w: 10, d: 10, high: 3.8 } as const;
    const { state, land, draw } = await open({ mounds: [mound] });
    land.use("soften");
    land.radius.set(1);
    draw([14, 12], [14, 18]);
    land.put();
    expect(state.notice()).toContain("trop raide");
    state.say("");
    land.radius.set(3);
    draw([14, 12], [14, 18]);
    land.put();
    expect(state.notice()).toBe("");
    expect(reliefOf(state.plan()).heightAt(14, 15)).toBeGreaterThan(1);
  });

  it("pose une taille toute faite d'un simple toucher", async () => {
    const { state, land } = await open();
    land.use("mound");
    land.touch({ x: 20, z: 15 }, null);
    expect(state.plan().mounds).toEqual([
      { x: 16, z: 11, w: 8, d: 8, high: 2 },
    ]);
    // Un toucher à côté lâche ce qui est choisi, sans rien poser
    land.touch({ x: 34, z: 15 }, null);
    expect(state.picked()).toBeNull();
    expect(state.plan().mounds).toHaveLength(1);
    land.touch({ x: 20, z: 15 }, { kind: "mound", at: 0 });
    expect(state.picked()).toEqual({ kind: "mound", at: 0 });
  });

  it("tire une clôture le long d'une ligne", async () => {
    const { state, land, draw } = await open();
    land.use("fence");
    draw([10.3, 8.2], [17.8, 9]);
    expect(land.word()).toBe("Clôture, 8 m");
    land.put();
    expect(state.plan().fences).toEqual([{ x: 10, z: 8, along: "x", long: 8 }]);
    land.turn();
    expect(state.plan().fences).toMatchObject([{ along: "z", long: 8 }]);
  });

  it("ne fait rien sans terrain", async () => {
    const { state, land, draw } = await open({
      ground: undefined,
      halls: [hall],
    });
    expect(land.off()).toContain("terrain");
    land.use("mound");
    draw([20, 20], [26, 26]);
    expect(land.busy()).toBe(false);
    expect(state.plan().mounds).toBeUndefined();
  });

  it("colle une rampe au bord, et dit pourquoi elle n'y tourne pas", async () => {
    const mound = { x: 20, z: 10, w: 8, d: 8, high: 2 } as const;
    const { state, land } = await open({ mounds: [mound] });
    land.use("ramp");
    land.touch({ x: 18.5, z: 14 }, null);
    expect(state.plan().ramps).toMatchObject([{ x: 16, w: 4, to: "e" }]);
    const plan = state.plan();
    land.turn();
    expect(state.plan()).toBe(plan);
    expect(state.notice()).toContain("bord");
  });

  it("garde un plateau qui porte un bâtiment, et ce qui est dessus suit", async () => {
    const { state, land } = await open({
      mounds: [
        { x: 4, z: 4, w: 20, d: 20, high: 3.8 },
        { x: 28, z: 6, w: 6, d: 6, high: 2 },
      ],
      houses: [{ id: "barber", x: 8, z: 8, level: 1 }],
      things: [{ piece: "tonneau", x: 31, z: 9, y: 2 }],
    });
    state.choose({ kind: "mound", at: 0 });
    state.remove();
    expect(state.plan().mounds).toHaveLength(2);
    expect(state.notice()).toContain("repose dessus");
    land.raise(2);
    expect(state.plan().mounds![0]!.high).toBe(3.8);
    state.choose({ kind: "mound", at: 1 });
    land.raise(3);
    expect(state.plan().things![0]!.y).toBeCloseTo(3);
    state.remove();
    expect(state.plan().things![0]!.y ?? 0).toBeCloseTo(0);
  });

  it("n'enregistre rien d'illisible, même tracé hors du terrain", async () => {
    const { state, land, draw } = await open();
    const spots: [number, number][] = [
      ...([[-30, 5] as const, [12, 12]] as [number, number][]),
      ...([[200, 200] as const, [38, -9]] as [number, number][]),
    ];
    const tools = ["mound", "pit", "ramp", "pool", "fence"] as const;
    for (const tool of [
      ...tools,
      "soften",
      "paint",
      "grass",
      "flat",
    ] as const) {
      for (const from of spots) {
        for (const to of spots) {
          land.use(tool);
          draw(from, to);
          land.put();
          const kept = JSON.parse(JSON.stringify(state.plan())) as unknown;
          expect(readBlueprint(kept)).toEqual(state.plan());
        }
      }
    }
    expect(state.plan().mounds!.length).toBeGreaterThan(0);
  });
});
