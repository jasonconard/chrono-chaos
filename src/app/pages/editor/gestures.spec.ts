import { Gestures, type Moves, type PointerLike } from "./gestures";

/** Note ce que les gestes demandent, arrondi ; `holds` : quelque chose se laisse traîner */
function start(holds = false) {
  const calls: [string, ...number[]][] = [];
  const note =
    (name: string) =>
    (...args: (number | boolean | undefined)[]) =>
      void calls.push([
        name,
        ...args.map((v) => Math.round(Number(v) * 100) / 100),
      ]);
  const moves: Moves = {
    ...{ tap: note("tap"), drag: note("drag"), drop: note("drop") },
    ...{ hover: note("hover"), pan: note("pan"), zoom: note("zoom") },
    turn: note("turn"),
    grab: (x, y) => {
      note("grab")(x, y);
      return holds;
    },
  };
  return { calls, names: () => calls.map(([name]) => name), on: gestures() };

  function gestures() {
    const one = new Gestures(moves);
    let time = 0;
    const event = (
      x: number,
      y: number,
      more: Partial<PointerLike> = {},
    ): PointerLike => ({
      ...{ pointerId: 1, pointerType: "touch", button: 0 },
      ...{ offsetX: x, offsetY: y, timeStamp: (time += 16) },
      ...more,
    });
    return {
      down: (x: number, y: number, more?: Partial<PointerLike>) =>
        one.down(event(x, y, more)),
      move: (x: number, y: number, more?: Partial<PointerLike>) =>
        one.move(event(x, y, more)),
      up: (x: number, y: number, more?: Partial<PointerLike>) =>
        one.up(event(x, y, more)),
      cancel: () => one.cancel(),
      wheel: (delta: number, x?: number, y?: number) => one.wheel(delta, x, y),
      wait: (ms: number) => (time += ms),
    };
  }
}
const second = { pointerId: 2 };
const mouse = { pointerType: "mouse" };

describe("les gestes sur la maquette", () => {
  it("un toucher bref choisit, et ne fait rien d'autre", () => {
    const { calls, on } = start(true);
    on.down(100, 80);
    on.move(104, 83);
    on.up(104, 83);
    expect(calls).toEqual([["tap", 104, 83]]);
  });

  it("un appui long, ou qui bouge, n'est pas un toucher", () => {
    const { calls, names, on } = start();
    on.down(100, 80);
    on.wait(400);
    on.up(100, 80);
    expect(calls).toEqual([]);
    on.down(100, 80);
    on.move(112, 80);
    on.move(101, 80);
    on.up(101, 80);
    expect(names()).not.toContain("tap");
  });

  it("un doigt déplace la vue, sans perdre les premiers pixels", () => {
    const { calls, on } = start();
    on.down(100, 80);
    on.move(105, 80);
    on.move(110, 86);
    on.move(130, 86);
    on.up(130, 86);
    expect(calls).toEqual([
      ["grab", 100, 80],
      ["pan", 10, 6, 110, 86],
      ["pan", 20, 0, 130, 86],
    ]);
  });

  it("traîne ce qui se laisse prendre, puis le pose", () => {
    const { calls, on } = start(true);
    on.down(100, 80);
    on.move(120, 80);
    on.move(150, 90);
    on.up(150, 90);
    expect(calls).toEqual([
      ["grab", 100, 80],
      ["drag", 120, 80],
      ["drag", 150, 90],
      ["drop", 1],
    ]);
  });

  it("deux doigts pincent, tournent et déplacent autour de leur milieu", () => {
    const { calls, on } = start();
    on.down(100, 100);
    on.down(200, 100, second);
    on.move(300, 100, second);
    expect(calls).toEqual([
      ["pan", 50, 0, 200, 100],
      ["zoom", 2, 200, 100],
    ]);
    calls.length = 0;
    // Un quart de tour vers la droite, moins ce qu'il faut pour ne pas tourner sans vouloir
    on.move(100, 300, second);
    expect(calls.map(([name]) => name)).toEqual(["pan", "turn"]);
    expect(calls[1]![1]).toBeCloseTo(Math.PI / 2 - 0.1, 1);
    calls.length = 0;
    on.move(80, 300, second);
    expect(calls.map(([name]) => name)).toContain("turn");
  });

  it("un pincement un peu de travers ne tourne pas la vue", () => {
    const { names, on } = start();
    on.down(100, 100);
    on.down(200, 100, second);
    on.move(240, 108, second);
    expect(names()).toEqual(["pan", "zoom"]);
  });

  it("un second doigt remet en place ce qu'on traînait", () => {
    const { calls, on } = start(true);
    on.down(100, 80);
    on.move(150, 80);
    calls.length = 0;
    on.down(300, 80, second);
    // (0 : ce geste n'a pas eu lieu)
    expect(calls).toEqual([
      ["drag", 100, 80],
      ["drop", 0],
    ]);
    calls.length = 0;
    // Plus rien ne se traîne ni ne se choisit, même quand un doigt se lève
    on.move(320, 80, second);
    on.up(320, 80, second);
    on.move(170, 80);
    on.up(170, 80);
    expect(calls.at(-1)).toEqual(["pan", 20, 0, 170, 80]);
    expect(calls.map(([name]) => name)).not.toContain("drag");
    expect(calls.map(([name]) => name)).not.toContain("drop");
    expect(calls.map(([name]) => name)).not.toContain("tap");
  });

  it("deux doigts posés et levés tout de suite ne choisissent rien", () => {
    const { calls, on } = start();
    on.down(100, 100);
    on.down(200, 100, second);
    on.up(200, 100, second);
    on.up(100, 100);
    expect(calls).toEqual([]);
  });

  it("un troisième doigt ne change rien", () => {
    const { calls, on } = start();
    on.down(100, 100);
    on.down(200, 100, second);
    on.down(400, 300, { pointerId: 3 });
    on.move(500, 300, { pointerId: 3 });
    on.up(500, 300, { pointerId: 3 });
    expect(calls).toEqual([]);
    on.move(300, 100, second);
    expect(calls.map(([name]) => name)).toEqual(["pan", "zoom"]);
  });

  it("annulé par le système, remet la salle où elle était", () => {
    const { calls, on } = start(true);
    on.down(100, 80);
    on.move(150, 80);
    calls.length = 0;
    on.cancel();
    // (0 : ce geste n'a pas eu lieu)
    expect(calls).toEqual([
      ["drag", 100, 80],
      ["drop", 0],
    ]);
    calls.length = 0;
    // Le doigt encore posé ne compte plus ; le suivant, si
    on.move(180, 80);
    on.up(180, 80);
    expect(calls).toEqual([]);
    on.down(10, 10);
    on.up(10, 10);
    expect(calls).toEqual([["tap", 10, 10]]);
  });

  it("la souris montre, tourne au clic droit et zoome à la molette", () => {
    const { calls, on } = start();
    on.move(50, 60, mouse);
    on.wheel(-100);
    expect(calls).toEqual([
      ["hover", 50, 60],
      ["zoom", 1.16, 50, 60],
    ]);
    calls.length = 0;
    // (sur un médaillon, la maquette n'a pas vu passer la souris)
    on.wheel(-100, 80, 90);
    expect(calls).toEqual([["zoom", 1.16, 80, 90]]);
    calls.length = 0;
    on.down(50, 60, { ...mouse, button: 2 });
    on.move(150, 60, mouse);
    on.up(150, 60, { ...mouse, button: 2 });
    expect(calls).toEqual([["turn", -0.8]]);
    calls.length = 0;
    on.down(50, 60, mouse);
    on.up(50, 60, mouse);
    expect(calls).toEqual([["tap", 50, 60]]);
    // Un doigt ne survole rien
    calls.length = 0;
    on.move(50, 60);
    expect(calls).toEqual([]);
  });
});
