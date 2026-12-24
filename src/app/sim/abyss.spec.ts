import { FIGHT } from "./fighter";
import { Block, ROOM, Room } from "./room";
import { PlayerInput, WorldEvent, createWorld, stepWorld } from "./world";
import { explode } from "./blast";
import { ARMS } from "./armory";
import { Nav } from "./nav";

const DT = 1 / 60;
const slab = (min: Block["min"], max: Block["max"]): Block => ({
  ...{ look: "wall", min, max },
});
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const LEDGE: Room = {
  ...ROOM,
  ...{ abyss: -3, leap: 4, targets: [], pickups: [], kits: [] },
  spawn: { x: 0, y: 0, z: 0, yaw: 0 },
  spawns: [
    { x: 0, y: 0, z: 0, yaw: 0 },
    { x: 3, y: 0, z: 3, yaw: 0 },
  ],
  blocks: [slab([-5, -0.5, -5], [5, 0, 5])],
  panes: [{ x: 0, y: 1.5, z: -4.9, along: "x", wide: 10, high: 3, firm: true }],
  props: [{ kind: "screen", x: 0, y: 1.6, z: -2, size: [0.5, 0.5, 0.4] }],
};
const start = () => {
  const world = createWorld(LEDGE, { bots: ["grok"], rules: { time: 999 } });
  const other = world.fighters[1]!;
  other.remote = true;
  const events: WorldEvent[] = [];
  const run = (steps: number, input: Partial<PlayerInput> = {}) => {
    for (let i = 0; i < steps; i++) {
      stepWorld(world, { ...still, ...input }, DT, (e) => events.push(e));
    }
  };
  return { world, me: world.me, other, events, run };
};

describe("le vide", () => {
  it("retient derrière une vitre intacte, puis laisse tomber", () => {
    const { world, me, events, run } = start();
    run(120, { moveY: 1 });
    expect(me.body.z).toBeGreaterThan(-4.6);
    expect(world.panes[0]!.broken).toBe(false);
    world.panes[0]!.broken = true;
    run(90, { moveY: 1 });
    expect(me.alive).toBe(false);
    expect(me).toMatchObject({ kills: -1, deaths: 1, killer: null });
    expect(events.filter(({ type }) => type === "plunge")).toHaveLength(1);
  });

  it("donne la chute à celui qui vient de toucher la victime", () => {
    const { me, other, run } = start();
    Object.assign(me, { foe: other, hurtAge: 1 });
    Object.assign(me.body, { x: 20, y: -2 });
    run(60);
    expect(me).toMatchObject({ kills: 0, deaths: 1, killer: other });
    expect(other.kills).toBe(1);
  });

  it("fait revenir après la chute", () => {
    const { me, run } = start();
    Object.assign(me.body, { x: 20, y: -2 });
    run(60 * (FIGHT.respawn + 1));
    expect(me.alive).toBe(true);
    expect(me.body.y).toBe(0);
  });

  it("casse les objets au tir et à l'explosion, sans arrêter la balle", () => {
    const { world, me, events, run } = start();
    run(1, { fire: true });
    expect(world.props[0]!.broken).toBe(true);
    expect(world.panes[0]!.broken).toBe(true);
    expect(events.map(({ type }) => type)).toContain("smash");
    world.props[0]!.broken = false;
    const hit = { t: 0, x: 0, y: 1, z: -2, nx: 0, ny: 1, nz: 0 };
    explode(
      ...[world, me],
      { id: 1, def: ARMS.dynamite, power: 1, floor: 0 },
      {
        ...{ ...hit, fighter: null, zone: null, side: "R" },
        ...{ block: null, target: null, bull: false },
      },
      () => undefined,
    );
    expect(world.props[0]!.broken).toBe(true);
  });
});

describe("une gaine d'aération", () => {
  const blocks = [
    slab([-5, -0.5, -8], [5, 0, 5]),
    slab([-5, 1.15, -5], [5, 3, -1]),
  ];
  const go = (steps: (i: number) => Partial<PlayerInput>, count: number) => {
    const room = { ...LEDGE, blocks, panes: [], props: [] };
    const world = createWorld(room, { bots: ["grok"], rules: { time: 999 } });
    world.fighters[1]!.remote = true;
    for (let i = 0; i < count; i++) {
      stepWorld(world, { ...still, ...steps(i) }, DT, () => undefined);
    }
    return world.me.body;
  };

  it("arrête celui qui est debout", () => {
    expect(go(() => ({ moveY: 1 }), 120).z).toBeGreaterThan(-0.7);
  });

  it("laisse passer accroupi, sans pouvoir s'y relever", () => {
    // (il lâche le bouton en plein milieu)
    const inside = go((i) => ({ moveY: i > 10 ? 1 : 0, crouch: i < 60 }), 75);
    expect(inside.z).toBeLessThan(-1.2);
    expect(inside.z).toBeGreaterThan(-5);
    expect(inside.stance.mode).toBe("crouch");
    const out = go((i) => ({ moveY: i > 10 ? 1 : 0, crouch: i < 60 }), 200);
    expect(out.z).toBeLessThan(-5.4);
    expect(out.stance.mode).toBe("stand");
  });
});

describe("un trou dans le plancher", () => {
  it("raccourcit le chemin des bots vers l'étage du dessous", () => {
    // (l'étage, et une longue rampe pour y monter)
    const blocks: Block[] = [
      slab([-12, -4, -5], [5, -3.6, 5]),
      slab([-5, -0.4, -5], [5, 0, 0]),
      { ...slab([-12, -3.6, -5], [-5, 0, -3]), rise: "x+" },
    ];
    const [up, down] = [
      { x: 3, y: 0, z: -2 },
      { x: 3, y: -3.6, z: 3 },
    ];
    const length = (leap?: number) => {
      const steps: number[] = [];
      expect(new Nav(blocks, leap).path(up, down, steps)).toBe(true);
      return steps.length;
    };
    expect(length(4)).toBeLessThan(15);
    expect(length()).toBeGreaterThan(40);
  });
});
