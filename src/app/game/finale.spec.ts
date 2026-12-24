import { ARMS } from "../sim/armory";
import { give } from "../sim/arsenal";
import { ROOM } from "../sim/room";
import { BOW } from "../sim/weapon";
import {
  PlayerInput,
  WorldEvent,
  createWorld,
  hurt,
  stepWorld,
} from "../sim/world";
import { BlowWatch, Finale } from "./finale";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const far = (
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const setup = (gap = 6) => {
  const world = createWorld(ROOM, { bots: ["rosa"] });
  const { me } = world;
  const foe = world.fighters[1]!;
  foe.brain = null;
  foe.remote = true;
  foe.safe = 0;
  foe.health = 1;
  me.kills = world.match!.goal - 1;
  Object.assign(me.body, { x: 0, y: 0, z: 7, yaw: 0 });
  Object.assign(foe.body, { x: 0, y: 0, z: 7 - gap });
  const watch = new BlowWatch();
  const go = (seconds: number, over: Partial<PlayerInput> = {}) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      stepWorld(world, { ...still, ...over }, DT, (e) => watch.hear(e));
    }
  };
  return { world, me, foe, watch, go };
};

describe("le dernier coup", () => {
  it("retient d'où vient la balle, et où elle touche", () => {
    const { world, me, foe, watch, go } = setup();
    go(DT, { fire: true, pitch: -0.05 });
    expect(world.match!.over).toBe(true);
    const blow = watch.winner(world)!;
    expect(blow).toMatchObject({ by: me, who: foe, def: ARMS.revolver });
    expect(far(blow.from, { x: 0, y: 1.5, z: 7 })).toBeLessThan(1);
    expect(far(blow.to, { x: 0, y: 1.3, z: 1 })).toBeLessThan(0.6);
    expect(blow.events.map(({ type }) => type)).toEqual(["shot", "hurt"]);
  });

  it("suit une flèche depuis l'arc, et une bombe jusqu'à l'explosion", () => {
    const bow = setup();
    give(bow.me, BOW);
    bow.go(1.1, { fire: true, pitch: -0.03 });
    bow.go(1, { pitch: -0.03 });
    const shaft = bow.watch.winner(bow.world)!;
    expect(shaft.def).toBe(BOW);
    expect(shaft.from.z).toBeGreaterThan(5);
    expect(shaft.events[0]!.type).toBe("strike");
    const bomb = setup();
    give(bomb.me, ARMS.dynamite);
    bomb.go(0.5, { fire: true, pitch: -0.25 });
    bomb.go(2, { pitch: -0.25 });
    const blast = bomb.watch.winner(bomb.world)!;
    expect(blast.def).toBe(ARMS.dynamite);
    expect(blast.from.z).toBeGreaterThan(5);
  });

  it("suit une bille depuis son dernier rebond, pas à travers les murs", () => {
    const { world, me, foe, watch, go } = setup(3.5);
    give(me, ARMS.ricochet);
    me.weapon.wait = 0;
    // (par terre, puis dans le ventre)
    go(DT, { fire: true, pitch: -0.62 });
    go(1, { pitch: -0.62 });
    const blow = watch.winner(world)!;
    expect(blow).toMatchObject({ by: me, who: foe, def: ARMS.ricochet });
    expect(blow.from.y).toBeLessThan(0.1);
    expect(blow.from.z).toBeCloseTo(4.75, 0);
  });

  it("remet dans l'ordre un tir annoncé après sa blessure", () => {
    const { world, me, foe } = setup();
    const events: WorldEvent[] = [];
    me.weapon.wait = 0;
    stepWorld(world, { ...still, fire: true, pitch: -0.05 }, DT, (e) =>
      events.push(e),
    );
    const [shot, wound] = events as [WorldEvent, WorldEvent];
    // (un tir plus ancien, dans un mur)
    const missed = { ...shot, hit: null } as WorldEvent;
    const watch = new BlowWatch();
    [missed, wound].forEach((event) => watch.hear(event));
    expect(watch.winner(world)!.events).toEqual([wound]);
    watch.hear(shot);
    const blow = watch.winner(world)!;
    expect(blow.events).toEqual([shot, wound]);
    expect(blow.who).toBe(foe);
    expect(blow.to.z).toBeGreaterThan(foe.body.z);
  });

  it("ne garde rien si la partie finit au temps", () => {
    const { world, me, watch, go } = setup();
    me.kills = 2;
    go(DT, { fire: true, pitch: -0.05 });
    world.match!.left = DT / 2;
    go(DT);
    expect(world.match!.over).toBe(true);
    expect(watch.winner(world)).toBeNull();
  });
});

describe("le dernier coup des autres modes", () => {
  it("est celui qui laisse un seul debout, pas un accident", () => {
    const rules = { mode: "survival", lives: 1 } as const;
    const world = createWorld(ROOM, { bots: ["rosa", "goro"], rules });
    const [me, rosa, goro] = world.fighters;
    const watch = new BlowWatch();
    const kill = (who: typeof me, by: typeof me) => {
      who!.safe = 0;
      who!.health = 1;
      hurt(world, who!, by!, "torso", "R", 50, (e) => watch.hear(e));
    };
    kill(rosa, me);
    expect(watch.winner(world)).toBeNull();
    kill(goro, goro);
    // (il s'est fait sauter tout seul : rien à montrer)
    expect(watch.winner(world)).toBeNull();
  });
});

describe("le dernier coup d'un compte à rebours", () => {
  it("n'existe pas quand le dernier rival s'éteint tout seul", () => {
    const rules = { mode: "countdown" } as const;
    const world = createWorld(ROOM, { bots: ["rosa"], rules });
    const { me } = world;
    const rosa = world.fighters[1]!;
    const watch = new BlowWatch();
    rosa.safe = 0;
    rosa.health = 1;
    hurt(world, rosa, me, "torso", "R", 50, (e) => watch.hear(e));
    rosa.clock = 0;
    expect(watch.winner(world)?.who).toBe(rosa);
    watch.hear({ type: "expire", who: rosa });
    expect(watch.winner(world)).toBeNull();
  });
});

describe("le ralenti", () => {
  const film = (gap = 6, id: keyof typeof ARMS = "revolver") => {
    const { world, me, watch, go } = setup(gap);
    give(me, ARMS[id]);
    me.weapon.wait = 0;
    go(DT, { fire: true, pitch: -0.05 });
    go(DT, { pitch: -0.05 });
    const blow = watch.winner(world)!;
    return { blow, finale: new Finale(blow, world.room.blocks) };
  };

  it("mène la balle à sa cible, puis touche une seule fois", () => {
    const { blow, finale } = film();
    let hits = 0;
    let last = far(finale.shot, blow.to);
    let time = 0;
    while (!finale.over && time < 10) {
      hits += finale.step(DT) ? 1 : 0;
      time += DT;
      if (hits === 0) {
        const now = far(finale.shot, blow.to);
        expect(now).toBeLessThanOrEqual(last + 1e-6);
        last = now;
      }
    }
    expect(last).toBeLessThan(0.3);
    expect(hits).toBe(1);
    expect(time).toBeGreaterThan(2.5);
    expect(time).toBeLessThan(5);
  });

  it("garde la caméra près de l'action, jamais derrière un mur", () => {
    for (const [gap, id] of [
      ...([
        [6, "revolver"],
        [1.6, "revolver"],
        [1.6, "katana"],
      ] as const),
    ]) {
      const { finale } = film(gap, id);
      while (!finale.over) {
        finale.step(DT);
        const { eye, aim } = finale;
        expect(far(eye, aim)).toBeLessThan(4.5);
        expect(far(eye, aim)).toBeGreaterThan(0.1);
        expect(eye.y).toBeGreaterThan(0.05);
      }
    }
  });

  it("suit d'un seul mouvement, sans saut à l'impact, la balle au centre", () => {
    const { finale } = film();
    let last = { ...finale.eye };
    while (!finale.over) {
      finale.step(DT);
      expect(far(finale.eye, last)).toBeLessThan(0.3);
      last = { ...finale.eye };
      if (!finale.landed) {
        expect(far(finale.aim, finale.shot)).toBeLessThan(0.3);
      }
    }
  });

  it("se passe d'un appui, mais pas trop tôt", () => {
    const { finale } = film();
    finale.skip();
    expect(finale.over).toBe(false);
    finale.step(0.7);
    finale.skip();
    expect(finale.over).toBe(true);
  });

  it("n'a pas de balle à montrer au corps à corps", () => {
    expect(film(1.6, "katana").finale.flies).toBe(false);
    expect(film().finale.flies).toBe(true);
  });
});
