import { TestBed } from "@angular/core/testing";
import type { Blueprint } from "../../craft/blueprint";
import { inspect } from "../../craft/check";
import { work } from "../../craft/workshop";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { CheckState, type Inspector } from "./check-state";
import { EditorState } from "./editor-state";

const PLAN: Blueprint = {
  ...{ version: 1, name: "Terrain", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 40, d: 40 },
};

/** L'ouvrier, sans fil à part */
const hand: Inspector = {
  inspect: async (plan) => inspect(plan),
  repair: async (plan, fault) =>
    work({ type: "repair", plan, fault }, () => 0)[0] as Blueprint | null,
};

describe("le contrôle de la carte", () => {
  const open = async () => {
    const shelf = new MemoryShelf();
    await shelf.put({
      ...{ id: "a", name: "T", plan: PLAN, photo: "", touched: 1 },
      before: null,
    });
    TestBed.configureTestingModule({
      providers: [
        ...[EditorState, CheckState, { provide: SHELF, useValue: shelf }],
      ],
    });
    const state = TestBed.inject(EditorState);
    await state.open("a");
    return { state, check: TestBed.inject(CheckState) };
  };
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("attend la fin des gestes, et ne garde que la dernière carte", async () => {
    const { state, check } = await open();
    const read = vi.fn(async (plan: Blueprint) => inspect(plan));
    check.listen({ ...hand, inspect: read });
    check.look(PLAN);
    check.look(state.plan());
    await vi.advanceTimersByTimeAsync(600);
    expect(read).toHaveBeenCalledTimes(1);
    expect(check.count()).toBeGreaterThan(0);
  });

  it("répare tout en une seule étape à défaire", async () => {
    const { state, check } = await open();
    check.listen(hand);
    check.look(state.plan());
    await vi.advanceTimersByTimeAsync(600);
    await check.repair(null);
    const { areas, bases } = state.plan();
    expect([areas?.length, bases?.length]).toEqual([3, 2]);
    expect(inspect(state.plan()).faults).toEqual([]);
    state.undo();
    expect(state.plan()).toEqual(PLAN);
    expect(state.canUndo()).toBe(false);
  });

  it("ne remplace pas une carte changée pendant la réparation", async () => {
    const { state, check } = await open();
    check.listen(hand);
    check.look(state.plan());
    await vi.advanceTimersByTimeAsync(600);
    const going = check.repair(null);
    state.rename("Autre");
    await going;
    expect(state.plan().name).toBe("Autre");
    expect(state.plan().areas).toBeUndefined();
    expect(check.busy()).toBe(false);
  });

  it("ne répare qu'un défaut quand on le demande, et le dit s'il ne peut pas", async () => {
    const { state, check } = await open();
    check.listen(hand);
    await check.repair({ kind: "bases", have: 0, want: 2 });
    expect(state.plan().bases).toHaveLength(2);
    expect(state.plan().areas).toBeUndefined();
    const now = state.plan();
    await check.repair({ kind: "lost", pick: { kind: "kit", at: 7 } });
    expect(state.plan()).toBe(now);
    expect(state.notice()).toContain("à la main");
  });

  it("survit à un ouvrier en panne", async () => {
    const { state, check } = await open();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const fail = () => Promise.reject(new Error("panne"));
    check.listen({ inspect: fail, repair: fail });
    check.look(state.plan());
    await vi.advanceTimersByTimeAsync(600);
    expect(check.report()).toBeNull();
    expect(warn).toHaveBeenCalled();
    await check.repair(null);
    expect(check.busy()).toBe(false);
    expect(state.canUndo()).toBe(false);
  });
});
