import { castRay } from "../sim/ray";
import { ROOM } from "../sim/room";
import { createWorld, hurt, type WorldEvent } from "../sim/world";
import {
  DEATH,
  type DeathScene,
  DeathShow,
  type Fate,
  castDeath,
  fateOf,
} from "./death-show";
import { Trail } from "./trail";

const usual: Fate = {
  ...{ headless: false, fell: false, wet: false, blown: false, spent: false },
  ...{ gore: false, body: true, sky: true, calm: false },
};
/** Toutes celles que le hasard peut donner */
const pool = (fate: Partial<Fate>, last: DeathScene | null = null) =>
  new Set(
    Array.from({ length: 60 }, (_, i) =>
      castDeath({ ...usual, ...fate }, last, () => i / 60),
    ),
  );

const setup = () => {
  const world = createWorld(ROOM, { bots: ["rosa"] });
  const { me } = world;
  Object.assign(me.body, { x: 0, y: 0, z: 0, yaw: 0 });
  const from = { x: 0, y: 1.6, z: 0, yaw: 0, pitch: 0 };
  return { world, me, from, trail: new Trail() };
};

describe("le choix de sa mort", () => {
  it("tire au hasard, sans sang hors du mode gore", () => {
    expect([...pool({})].sort()).toEqual(
      ["eyes", "rewind", "soul", "third", "tv"].sort(),
    );
    expect(pool({ gore: true })).toContain("blood");
  });

  it("ne rejoue jamais la même deux fois de suite", () => {
    for (const last of ["eyes", "blood", "third", "soul", "tv"] as const) {
      expect(pool({ gore: true }, last)).not.toContain(last);
    }
  });

  it("colle au coup reçu", () => {
    expect([...pool({ headless: true })]).toEqual(["head"]);
    expect([...pool({ blown: true })]).toEqual(["third"]);
    expect([...pool({ fell: true })]).toEqual(["third"]);
    expect([...pool({ spent: true })]).toEqual(["rewind"]);
    // (sous l'eau, ni corps à filmer ni coulée)
    expect([...pool({ wet: true, gore: true })].sort()).toEqual(
      ["eyes", "rewind", "tv"].sort(),
    );
  });

  it("se passe de ce qu'on ne peut pas montrer", () => {
    const inside = pool({ sky: false });
    expect(inside).not.toContain("soul");
    expect(inside).toContain("third");
    for (const fate of [{ headless: true }, { blown: true }, {}]) {
      const seen = pool({ ...fate, body: false });
      expect([...seen].sort()).toEqual(["eyes", "rewind", "tv"].sort());
    }
    expect([...pool({ calm: true, gore: true, headless: true })]).toEqual([
      "eyes",
    ]);
  });
});

describe("la cause de sa mort", () => {
  it("se lit dans ce qui vient d'arriver", () => {
    const { world, me } = setup();
    const foe = world.fighters[1]!;
    const news: WorldEvent[] = [];
    me.safe = 0;
    hurt(world, me, foe, "torso", "L", 1, (event) => news.push(event));
    expect(fateOf(news, me)).toBeNull();
    hurt(world, me, foe, "torso", "L", 999, (event) => news.push(event));
    expect(fateOf(news, me)).toMatchObject({ blown: false, fell: false });
    expect(fateOf(news, foe)).toBeNull();
    const fall: WorldEvent = { type: "plunge", who: me, by: null };
    expect(fateOf([fall], me)).toMatchObject({ fell: true, wet: false });
    expect(fateOf([{ ...fall, wet: true }], me)).toMatchObject({
      ...{ fell: false, wet: true },
    });
    expect(fateOf([{ type: "expire", who: me }], me)!.spent).toBe(true);
  });
});

describe("la caméra de sa mort", () => {
  it("sort de sa tête, puis le regarde tomber sans passer dans un mur", () => {
    const { world, me, from, trail } = setup();
    const south = { x: 0, y: 1.5, z: 0, dx: 0, dy: 0, dz: 1 };
    const wall = castRay(south, ROOM.blocks, [], 60)!.z;
    for (const z of [0, wall - 0.6]) {
      me.body.z = z;
      const show = new DeathShow(
        ...([world, { scene: "third", blood: "" }, trail] as const),
        { ...from, z },
      );
      show.step(0.001, me.body, null);
      expect(Math.hypot(show.eye.x, show.eye.z - z)).toBeLessThan(0.05);
      for (let i = 0; i < 60; i++) {
        show.step(1 / 30, me.body, null);
        const { eye, aim } = show;
        expect(eye.z).toBeLessThan(wall);
        const to = { x: eye.x - aim.x, y: eye.y - aim.y, z: eye.z - aim.z };
        const far = Math.hypot(to.x, to.y, to.z);
        const ray = { ...aim, dx: to.x / far, dy: to.y / far, dz: to.z / far };
        expect(castRay(ray, ROOM.blocks, [], far)).toBeNull();
      }
      // (même dos au mur, il reste de la place d'un autre côté)
      expect(Math.hypot(show.eye.x, show.eye.z - z)).toBeGreaterThan(2);
    }
  });

  it("ne se met pas derrière une clôture", () => {
    const { me, from, trail, world } = setup();
    const look = ROOM.blocks[0]!.look;
    // (une clôture tout autour, sauf d'un côté)
    const fence = (x: number, z: number, w: number, d: number) => ({
      ...{ min: [x - w, 0, z - d] as const },
      max: [x + w, 2.4, z + d] as const,
      ...{ look, edge: "fence" as const },
    });
    const blocks = [
      ...[fence(1.5, 0, 0.1, 2), fence(-1.5, 0, 0.1, 2)],
      fence(0, 1.5, 1.6, 0.1),
    ];
    const pen = { ...world, room: { ...ROOM, blocks } } as typeof world;
    const show = new DeathShow(
      ...([pen, { scene: "third", blood: "" }, trail, from] as const),
    );
    show.step(1, me.body, null);
    expect(show.eye.z).toBeLessThan(-2);
  });

  it("le suit dans le vide, et se laisse distancer", () => {
    const { world, me, from, trail } = setup();
    for (let i = 0; i < 60; i++) {
      trail.add({ ...from, x: i * 0.1 }, 1 / 30);
    }
    Object.assign(me.body, { x: 6, y: -8 });
    const show = new DeathShow(
      ...([world, { scene: "third", blood: "" }, trail] as const),
      ...([{ ...from, x: 6, y: -6.4 }, true] as const),
    );
    const gaps = [1, 1, 0.8].map((dt) => {
      me.body.y -= 15;
      show.step(dt, me.body, null);
      return show.eye.y - me.body.y;
    });
    expect(gaps[0]).toBeGreaterThan(4);
    expect(gaps[2]).toBeGreaterThan(gaps[1]!);
    // (vers le large, pas vers l'immeuble)
    expect(show.eye.x).toBeGreaterThan(6);
  });

  it("fige l'image, puis remonte son chemin", () => {
    const { world, me, from, trail } = setup();
    for (let i = 0; i <= 90; i++) {
      trail.add({ ...from, x: i / 30 }, 1 / 30);
    }
    const show = new DeathShow(
      ...([world, { scene: "rewind", blood: "" }, trail] as const),
      { ...from, x: 3 },
    );
    expect(show.frozen).toBe(true);
    show.step(DEATH.freeze + 0.01, me.body, null);
    expect(show.frozen).toBe(false);
    expect(show.eye.x).toBeCloseTo(3, 1);
    show.step(DEATH.rewind / 2, me.body, null);
    expect(show.eye.x).toBeCloseTo(1.5, 1);
    show.step(DEATH.rewind, me.body, null);
    expect(show.eye.x).toBeCloseTo(0, 1);
  });

  it("suit sa tête, l'image tournant avec elle", () => {
    const { world, me, from, trail } = setup();
    const show = new DeathShow(
      ...([world, { scene: "head", blood: "" }, trail, from] as const),
    );
    const head = { x: 0, y: 0.13, z: 0 };
    show.step(1 / 60, me.body, head);
    for (let i = 0; i < 30; i++) {
      head.x += 0.03;
      show.step(1 / 60, me.body, head);
    }
    expect(show.eye.x).toBeCloseTo(head.x);
    expect(show.roll).toBeGreaterThan(5);
    expect(show.aim.x).toBe(0);
  });

  it("monte au-dessus de son corps, sous le plafond", () => {
    const { world, me, from, trail } = setup();
    const show = new DeathShow(
      ...([world, { scene: "soul", blood: "" }, trail, from] as const),
    );
    let before = 0;
    for (let i = 0; i < 90; i++) {
      show.step(1 / 30, me.body, null);
      if (i === 20) {
        before = show.eye.y;
      }
    }
    expect(show.eye.y).toBeGreaterThan(before);
    expect(show.aim.y).toBeCloseTo(0.2);
  });
});
