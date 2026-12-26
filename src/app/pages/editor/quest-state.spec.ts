import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { Blueprint } from "../../craft/blueprint";
import type { Report } from "../../craft/check";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { CheckState } from "./check-state";
import { EditorState } from "./editor-state";
import { PointsState } from "./points-state";
import { QuestState } from "./quest-state";

const PLAN: Blueprint = {
  ...{ version: 1, name: "Le Ravin", halls: [], arms: [] },
  ground: { x: 0, z: 0, w: 40, d: 40 },
  spawns: [
    { x: 3, z: 3 },
    { x: 30, z: 30 },
  ],
  gates: [{ x: 20, z: 3 }],
};

describe("le défi dans l'éditeur", () => {
  const report = signal<Report | null>(null);
  const open = async (more: Partial<Blueprint> = {}) => {
    report.set(null);
    const shelf = new MemoryShelf();
    const plan = { ...PLAN, ...more };
    await shelf.put({
      ...{ id: "a", name: "Le Ravin", plan, photo: "" },
      ...{ touched: 1, before: null },
    });
    TestBed.configureTestingModule({
      providers: [
        ...[EditorState, PointsState, QuestState],
        { provide: SHELF, useValue: shelf },
        { provide: CheckState, useValue: { report } },
      ],
    });
    const state = TestBed.inject(EditorState);
    await state.open("a");
    state.tab.set("quest");
    const points = TestBed.inject(PointsState);
    return { state, points, quest: TestBed.inject(QuestState) };
  };

  it("se choisit, et l'on pose aussitôt ses anneaux, numérotés", async () => {
    const { state, points, quest } = await open();
    expect(quest.kind()).toBeNull();
    expect(quest.ready()).toBe(false);
    quest.choose("race");
    expect(points.brush()).toEqual({ kind: "mark" });
    points.put({ x: 10, z: 10 });
    expect(quest.ready()).toBe(false);
    expect(quest.line()).toContain("1 anneau");
    points.put({ x: 20, z: 10 });
    expect(quest.ready()).toBe(true);
    expect(points.markers().map(({ look }) => look.name)).toEqual([
      ...["Votre départ", "Anneau 1", "Anneau 2"],
    ]);
    expect(points.markers().map(({ look }) => look.text)).toEqual([
      ...["", "1", "2"],
    ]);
    // (dans l'onglet « Jeu », ils ne gênent pas)
    state.tab.set("play");
    expect(points.markers().map(({ pick }) => pick.kind)).toEqual([
      ...["spawn", "spawn", "gate"],
    ]);
  });

  it("choisir un autre défi retire ses marques, et se défait", async () => {
    const { state, points, quest } = await open();
    quest.choose("range");
    points.put({ x: 10, z: 10 });
    expect(points.markers().at(-1)!.look.name).toBe("Carton");
    quest.choose("siege");
    expect(points.brush()).toBeNull();
    expect(state.plan().marks).toBeUndefined();
    expect(points.markers().map(({ pick }) => pick.kind)).toEqual([
      ...["spawn", "gate"],
    ]);
    expect(quest.ready()).toBe(true);
    state.undo();
    expect(quest.kind()).toBe("range");
    expect(state.plan().marks).toHaveLength(1);
    quest.choose("range");
    expect(state.plan().marks).toHaveLength(1);
    quest.choose(null);
    expect(state.plan().quest).toBeUndefined();
  });

  it("compte ce qu'il y a à casser, et règle le temps", async () => {
    const { state, quest } = await open();
    quest.choose("smash");
    expect(quest.line()).toContain("« Décor »");
    const things = [4, 5, 6].map((x) => ({ piece: "bouteille", x, z: 6 }));
    state.commit({ plan: { ...state.plan(), things }, picked: null });
    expect(quest.line()).toContain("3 objets");
    expect(quest.time()).toBe(90);
    quest.last(180);
    expect(state.plan().quest).toEqual({ kind: "smash", time: 180 });
    quest.last(90);
    expect(state.plan().quest).toEqual({ kind: "smash" });
  });

  it("prévient des cartons que le contrôle ne voit pas", async () => {
    const marks = [6, 8, 10, 12, 14, 16].map((z) => ({ x: 18, z }));
    const { quest } = await open({ quest: { kind: "range" }, marks });
    expect(quest.line()).toContain("6 cartons");
    const pick = { kind: "mark", at: 2 } as const;
    report.set({
      ...{ modes: [] },
      faults: [{ kind: "unseen", pick, blocks: [], at: marks[2]! }],
    });
    expect(quest.line()).toContain("1 carton invisible");
  });
});
