import { TestBed } from "@angular/core/testing";
import type { Blueprint, House } from "../../craft/blueprint";
import { HOUSES, houseOf, housed } from "../../craft/house-list";
import { FULL } from "../../craft/model";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { EditorState } from "./editor-state";
import { HouseState } from "./house-state";

const PLAN: Blueprint = {
  ...{ version: 1, name: "Le Bar", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 60, d: 60 },
};
const spec = (id: string) => houseOf(id)!;
const saloon: House = { id: "saloon", x: 20, z: 20 };

describe("les bâtiments dans l'éditeur", () => {
  const open = async (more: Partial<Blueprint> = {}) => {
    const shelf = new MemoryShelf();
    const plan = { ...PLAN, ...more };
    await shelf.put({
      ...{ id: "a", name: "Le Bar", plan, photo: "", touched: 1, before: null },
    });
    TestBed.configureTestingModule({
      providers: [
        ...[EditorState, HouseState, { provide: SHELF, useValue: shelf }],
      ],
    });
    const state = TestBed.inject(EditorState);
    await state.open("a");
    return { state, houses: TestBed.inject(HouseState) };
  };

  it("se posent, se défont et se refont", async () => {
    const { state, houses } = await open();
    const first = state.plan();
    houses.take(spec("saloon"), { x: 30, z: 30 });
    // (il se voit déjà dans la maquette, mais la carte n'a pas changé)
    expect(houses.seen()!.houses).toHaveLength(1);
    expect(state.plan()).toBe(first);
    expect(houses.put()).toBe(true);
    expect(state.plan().houses).toMatchObject([{ id: "saloon" }]);
    expect(state.picked()).toEqual({ kind: "house", at: 0 });
    expect(houses.house()).toMatchObject({ id: "saloon" });
    state.undo();
    expect(state.plan()).toBe(first);
    state.redo();
    expect(state.plan().houses).toHaveLength(1);
    state.remove();
    expect(state.plan().houses).toHaveLength(0);
    state.undo();
    expect(state.plan().houses).toHaveLength(1);
  });

  it.each(HOUSES)("$name arrive la façade au sud", async ({ id, front }) => {
    const { state, houses } = await open();
    houses.take(spec(id), { x: 30, z: 30 });
    expect(houses.word()).toBe("Façade au sud");
    houses.put();
    const [house] = state.plan().houses!;
    const doors = (one: House, side: string) =>
      housed(one).doors.filter(({ to }) => to === side).length;
    expect(doors(house!, "s")).toBe(
      doors({ ...house!, turn: undefined }, front),
    );
  });

  it("se marquent en bleu où ils tiennent, en rouge sinon, avec la raison", async () => {
    const { state, houses } = await open({ houses: [saloon] });
    houses.take(spec("forge"), { x: 50, z: 50 });
    expect(houses.marks()).toMatchObject({ ok: null });
    houses.aim(26, 26);
    expect(houses.marks()).toMatchObject({ ok: false });
    expect(houses.word()).toBe("La place est prise");
    expect(houses.seen()!.houses).toHaveLength(1);
    expect(houses.put()).toBe(false);
    expect(state.notice()).toBe("La place est prise");
    houses.aim(50, 50);
    state.climb(1);
    expect(houses.word()).toContain("rez-de-chaussée");
    houses.cancel();
    expect(houses.held()).toBeNull();
    expect(state.level()).toBe(0);
    expect(state.plan().houses).toEqual([saloon]);
  });

  it("trouvent seuls une place libre quand on les prend", async () => {
    const { houses } = await open({ houses: [saloon] });
    houses.take(spec("bank"), { x: 26, z: 26 });
    expect(houses.ready()).toBe(true);
    // (ce qu'on tient est repris là où il s'est posé)
    const { x, z, w, d } = houses.frame()!;
    expect(houses.held()!.middle).toEqual({ x: x + w / 2, z: z + d / 2 });
  });

  it("se déplacent avec leurs meubles, sans trace s'ils reviennent", async () => {
    const table = { piece: "table-jeu", x: 26, z: 25 };
    const { state, houses } = await open({ houses: [saloon], things: [table] });
    const before = state.plan();
    state.choose({ kind: "house", at: 0 });
    houses.move();
    houses.aim(40, 40);
    houses.cancel();
    expect(state.plan()).toBe(before);
    expect(state.picked()).toEqual({ kind: "house", at: 0 });
    houses.move();
    houses.aim(26.5, 26);
    expect(houses.put()).toBe(true);
    expect(state.plan()).toBe(before);
    expect(state.canUndo()).toBe(false);
    houses.move();
    houses.aim(36.5, 36);
    houses.put();
    expect(state.plan().houses).toEqual([{ ...saloon, x: 30, z: 30 }]);
    expect(state.plan().things).toMatchObject([{ x: 36, z: 35 }]);
    expect(state.picked()).toEqual({ kind: "house", at: 0 });
  });

  it("tournent sur place, et reviennent au même endroit en quatre fois", async () => {
    const { state, houses } = await open({ houses: [saloon] });
    state.choose({ kind: "house", at: 0 });
    houses.turn();
    expect(houses.held()).toBeNull();
    expect(houses.house()).toMatchObject({ turn: 1 });
    for (let k = 0; k < 3; k++) {
      houses.turn();
    }
    expect(state.plan().houses).toMatchObject([{ x: 20, z: 20 }]);
    expect(houses.house()!.turn ?? 0).toBe(0);
  });

  it("restent en main quand ils ne peuvent pas tourner sur place", async () => {
    const { state, houses } = await open({
      ground: { x: 0, z: 0, w: 60, d: 12 },
      houses: [{ id: "saloon", x: 20, z: 0 }],
    });
    state.choose({ kind: "house", at: 0 });
    houses.turn();
    expect(houses.held()).not.toBeNull();
    expect(houses.word()).toBe("Hors du terrain");
  });

  it("se copient à côté", async () => {
    const { state, houses } = await open({ houses: [saloon] });
    state.choose({ kind: "house", at: 0 });
    houses.copy();
    expect(houses.ready()).toBe(true);
    expect(state.plan().houses).toHaveLength(1);
    houses.put();
    expect(state.plan().houses).toEqual([saloon, { ...saloon, x: 33 }]);
    expect(state.picked()).toEqual({ kind: "house", at: 1 });
  });

  it("se prennent depuis l'étage, qu'on retrouve ensuite", async () => {
    const { state, houses } = await open({ houses: [saloon] });
    state.climb(1);
    state.choose({ kind: "house", at: 0 });
    houses.turn();
    expect([state.level(), houses.house()!.turn]).toEqual([1, 1]);
    houses.move();
    expect(state.level()).toBe(0);
    houses.aim(40, 40);
    houses.put();
    expect(state.level()).toBe(1);
    // (un seul étage : on redescend le voir)
    houses.take(spec("forge"), { x: 10, z: 50 });
    houses.put();
    expect(state.level()).toBe(0);
    // À l'étage au-dessus de son toit, il n'est plus choisi
    state.climb(1);
    expect(state.picked()).toBeNull();
  });

  it("ne s'ajoutent plus à une carte pleine, mais se déplacent", async () => {
    const { state, houses } = await open({ houses: [saloon] });
    state.weighed(state.plan(), FULL);
    houses.take(spec("forge"), { x: 50, z: 50 });
    expect(houses.held()).toBeNull();
    expect(state.notice()).toContain("pleine");
    state.choose({ kind: "house", at: 0 });
    houses.copy();
    expect(houses.held()).toBeNull();
    houses.move();
    expect(houses.held()).not.toBeNull();
  });

  it("disent pourquoi une carte n'en accepte pas", async () => {
    const { houses } = await open();
    expect(houses.off()).toBe("");
    TestBed.resetTestingModule();
    const { houses: none } = await open({ ground: undefined });
    expect(none.off()).toContain("terrain");
  });

  describe("se démontent", () => {
    const chosen = async (more: Partial<Blueprint> = {}) => {
      const got = await open({ houses: [saloon], ...more });
      got.state.choose({ kind: "house", at: 0 });
      return got;
    };
    /** La maquette a dessiné ce qu'on regarde */
    const drawn = (
      { state, houses }: Awaited<ReturnType<typeof open>>,
      weight = 1000,
    ) => state.weighed(houses.seen()!, weight);

    it("d'abord pour voir, puis pour de bon, en une étape", async () => {
      const got = await chosen({ things: [{ piece: "chaise", x: 24, z: 26 }] });
      const { state, houses } = got;
      const first = state.plan();
      houses.dismantle();
      // (la maquette le montre déjà, mais la carte n'a pas changé)
      expect(houses.seen()!.houses ?? []).toHaveLength(0);
      expect(houses.seen()!.halls.length).toBeGreaterThan(1);
      expect(houses.apart()).toMatchObject({ lost: 0 });
      expect(houses.apart()!.changes.length).toBeGreaterThan(0);
      expect(state.plan()).toBe(first);
      expect(state.canUndo()).toBe(false);
      drawn(got);
      expect(houses.put()).toBe(true);
      expect(houses.apart()).toBeNull();
      expect(houses.seen()).toBeNull();
      expect(state.plan().halls.length).toBeGreaterThan(1);
      expect(state.picked()?.kind).toBe("hall");
      state.undo();
      expect(state.plan()).toBe(first);
      expect(state.picked()).toEqual({ kind: "house", at: 0 });
      expect(state.canUndo()).toBe(false);
      state.redo();
      expect(state.plan().halls.length).toBeGreaterThan(1);
    });

    it("se laissent entiers si l'on renonce, ou si l'on choisit autre chose", async () => {
      const { state, houses } = await chosen();
      const first = state.plan();
      houses.dismantle();
      houses.cancel();
      expect(houses.apart()).toBeNull();
      expect(state.plan()).toBe(first);
      expect(state.picked()).toEqual({ kind: "house", at: 0 });
      houses.dismantle();
      state.choose(null);
      expect(houses.apart()).toBeNull();
      expect(houses.seen()).toBeNull();
      expect(houses.put()).toBe(false);
      // (et cela ne revient pas en le choisissant encore)
      state.choose({ kind: "house", at: 0 });
      expect(houses.apart()).toBeNull();
    });

    it("ne tournent ni ne se déplacent pendant ce temps", async () => {
      const { state, houses } = await chosen();
      const first = state.plan();
      houses.dismantle();
      houses.turn();
      houses.move();
      houses.copy();
      expect(houses.held()).toBeNull();
      expect(state.plan()).toBe(first);
      expect(houses.apart()).not.toBeNull();
    });

    it("attendent d'être pesés, et disent s'ils ne tiennent pas dans la jauge", async () => {
      const got = await chosen();
      const { state, houses } = got;
      const first = state.plan();
      houses.dismantle();
      expect(houses.fits()).toBe(false);
      expect(houses.put()).toBe(false);
      drawn(got, 1.12 * FULL);
      expect(houses.fits()).toBe(false);
      expect(houses.why()).toContain("112 %");
      expect(houses.put()).toBe(false);
      expect(state.notice()).toContain("112 %");
      expect(state.plan()).toBe(first);
      expect(houses.apart()).not.toBeNull();
      // (à ras bord, cela passe encore)
      drawn(got, FULL);
      expect(houses.why()).toBe("");
      expect(houses.put()).toBe(true);
    });

    it("disent pourquoi ils ne peuvent pas, et ne font rien", async () => {
      const halls = Array.from({ length: 198 }, (_, k) => ({
        ...{ x: 4 * (k % 20), z: 36 + 4 * Math.floor(k / 20) },
        ...{ w: 4, d: 4, dress: "saloon" },
      }));
      const { state, houses } = await chosen({
        ...{ halls, ground: { x: 0, z: 0, w: 80, d: 80 } },
      });
      houses.dismantle();
      expect(houses.apart()).toBeNull();
      expect(houses.seen()).toBeNull();
      expect(state.notice()).toContain("trop de salles");
    });
  });
});
