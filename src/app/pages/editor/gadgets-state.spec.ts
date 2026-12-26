import { TestBed } from "@angular/core/testing";
import type { Blueprint, GadgetKind } from "../../craft/blueprint";
import { RESSORTS } from "../../craft/sample-works";
import { MemoryShelf, SHELF } from "../../game/map-shelf";
import { EditorState } from "./editor-state";
import { GadgetsState, type Mark } from "./gadgets-state";

const PLAN: Blueprint = {
  ...{ version: 1, name: "Le Bar", spawns: [], arms: [] },
  halls: [
    {
      ...{ x: 4, z: 4, w: 10, d: 8, dress: "saloon", top: "terrace" },
      walls: { s: "door" },
    },
  ],
  ground: { x: 0, z: 0, w: 40, d: 40 },
  things: [
    { piece: "lanterne", x: 6, z: 7, y: 2.6 },
    { piece: "lanterne", x: 12, z: 7, y: 2.6 },
  ],
};

describe("les mécanismes dans l'éditeur", () => {
  const open = async (plan: Blueprint = PLAN) => {
    const shelf = new MemoryShelf();
    await shelf.put({
      ...{ id: "a", name: "Le Bar", plan, photo: "", touched: 1, before: null },
    });
    TestBed.configureTestingModule({
      providers: [
        ...[EditorState, GadgetsState, { provide: SHELF, useValue: shelf }],
      ],
    });
    const state = TestBed.inject(EditorState);
    await state.open("a");
    const works = TestBed.inject(GadgetsState);
    const put = (kind: GadgetKind, x: number, z: number) => {
      works.take(kind);
      works.put({ x, z });
    };
    /** Le repère de cette sorte, ou de cette arrivée */
    const mark = (kind: Mark["kind"], tip = "start") =>
      works.marks().find((one) => one.kind === kind && one.tip === tip)!;
    return { state, works, put, mark };
  };

  it("en pose un, et le choisit ; reprendre la même pièce la lâche", async () => {
    const { state, works, put } = await open();
    put("plate", 8, 8);
    expect(state.plan().gadgets).toMatchObject([{ kind: "plate", x: 8, z: 8 }]);
    expect(state.picked()).toEqual({ kind: "gadget", at: 0 });
    expect(works.brush()).toBeNull();
    expect(works.text()).toContain("rien");
    works.take("spring");
    expect(state.picked()).toBeNull();
    works.take("spring");
    expect(works.brush()).toBeNull();
    state.undo();
    expect(state.plan().gadgets).toBeUndefined();
  });

  it("dit pourquoi il ne se pose pas là, et garde la pièce en main", async () => {
    const { state, works, put } = await open();
    put("button", 9, 8);
    expect(state.notice()).toBe("Il faut un mur");
    put("door", 30, 30);
    expect(state.notice()).toBe("Il faut une porte ou une arche");
    expect(works.brush()).toBe("door");
    expect(state.plan().gadgets).toBeUndefined();
  });

  it("relie d'un toucher, et l'enlève d'un autre", async () => {
    const { state, works, put, mark } = await open();
    put("door", 9, 12);
    put("button", 6, 5);
    // Le bouton choisi, la porte et les lampes de la salle s'éclairent
    expect(mark("door").linked).toBe(false);
    expect(works.marks().filter(({ kind }) => kind === "lamp")).toHaveLength(1);
    works.tap(mark("door"));
    works.tap(mark("lamp"));
    expect(state.plan().wires).toEqual([
      { from: 2, to: 1 },
      { from: 2, lamps: 1 },
    ]);
    expect(works.text()).toBe("Ouvre 1 porte, éteint 2 lampes");
    expect(works.threads()).toHaveLength(2);
    expect(mark("lamp").linked).toBe(true);
    // (le bouton reste choisi, on peut continuer)
    expect(state.picked()).toEqual({ kind: "gadget", at: 1 });
    works.tap(mark("lamp"));
    expect(works.text()).toBe("Ouvre 1 porte");
    expect(state.plan().things!.every(({ circuit }) => !circuit)).toBe(true);
    state.undo();
    state.undo();
    expect(state.plan().wires).toHaveLength(1);
    state.redo();
    expect(state.plan().wires).toHaveLength(2);
    // Sans déclencheur choisi, un toucher choisit
    state.choose(null);
    works.tap(mark("door"));
    expect(state.picked()).toEqual({ kind: "gadget", at: 0 });
    expect(works.text()).toBe("Commandée par 1 déclencheur");
  });

  it("passe d'une cible à l'autre, et relie celle qu'il montre", async () => {
    const { state, works, put } = await open();
    put("door", 9, 12);
    put("spring", 30, 30);
    put("button", 6, 5);
    expect(works.aimed()).toBeNull();
    works.linking.set(true);
    const seen = [0, 1, 2].map(() => {
      const { kind } = works.aimed()!;
      works.next(1);
      return kind;
    });
    expect([...seen].sort()).toEqual(["door", "lamp", "spring"]);
    // (elles se suivent en boucle)
    expect(works.aimed()!.kind).toBe(seen[0]);
    works.next(-1);
    expect(works.aimed()!.kind).toBe(seen[2]);
    works.toggle();
    expect(state.plan().wires).toHaveLength(1);
    expect(works.aimed()).toMatchObject({ kind: seen[2], linked: true });
    state.choose(null);
    expect(works.linking()).toBe(false);
  });

  it("traîne l'arrivée à un autre étage, et la refuse à travers un mur", async () => {
    const { state, works, put, mark } = await open();
    put("spring", 20, 8);
    expect(works.tracks()).toHaveLength(1);
    works.move(mark("spring", "end"), { x: 9, z: 8 });
    expect(mark("spring", "end")).toMatchObject({ x: 9, z: 8, ok: false });
    expect(works.tracks()[0]!.ok).toBe(false);
    expect(works.word()).toBe("Quelque chose gêne le vol");
    works.drop();
    expect(state.plan().gadgets![0]!.end).toEqual({ x: 20, z: 2 });
    works.move(mark("spring", "end"), { x: 11, z: 8 });
    state.climb(1);
    expect(works.word()).toBe("");
    works.drop();
    expect(state.plan().gadgets![0]!.end).toEqual({ x: 11, z: 8, level: 1 });
    // On reste à l'étage de l'arrivée, le tremplin toujours choisi
    expect(state.level()).toBe(1);
    expect(state.picked()).toEqual({ kind: "gadget", at: 0 });
    state.climb(-1);
    expect(state.picked()).toEqual({ kind: "gadget", at: 0 });
  });

  it("montre d'un autre étage ce qui est au bout d'un fil", async () => {
    const { state, works } = await open(RESSORTS);
    const here = () => works.marks().filter(({ here }) => here).length;
    expect(here()).toBe(works.marks().length - 3);
    // (la plateforme, le tremplin et le téléporteur arrivent sur le toit)
    expect(works.tracks()).toHaveLength(4);
    expect(works.marks().every(({ ok }) => ok)).toBe(true);
    expect(works.threads().every(({ far }) => !far)).toBe(true);
    state.climb(1);
    expect(here()).toBe(3);
    expect(works.marks()).toHaveLength(6);
  });

  it("tourne la sortie d'un téléporteur, et retire ses fils avec un mécanisme", async () => {
    const { state, works, put, mark } = await open();
    put("portal", 30, 30);
    const [{ to, end }] = state.plan().gadgets! as [
      NonNullable<Blueprint["gadgets"]>[number],
    ];
    works.tap(mark("portal", "end"));
    works.turn();
    expect(state.plan().gadgets![0]!.to).toBe(to);
    expect(state.plan().gadgets![0]!.end!.to).not.toBe(end!.to);
    // (l'autre bout reste choisi)
    expect(works.tip()).toBe("end");
    put("plate", 20, 20);
    works.tap(mark("portal"));
    expect(state.plan().wires).toHaveLength(1);
    state.choose({ kind: "gadget", at: 0 });
    state.remove();
    expect(state.plan().gadgets).toHaveLength(1);
    expect(state.plan().wires).toEqual([]);
  });

  it("copie une salle équipée, et la défait d'un coup", async () => {
    const { state } = await open(RESSORTS);
    const before = state.plan();
    state.choose({ kind: "hall", at: 1 });
    state.copy();
    state.cancel();
    expect(state.plan()).toBe(before);
    state.choose({ kind: "hall", at: 0 });
    state.move();
    state.aim(8, 15);
    // (le tremplin et la dalle restent dehors : la salle les couvrirait, c'est permis)
    state.put();
    expect(state.plan().gadgets).toHaveLength(20);
    expect(state.plan().wires).toHaveLength(9);
    state.undo();
    expect(state.plan()).toBe(before);
  });

  it("donne à une lampe de plus le circuit de sa salle", async () => {
    const { state, works, put, mark } = await open();
    put("button", 6, 5);
    works.tap(mark("lamp"));
    const plan = state.plan();
    state.commit({
      plan: {
        ...plan,
        things: [...plan.things!, { piece: "lanterne", x: 9, z: 9, y: 2.6 }],
      },
      picked: null,
    });
    expect(state.plan().things!.map(({ circuit }) => circuit)).toEqual([
      ...[1, 1, 1],
    ]);
  });

  it("relie un ordinateur à ses caméras seulement, et le dit", async () => {
    const { works, put, mark, state } = await open();
    put("computer", 8, 4.6);
    expect(works.source()?.kind).toBe("computer");
    expect(works.text()).toBe("Aucune caméra sur la carte");
    put("camera", 4.5, 9);
    put("plate", 20, 20);
    state.choose({ kind: "gadget", at: 0 });
    expect(works.text()).toBe("Sans fil : montre 1 caméra");
    // (ni la dalle, ni les lampes de la salle)
    expect(works.targets().map(({ kind }) => kind)).toEqual(["camera"]);
    expect(mark("lamp")).toBeUndefined();
    works.tap(mark("camera"));
    expect(state.plan().wires).toEqual([{ from: 1, to: 2 }]);
    expect(works.text()).toBe("Montre 1 caméra");
    state.choose({ kind: "gadget", at: 1 });
    expect(works.text()).toBe("Visible sur 1 ordinateur");
    // Une dalle ne commande pas une caméra
    state.choose({ kind: "gadget", at: 2 });
    expect(mark("camera").linked).toBeNull();
    expect(mark("lamp").linked).toBe(false);
  });

  it("montre la pièce d'un plafond piégé, choisi ou survolé", async () => {
    const { works, put, mark, state } = await open();
    put("ceiling", 8, 4.6);
    expect(state.notice()).toBe("");
    expect(works.zones()[0]!.corners).toEqual([
      ...[
        { x: 4, y: 0, z: 4 },
        { x: 14, y: 0, z: 4 },
      ],
      ...[
        { x: 14, y: 0, z: 12 },
        { x: 4, y: 0, z: 12 },
      ],
    ]);
    state.choose(null);
    expect(works.zones()).toEqual([]);
    works.hovered.set(mark("ceiling").key);
    expect(works.zones()).toHaveLength(1);
    put("ceiling", 8, 4.6);
    expect(state.notice()).toBe("Un seul exemplaire par carte");
  });

  it("dit vers où tire la tourelle, et la tourne", async () => {
    const { works, put, state } = await open();
    put("turret", 24, 24);
    const way = () => {
      const [from, to] = works.way()!;
      return [to.x - from.x, to.z - from.z].map(Math.round);
    };
    expect(state.plan().gadgets![0]!.to).toBe("n");
    expect(way()).toEqual([0, -2]);
    works.turn();
    expect(state.plan().gadgets![0]!.to).toBe("e");
    expect(way()[0]).toBeGreaterThan(1);
  });
});
