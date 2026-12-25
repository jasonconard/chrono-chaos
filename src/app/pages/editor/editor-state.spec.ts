import { TestBed } from "@angular/core/testing";
import type { Blueprint, Hall } from "../../craft/blueprint";
import { FULL } from "../../craft/model";
import { MODULES } from "../../craft/modules";
import { MemoryShelf, SHELF, type SavedMap } from "../../game/map-shelf";
import { EditorState } from "./editor-state";

const hall = (x: number, z: number, w: number, d: number): Hall => ({
  ...{ x, z, w, d, dress: "saloon" },
});
const planOf = (...halls: Hall[]): Blueprint => ({
  ...{ version: 1, name: "Le Bar", halls, spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 40, d: 40 },
});
const saved = (plan: Blueprint): SavedMap => ({
  ...{ id: "a", name: plan.name, plan, photo: "", touched: 5, before: null },
});
const moduleOf = (id: string) => MODULES.find((one) => one.id === id)!;

describe("l'état de l'éditeur", () => {
  let shelf: MemoryShelf;
  beforeEach(() => {
    vi.useFakeTimers();
    shelf = new MemoryShelf();
    TestBed.configureTestingModule({
      providers: [EditorState, { provide: SHELF, useValue: shelf }],
    });
  });
  afterEach(() => vi.useRealTimers());

  const open = async (...halls: Hall[]) => {
    await shelf.put(saved(planOf(...halls)));
    const state = TestBed.inject(EditorState);
    expect(await state.open("a")).toBe(true);
    return state;
  };
  const kept = async () => (await shelf.find("a"))!.plan!;

  it("n'ouvre pas une carte inconnue", async () => {
    expect(await TestBed.inject(EditorState).open("b")).toBe(false);
  });

  it("pose des salles, puis les défait et les refait une à une", async () => {
    const state = await open();
    const first = state.plan();
    state.start(moduleOf("petite"), { x: 10, z: 10 });
    expect(state.ghost()).toMatchObject({ ok: true });
    // (elle se voit déjà dans la maquette, mais la carte n'a pas changé)
    expect(state.seen().halls).toHaveLength(1);
    expect(state.plan()).toBe(first);
    expect(state.put()).toBe(true);
    expect(state.picked()).toEqual({ kind: "hall", at: 0 });
    state.start(moduleOf("couloir"), { x: 20, z: 10 });
    state.put();
    expect(state.plan().halls).toHaveLength(2);
    state.undo();
    expect(state.plan().halls).toHaveLength(1);
    expect(state.picked()).toEqual({ kind: "hall", at: 0 });
    state.undo();
    expect(state.plan()).toBe(first);
    expect(state.picked()).toBeNull();
    state.redo();
    expect(state.plan().halls).toHaveLength(1);
  });

  it("dit combien de passages s'ouvrent, ou pourquoi ça ne va pas", async () => {
    const state = await open(hall(4, 4, 12, 12));
    state.start(moduleOf("petite"), { x: 10, z: 10 });
    // (il trouve seul une place libre)
    expect(state.ghost()!.ok).toBe(true);
    state.aim(18, 10);
    expect(state.word()).toBe("2 passages s’ouvriront ici");
    state.aim(10, 10);
    expect(state.ghost()!.ok).toBe(false);
    expect(state.word()).toBe("La place est prise");
    expect(state.put()).toBe(false);
    expect(state.plan().halls).toHaveLength(1);
    state.start(moduleOf("escalier"), { x: 30, z: 30 });
    expect(state.word()).toContain("2 cases libres");
    // (une cave n'a pas besoin de porte : son escalier en sort)
    state.start(moduleOf("cave"), { x: 30, z: 30 });
    expect(state.word()).toBe("On y entre par son escalier");
  });

  it("descend d'un étage pour une cave, et remonte si on annule", async () => {
    const state = await open();
    state.start(moduleOf("cave"), { x: 10, z: 10 });
    expect(state.level()).toBe(-1);
    state.cancel();
    expect(state.level()).toBe(0);
    state.start(moduleOf("cave"), { x: 10, z: 10 });
    state.put();
    expect([state.level(), state.plan().halls[0]!.level]).toEqual([-1, -1]);
  });

  it("déplace une salle, et l'oublie sans trace si elle revient à sa place", async () => {
    const state = await open(hall(4, 4, 6, 6), hall(20, 20, 6, 6));
    state.choose({ kind: "hall", at: 0 });
    const before = state.plan();
    state.move();
    // (pendant ce temps, elle n'est plus à son ancienne place)
    state.aim(10, 30);
    expect(state.seen().halls.map(({ x, z }) => [x, z])).toEqual([
      [20, 20],
      [7, 27],
    ]);
    state.cancel();
    expect(state.plan()).toBe(before);
    state.move();
    state.aim(7, 7);
    expect(state.put()).toBe(true);
    expect(state.plan()).toBe(before);
    expect(state.canUndo()).toBe(false);
    state.move();
    state.aim(10, 30);
    state.put();
    expect(state.hall()).toMatchObject({ x: 7, z: 27 });
  });

  it("tourne sur place, ou laisse choisir où quand ça ne tient pas", async () => {
    const state = await open(hall(10, 10, 8, 4));
    state.choose({ kind: "hall", at: 0 });
    state.turn();
    expect(state.hall()).toMatchObject({ x: 12, z: 8, w: 4, d: 8 });
    const tight = await open(hall(10, 10, 12, 4), hall(10, 14, 12, 26));
    tight.choose({ kind: "hall", at: 0 });
    tight.turn();
    expect(tight.held()).not.toBeNull();
    expect(tight.word()).toBe("La place est prise");
  });

  it("copie à côté, supprime, et lâche ce qui n'existe plus", async () => {
    const state = await open(hall(4, 4, 6, 6));
    state.choose({ kind: "hall", at: 0 });
    state.copy();
    expect(state.ghost()).toMatchObject({ ok: true });
    state.put();
    expect(state.plan().halls[1]).toMatchObject({ x: 10, z: 4 });
    state.remove();
    expect(state.plan().halls).toHaveLength(1);
    expect(state.picked()).toBeNull();
  });

  it("ne copie ni les zones ni les bases, uniques sur la carte", async () => {
    const spot = { x: 5, z: 5 };
    await shelf.put(
      saved({
        ...planOf(hall(4, 4, 6, 6)),
        ...{ areas: [{ ...spot, rank: 0 }], bases: [{ ...spot, camp: 0 }] },
        gates: [spot],
      }),
    );
    const state = TestBed.inject(EditorState);
    await state.open("a");
    state.choose({ kind: "hall", at: 0 });
    state.copy();
    state.put();
    const { areas, bases, gates } = state.plan();
    expect([areas, bases, gates].map((all) => all!.length)).toEqual([1, 1, 2]);
  });

  it("tire un côté d'un seul geste, jusqu'au premier obstacle", async () => {
    const state = await open(hall(4, 4, 6, 6), hall(14, 4, 6, 6));
    state.choose({ kind: "hall", at: 0 });
    for (const by of [1, 2, 3, 7]) {
      state.stretch("e", by);
    }
    expect(state.hall()!.w).toBe(10);
    state.settle();
    state.undo();
    expect(state.hall()!.w).toBe(6);
    expect(state.canUndo()).toBe(false);
    // Un geste interrompu par le système, puis un geste revenu à zéro
    state.stretch("e", 3);
    state.release();
    expect(state.hall()!.w).toBe(6);
    state.stretch("e", 3);
    state.stretch("e", 0);
    state.settle();
    expect(state.canUndo()).toBe(false);
  });

  it("change un côté, puis revient dessus sans que l'ouverture se décale", async () => {
    const state = await open(hall(4, 4, 8, 6));
    state.choose({ kind: "hall", at: 0 });
    state.use("walls", "s");
    state.wall("window");
    expect(state.bays().map(({ at, kind }) => [at, kind])).toEqual([
      [0, "window"],
      [2, "wall"],
      [3, "window"],
      [5, "wall"],
      [6, "window"],
    ]);
    state.span.set({ at: 3, long: 2 });
    state.wall("wall");
    state.wall("door");
    expect(state.bays()[2]).toMatchObject({ at: 3, kind: "door" });
  });

  it("enregistre peu après le dernier geste", async () => {
    const state = await open();
    state.start(moduleOf("petite"), { x: 10, z: 10 });
    state.put();
    expect(state.saved()).toBe("no");
    await vi.advanceTimersByTimeAsync(400);
    expect((await kept()).halls).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(300);
    expect((await kept()).halls).toHaveLength(1);
    expect(state.saved()).toBe("yes");
  });

  it("enregistre aussitôt quand la page se cache", async () => {
    const state = await open();
    state.start(moduleOf("petite"), { x: 10, z: 10 });
    state.put();
    await vi.advanceTimersByTimeAsync(100);
    const hidden = vi
      .spyOn(document, "visibilityState", "get")
      .mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    hidden.mockRestore();
    await vi.advanceTimersByTimeAsync(0);
    expect((await kept()).halls).toHaveLength(1);
  });

  it("garde tout à l'écran quand l'appareil refuse, et réessaie", async () => {
    const state = await open();
    const put = vi.spyOn(shelf, "put").mockResolvedValue(false);
    state.start(moduleOf("petite"), { x: 10, z: 10 });
    state.put();
    await vi.advanceTimersByTimeAsync(700);
    expect(state.saved()).toBe("refused");
    expect(state.plan().halls).toHaveLength(1);
    put.mockRestore();
    state.remove();
    await vi.advanceTimersByTimeAsync(700);
    expect(state.saved()).toBe("yes");
  });

  it("n'ajoute plus rien à une carte pleine, mais laisse retirer", async () => {
    const state = await open(hall(4, 4, 6, 6));
    state.weighed(state.plan(), FULL);
    expect(state.room()).toBe(1);
    state.start(moduleOf("petite"), { x: 20, z: 20 });
    expect(state.held()).toBeNull();
    expect(state.notice()).toContain("pleine");
    state.choose({ kind: "hall", at: 0 });
    state.copy();
    expect(state.held()).toBeNull();
    state.remove();
    expect(state.plan().halls).toHaveLength(0);
  });

  it("renomme, sans jamais laisser la carte sans nom", async () => {
    const state = await open();
    state.rename("  Chez Max ");
    expect(state.plan().name).toBe("Chez Max");
    state.rename("   ");
    expect(state.plan().name).toBe("Chez Max");
    await vi.advanceTimersByTimeAsync(700);
    expect((await shelf.find("a"))!.name).toBe("Chez Max");
  });

  it("laisse à son auteur une carte reçue, jusqu'à la première retouche", async () => {
    const origin = { key: "k9", by: "Max", changed: false };
    await shelf.put({ ...saved(planOf(hall(4, 4, 6, 6))), origin });
    const state = TestBed.inject(EditorState);
    await state.open("a");
    await state.flush();
    expect((await shelf.find("a"))!.origin).toEqual(origin);
    state.photograph("data:image/webp;base64,AA==");
    await state.flush();
    expect((await shelf.find("a"))!.origin).toEqual(origin);
    state.choose({ kind: "hall", at: 0 });
    state.remove();
    await state.flush();
    const changed = { ...origin, changed: true };
    expect((await shelf.find("a"))!.origin).toEqual(changed);
  });

  it("revient à la version d'ouverture, et peut le défaire", async () => {
    const state = await open(hall(4, 4, 6, 6));
    state.choose({ kind: "hall", at: 0 });
    state.remove();
    state.restore();
    expect(state.plan().halls).toHaveLength(1);
    state.undo();
    expect(state.plan().halls).toHaveLength(0);
  });

  it("retrouve son historique et son étage en revenant d'une partie", async () => {
    const state = await open();
    state.start(moduleOf("petite"), { x: 10, z: 10 });
    state.put();
    state.level.set(1);
    await state.leave({ x: 3, z: 4, far: 20, yaw: 1 });
    const back = TestBed.runInInjectionContext(() => new EditorState());
    await back.open("a");
    expect([back.level(), back.view()]).toEqual([
      1,
      { x: 3, z: 4, far: 20, yaw: 1 },
    ]);
    back.undo();
    expect(back.plan().halls).toHaveLength(0);
    // (une seule fois : ouverte depuis la liste, elle repart de zéro)
    const again = TestBed.runInInjectionContext(() => new EditorState());
    await again.open("a");
    expect([again.level(), again.canUndo()]).toEqual([0, false]);
  });

  it("garde la photo prise à la main, et refait les autres", async () => {
    const [one, two, three] = ["AA", "BB", "CC"].map(
      (end) => `data:image/webp;base64,${end}`,
    ) as [string, string, string];
    const state = await open(hall(4, 4, 12, 12));
    const photo = async () => {
      await state.flush();
      return (await shelf.find("a"))!.photo;
    };
    state.photograph(one);
    expect(await photo()).toBe(one);
    state.photograph(two, true);
    expect(await photo()).toBe(two);
    state.photograph(three);
    expect(await photo()).toBe(two);
    state.photograph(three, true);
    expect(await photo()).toBe(three);
  });
});
