import { TestBed } from "@angular/core/testing";
import type { Blueprint } from "../../craft/blueprint";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { EditorState } from "./editor-state";
import { PointsState } from "./points-state";

const PLAN: Blueprint = {
  ...{ version: 1, name: "Le Bar", spawns: [], arms: [] },
  halls: [{ x: 4, z: 4, w: 12, d: 10, dress: "saloon" }],
  ground: { x: 0, z: 0, w: 40, d: 40 },
};

describe("les points de jeu dans l'éditeur", () => {
  const open = async (more: Partial<Blueprint> = {}) => {
    const shelf = new MemoryShelf();
    const plan = { ...PLAN, ...more };
    await shelf.put({
      ...{ id: "a", name: "Le Bar", plan, photo: "", touched: 1, before: null },
    });
    TestBed.configureTestingModule({
      providers: [
        ...[EditorState, PointsState, { provide: SHELF, useValue: shelf }],
      ],
    });
    const state = TestBed.inject(EditorState);
    await state.open("a");
    return { state, points: TestBed.inject(PointsState) };
  };

  it("en pose plusieurs de suite, et chacun se défait", async () => {
    const { state, points } = await open();
    points.take({ kind: "arm", slot: 3 });
    points.put({ x: 8, z: 8 });
    points.put({ x: 12, z: 8 });
    expect(state.plan().arms).toMatchObject([{ slot: 3 }, { slot: 3 }]);
    expect(points.count({ kind: "arm", slot: 3 })).toBe(2);
    expect(points.count({ kind: "arm", slot: 2 })).toBe(0);
    state.undo();
    expect(state.plan().arms).toHaveLength(1);
  });

  it("repose le même genre en le touchant une seconde fois", async () => {
    const { state, points } = await open();
    points.take({ kind: "kit", gives: "armor" });
    points.take({ kind: "kit", gives: "armor" });
    points.put({ x: 8, z: 8 });
    expect(state.plan().kits ?? []).toHaveLength(0);
  });

  it("dit pourquoi une quatrième zone ne se pose pas", async () => {
    const { state, points } = await open();
    points.take({ kind: "area" });
    for (const x of [2, 10, 20, 30]) {
      points.put({ x, z: 24 });
    }
    expect(state.plan().areas).toHaveLength(3);
    expect(state.notice()).toContain("pas plus");
    expect(points.markers().map(({ look }) => look.text)).toEqual([
      ...["A", "B", "C"],
    ]);
  });

  it("ne montre que l'étage regardé", async () => {
    const { state, points } = await open({
      halls: [...PLAN.halls, { ...PLAN.halls[0]!, level: 1 }],
      spawns: [
        { x: 8, z: 8 },
        { x: 8, z: 8, level: 1 },
      ],
    });
    expect(points.markers().map(({ pick }) => pick.at)).toEqual([0]);
    state.level.set(1);
    expect(points.markers().map(({ pick }) => pick.at)).toEqual([1]);
  });

  it("suit le doigt, puis se pose ; hors de la carte, il revient", async () => {
    const { state, points } = await open({ spawns: [{ x: 8, z: 8 }] });
    const pick = { kind: "spawn", at: 0 } as const;
    points.move(pick, { x: 10, z: 9 });
    expect(points.markers()[0]).toMatchObject({ x: 10, z: 9, ok: true });
    expect(state.plan().spawns[0]).toMatchObject({ x: 8, z: 8 });
    points.drop();
    expect(state.plan().spawns[0]).toMatchObject({ x: 10, z: 9 });
    expect(state.picked()).toEqual(pick);
    points.move(pick, { x: -9, z: 9 });
    expect(points.markers()[0]!.ok).toBe(false);
    points.drop();
    expect(state.plan().spawns[0]).toMatchObject({ x: 10, z: 9 });
    expect(state.notice()).not.toBe("");
  });

  it("supprime le point choisi, et lui seul", async () => {
    const { state } = await open({
      arms: [
        { x: 8, z: 8, slot: 2 },
        { x: 10, z: 8, slot: 3 },
      ],
    });
    state.choose({ kind: "arm", at: 0 });
    state.remove();
    expect(state.plan().arms).toMatchObject([{ slot: 3 }]);
    expect(state.plan().halls).toHaveLength(1);
  });
});
