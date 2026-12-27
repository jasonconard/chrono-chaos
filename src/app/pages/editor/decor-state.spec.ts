import { TestBed } from "@angular/core/testing";
import type { Blueprint } from "../../craft/blueprint";
import { HOUSES } from "../../craft/house-list";
import { addHouse } from "../../craft/houses";
import { objectOf } from "../../craft/objects";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { DecorState } from "./decor-state";
import { EditorState } from "./editor-state";

const PLAN: Blueprint = {
  ...{ version: 1, name: "Le Bar", spawns: [], arms: [] },
  halls: [{ x: 4, z: 4, w: 16, d: 12, dress: "saloon" }],
  ground: { x: 0, z: 0, w: 40, d: 40 },
};
const table = { piece: "table-jeu", x: 12, z: 10 };

describe("les objets dans l'éditeur", () => {
  const open = async (more: Partial<Blueprint> = {}) => {
    const shelf = new MemoryShelf();
    const plan = { ...PLAN, ...more };
    await shelf.put({
      ...{ id: "a", name: "Le Bar", plan, photo: "", touched: 1, before: null },
    });
    TestBed.configureTestingModule({
      providers: [
        ...[EditorState, DecorState, { provide: SHELF, useValue: shelf }],
      ],
    });
    const state = TestBed.inject(EditorState);
    await state.open("a");
    return { state, decor: TestBed.inject(DecorState) };
  };
  const spec = (id: string) => objectOf(id)!;
  const pieces = (state: EditorState) =>
    (state.plan().things ?? []).map(({ piece }) => piece);

  it("n'écrit rien dans la carte tant qu'on n'a pas posé", async () => {
    const { state, decor } = await open();
    decor.take(spec("table-jeu"), { x: 12, z: 10 });
    expect(decor.drawn()).toMatchObject([{ piece: "table-jeu" }]);
    expect(decor.marks()).toMatchObject({ ok: true });
    expect(pieces(state)).toEqual([]);
    decor.cancel();
    expect(decor.drawn()).toEqual([]);
    decor.take(spec("table-jeu"), { x: 12, z: 10 });
    expect(decor.put()).toBe(true);
    expect(pieces(state)).toEqual(["table-jeu"]);
    state.undo();
    expect(pieces(state)).toEqual([]);
  });

  it("ne pose rien hors de la carte, et dit pourquoi", async () => {
    const { state, decor } = await open();
    decor.take(spec("table-jeu"), { x: -8, z: 10 });
    expect(decor.word()).toContain("sol");
    expect(decor.put()).toBe(false);
    expect(state.notice()).toContain("sol");
    expect(decor.carried()).not.toBeNull();
  });

  it("repose à sa place l'objet qu'on déplaçait, son étage avec", async () => {
    const { state, decor } = await open({ things: [table] });
    state.choose({ kind: "thing", at: 0 });
    decor.lift();
    decor.aim(8, 8);
    state.climb(1);
    decor.cancel();
    expect(state.level()).toBe(0);
    expect(state.picked()).toEqual({ kind: "thing", at: 0 });
    expect(state.plan().things).toEqual([table]);
  });

  it("laisse chaque meuble d'un bâtiment du jeu revenir pile à sa place", async () => {
    const { state, decor } = await open();
    const stuck = HOUSES.flatMap(({ id, w, d }) => {
      const empty = { ...PLAN, halls: [], things: [] };
      const [x, z] = [Math.floor(20 - w / 2), Math.floor(20 - d / 2)];
      const plan = addHouse(empty, { id, x, z });
      state.commit({ plan, picked: null });
      return (plan.things ?? []).flatMap((thing, at) => {
        state.level.set(thing.level ?? 0);
        state.choose({ kind: "thing", at });
        decor.lift();
        decor.aim(thing.x + 0.1, thing.z);
        const { refused } = decor.landed()!;
        decor.cancel();
        return refused ? [`${id} ${thing.piece} : ${refused}`] : [];
      });
    });
    expect(stuck).toEqual([]);
  }, 60_000);

  it("ne revient pas à sa place si on l'emmène plus loin", async () => {
    const { state, decor } = await open({ things: [table] });
    state.choose({ kind: "thing", at: 0 });
    decor.lift();
    decor.aim(-8, 10);
    expect(decor.landed()!.refused).toBe("outside");
  });

  it("déplace l'objet choisi, qui le reste", async () => {
    const { state, decor } = await open({ things: [table] });
    state.choose({ kind: "thing", at: 0 });
    decor.lift();
    decor.aim(8, 8);
    expect(decor.put()).toBe(true);
    const [moved] = state.plan().things!;
    expect(Math.hypot(moved!.x - 8, moved!.z - 8)).toBeLessThan(1);
    expect(state.picked()).toEqual({ kind: "thing", at: 0 });
  });

  it("tourne d'un quart un solide, d'un huitième le reste", async () => {
    const { state, decor } = await open({
      things: [table, { piece: "crachoir", x: 7, z: 7 }],
    });
    state.choose({ kind: "thing", at: 0 });
    decor.turn();
    expect(state.plan().things![0]!.turn).toBe(90);
    state.choose({ kind: "thing", at: 1 });
    decor.turn();
    expect(state.plan().things![1]!.turn).toBe(45);
  });

  it("monte un objet jusqu'au plafond, jamais sous le sol, en un seul pas", async () => {
    const { state, decor } = await open({ things: [table] });
    state.choose({ kind: "thing", at: 0 });
    for (let k = 0; k < 60; k++) {
      decor.raise(0.1);
    }
    const { y = 0 } = state.plan().things![0]!;
    expect(y + spec("table-jeu").box[4]).toBeCloseTo(3.4, 1);
    state.undo();
    expect(state.plan().things).toEqual([table]);
    state.choose({ kind: "thing", at: 0 });
    decor.raise(-0.1);
    expect(state.plan().things![0]!.y).toBeUndefined();
  });

  it("garde la hauteur réglée à la main, en le déplaçant ou en le copiant", async () => {
    const { state, decor } = await open();
    decor.take(spec("cible"), { x: 8, z: 4.4 });
    expect(decor.put()).toBe(true);
    state.choose({ kind: "thing", at: 0 });
    decor.raise(-0.5);
    const { y } = state.plan().things![0]!;
    decor.lift();
    decor.aim(15, 4.4);
    expect(decor.put()).toBe(true);
    expect(state.plan().things![0]!.x).toBeCloseTo(15, 0);
    expect(state.plan().things![0]!.y).toBeCloseTo(y!, 2);
    decor.copy();
    expect(decor.drawn()[0]!.y).toBeCloseTo(y!, 2);
  });

  it("vise le dessus d'un meuble pour ce qui s'y pose, le sol pour le reste", async () => {
    const { decor } = await open({ things: [table] });
    // (l'œil au sud, en haut : le même rayon touche le sol bien plus loin)
    const [from, on] = [[12, 12, 22] as const, [12.2, 0.9, 10.1] as const];
    const way = on.map((v, k) => v - from[k]!) as [number, number, number];
    decor.take(spec("bougie"), { x: 8, z: 8 });
    const spot = decor.over({ from, way })!;
    expect(spot.x).toBeCloseTo(12.2);
    expect(spot.z).toBeCloseTo(10.1);
    decor.aim(spot.x, spot.z);
    expect(decor.word()).toBe("Posé dessus");
    decor.cancel();
    decor.take(spec("tonneau"), { x: 8, z: 8 });
    expect(decor.over({ from, way })).toBeNull();
    decor.cancel();
    expect(decor.over({ from, way })).toBeNull();
  });

  it("copie à côté, sans toucher l'original", async () => {
    const { state, decor } = await open({ things: [table] });
    state.choose({ kind: "thing", at: 0 });
    decor.copy();
    expect(decor.landed()!.refused).toBeNull();
    decor.put();
    const [first, second] = state.plan().things!;
    expect(first).toEqual(table);
    expect(second!.piece).toBe("table-jeu");
    const far = Math.hypot(second!.x - table.x, second!.z - table.z);
    expect(far).toBeGreaterThan(1);
  });

  it("remplace un objet par un autre, au même endroit", async () => {
    const { state, decor } = await open({ things: [table] });
    state.choose({ kind: "thing", at: 0 });
    decor.swapping.set(true);
    decor.take(spec("table-tonneau"), { x: 0, z: 0 });
    const [now] = state.plan().things!;
    expect(now).toMatchObject({ piece: "table-tonneau" });
    expect(Math.hypot(now!.x - 12, now!.z - 10)).toBeLessThan(0.6);
    expect(decor.swapping()).toBe(false);
  });

  it("refuse une personne de trop, mais la laisse en remplacer une autre", async () => {
    const things = Array.from({ length: 8 }, (_, i) => ({
      ...{ piece: "vie/lucienne", x: 22 + 2 * i, z: 30 },
    }));
    const { state, decor } = await open({ things });
    decor.take(spec("vie/johnny"), { x: 30, z: 35 });
    expect(decor.word()).toBe("Il n’en faut pas plus");
    expect(decor.put()).toBe(false);
    decor.cancel();
    decor.take(spec("vie/poule"), { x: 30, z: 35 });
    expect(decor.put()).toBe(true);
    state.choose({ kind: "thing", at: 0 });
    decor.swapping.set(true);
    decor.take(spec("vie/johnny"), { x: 0, z: 0 });
    expect(pieces(state)[0]).toBe("vie/johnny");
    expect(pieces(state)).toHaveLength(9);
  });

  it("meuble une salle sans y mettre ni en ôter de figurant", async () => {
    const things = [
      { piece: "vie/lucienne", x: 8, z: 8 },
      { piece: "vie/chat", x: 14, z: 8 },
    ];
    const { state, decor } = await open({ things });
    state.choose({ kind: "hall", at: 0 });
    for (let i = 0; i < 4; i++) {
      decor.furnish();
      const alive = pieces(state).filter((piece) => piece.startsWith("vie/"));
      expect(alive).toEqual(["vie/lucienne", "vie/chat"]);
    }
  });

  it("essaie un autre arrangement à chaque appui, sans les empiler", async () => {
    const { state, decor } = await open();
    state.choose({ kind: "hall", at: 0 });
    decor.furnish();
    const first = state.plan().things!;
    decor.furnish();
    const second = state.plan().things!;
    expect(second).not.toEqual(first);
    expect(second.length).toBeLessThan(first.length * 2 + 1);
    state.undo();
    expect(state.plan().things ?? []).toEqual([]);
  });

  const post = { piece: "pancarte", x: 12, z: 10, text: "Bar" };
  const texts = (state: EditorState) =>
    (state.plan().things ?? []).map(({ text }) => text);

  it("demande quoi écrire sur une pancarte qu'on vient de poser", async () => {
    const { state, decor } = await open();
    decor.take(spec("pancarte"), { x: 12, z: 10 });
    expect(decor.writing()).toBe(false);
    expect(decor.put()).toBe(true);
    expect(decor.writing()).toBe(true);
    expect(decor.thing()).toMatchObject({ piece: "pancarte" });
    decor.write("  Chez\nMax ");
    expect(decor.writing()).toBe(false);
    expect(texts(state)).toEqual(["Chez Max"]);
    // (on revient à la pancarte vierge, puis à la carte sans elle)
    state.undo();
    expect(texts(state)).toEqual([undefined]);
    state.undo();
    expect(texts(state)).toEqual([]);
  });

  it("ne demande rien pour un autre objet, ni pour une pancarte déplacée", async () => {
    const { state, decor } = await open({ things: [post] });
    decor.take(spec("table-jeu"), { x: 8, z: 10 });
    expect(decor.put()).toBe(true);
    expect(decor.writing()).toBe(false);
    state.choose({ kind: "thing", at: 0 });
    decor.lift();
    decor.aim(14, 12);
    // (le texte se voit pendant qu'on la tient)
    expect(decor.drawn()).toMatchObject([{ text: "Bar" }]);
    expect(decor.put()).toBe(true);
    expect(decor.writing()).toBe(false);
    expect(texts(state)[0]).toBe("Bar");
  });

  it("copie une pancarte avec son texte, et laisse le changer", async () => {
    const { state, decor } = await open({ things: [post] });
    state.choose({ kind: "thing", at: 0 });
    decor.copy();
    expect(decor.drawn()).toMatchObject([{ text: "Bar" }]);
    expect(decor.put()).toBe(true);
    expect(texts(state)).toEqual(["Bar", "Bar"]);
    expect(decor.writing()).toBe(false);
    state.choose({ kind: "thing", at: 1 });
    decor.compose();
    expect(decor.writing()).toBe(true);
    decor.write("Hôtel");
    expect(texts(state)).toEqual(["Bar", "Hôtel"]);
    // (fermer sans rien changer n'ajoute rien à défaire)
    decor.compose();
    decor.write("Hôtel");
    state.undo();
    expect(texts(state)).toEqual(["Bar", "Bar"]);
  });

  it("prévient quand la carte a déjà toutes les pancartes écrites qu'elle peut montrer", async () => {
    const many = Array.from({ length: 24 }, (_, k) => ({
      ...{ ...post, x: 6 + (k % 12), z: 6 + 3 * Math.floor(k / 12) },
    }));
    const blank = { piece: "pancarte", x: 12, z: 14 };
    const { state, decor } = await open({ things: [...many, blank] });
    state.choose({ kind: "thing", at: 24 });
    decor.compose();
    decor.write("De trop");
    expect(state.notice()).toContain("24");
    expect(texts(state)[24]).toBeUndefined();
  });
});
