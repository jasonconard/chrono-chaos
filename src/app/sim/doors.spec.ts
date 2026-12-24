import type { Door, DoorSpot } from "./doors";
import { DOOR, block, conceals, createDoors, doorAt, stepDoors } from "./doors";
import type { Block, Room } from "./room";
import { applyEvent, packEvent } from "./wire";
import { PlayerInput, WorldEvent, createWorld, stepWorld } from "./world";
import { restart } from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const SPOT: DoorSpot = {
  ...{ x: 0, y: 0, z: 0, along: "x", wide: 1, high: 2, hinge: 1, into: -1 },
};
const wall = (x0: number, x1: number): Block => ({
  look: "wall",
  min: [x0, 0, -0.06],
  max: [x1, 3, 0.06],
});
/** Un mur percé d'une porte, et deux places de part et d'autre */
const HOUSE: Room = {
  ...{ id: "hall", targets: [], pickups: [], doors: [SPOT] },
  spawn: { x: 0, y: 0, z: 3, yaw: 0 },
  spawns: [
    { x: 0, y: 0, z: 3, yaw: 0 },
    { x: 0, y: 0, z: -3, yaw: Math.PI },
  ],
  blocks: [
    // (le passage tombe au milieu d'une case du chemin des bots)
    { look: "floor", min: [-6.25, -0.5, -6], max: [6.25, 0, 6] },
    ...[wall(-6, -0.5), wall(0.5, 6)],
  ],
};
const place = (x: number, z: number, yaw = 0) => ({ x, y: 0, z, yaw });
const play = (bots: "rosa"[] = []) => {
  const world = createWorld(HOUSE, { bots });
  const events: WorldEvent[] = [];
  const step = (input: Partial<PlayerInput> = {}, times = 1) => {
    for (let i = 0; i < times; i++) {
      stepWorld(world, { ...still, ...input }, DT, (e) => events.push(e));
    }
  };
  return { world, events, step, door: world.doors[0]! };
};

describe("un passage secret", () => {
  const SECRET: Room = {
    ...HOUSE,
    doors: [{ ...SPOT, secret: "shelf" }],
  };
  const open = (bots: "rosa"[] = []) => {
    const world = createWorld(SECRET, { bots });
    const events: WorldEvent[] = [];
    const run = (seconds: number, input: Partial<PlayerInput> = {}) => {
      for (let i = 0; i < seconds / DT; i++) {
        stepWorld(world, { ...still, ...input }, DT, (e) => events.push(e));
      }
    };
    return { world, events, run, door: world.doors[0]! };
  };

  it("est fermé au départ, s'ouvre, et se referme tout seul derrière soi", () => {
    const { world, run, door, events } = open();
    expect(door).toMatchObject({ open: false, turn: 0 });
    Object.assign(world.me.body, { x: 0, y: 0, z: 1 });
    run(DT, { use: true });
    expect(door.open).toBe(true);
    run(DOOR.linger - 0.5);
    expect(door.open).toBe(true);
    run(1);
    expect(door.open).toBe(false);
    expect(events.filter(({ type }) => type === "door")).toHaveLength(2);
  });

  it("attend qu'il n'y ait plus personne dans le passage", () => {
    const { world, run, door } = open();
    Object.assign(world.me.body, { x: 0, y: 0, z: 1 });
    run(DT, { use: true });
    Object.assign(world.me.body, { x: 0, y: 0, z: 0 });
    run(DOOR.linger + 1);
    expect(door.open).toBe(true);
    Object.assign(world.me.body, { x: 0, y: 0, z: 2 });
    run(0.1);
    expect(door.open).toBe(false);
  });

  it("est refermé quand la partie recommence", () => {
    const { world, run, door } = open();
    Object.assign(world.me.body, { x: 0, y: 0, z: 1 });
    run(DT, { use: true });
    restart(world);
    expect(door).toMatchObject({ open: false, turn: 0 });
  });
});

describe("une porte", () => {
  const one = (open: boolean): Door[] => {
    const doors = createDoors([SPOT]);
    doors[0]!.open = open;
    return doors;
  };

  it("est ouverte au départ, et se propose à qui la regarde de près", () => {
    const doors = createDoors([SPOT]);
    expect(doors[0]).toMatchObject({ open: true, turn: 1 });
    expect(doorAt(doors, place(0, 1))).toBe(0);
    expect(doorAt(doors, place(0, 1, Math.PI))).toBe(-1);
    expect(doorAt(doors, place(0, 2.5))).toBe(-1);
    expect(doorAt(doors, place(2, 1))).toBe(-1);
    expect(doorAt(doors, { ...place(0, 1), y: 3.6 })).toBe(-1);
  });

  it("se ferme de l'intérieur sans se retourner, mais pas sur soi", () => {
    const doors = one(true);
    expect(doorAt(doors, place(0, -0.5, 0))).toBe(0);
    expect(doorAt(doors, place(0, -0.1, 0))).toBe(-1);
  });

  it("cache ce qui est derrière quand elle est fermée", () => {
    const [a, b] = [
      { x: 0, y: 1.6, z: 3 },
      { x: 0.1, y: 1.5, z: -1 },
    ];
    expect(conceals(one(false), a, b)).toBe(true);
    expect(conceals(one(true), a, b)).toBe(false);
    expect(conceals(one(false), a, { ...b, z: 1 })).toBe(false);
    expect(conceals(one(false), { ...a, y: 6 }, { ...b, z: -0.5 })).toBe(false);
  });

  it("retient les corps fermée, les laisse passer ouverte", () => {
    const walker = () => ({ ...place(0, 0.2), vx: 0, vz: -6 });
    const [shut, open] = [walker(), walker()];
    block(one(false), shut);
    block(one(true), open);
    expect(shut.z).toBeGreaterThan(0.35);
    expect(shut.vz).toBe(0);
    expect(open.z).toBe(0.2);
  });

  it("tourne en un instant, sans dépasser", () => {
    const doors = one(false);
    stepDoors(doors, 0.1);
    expect(doors[0]!.turn).toBeGreaterThan(0);
    expect(doors[0]!.turn).toBeLessThan(1);
    stepDoors(doors, 1);
    expect(doors[0]!.turn).toBe(0);
  });
});

describe("une porte dans une partie", () => {
  it("se ferme et s'ouvre d'un appui, et arrête celui qui avance", () => {
    const { world, events, step, door } = play();
    Object.assign(world.me.body, place(0, 1));
    step({ use: true });
    expect(door.open).toBe(false);
    expect(events).toContainEqual({
      ...{ type: "door", by: world.me, at: 0, open: false },
    });
    step({ moveY: 1 }, 60);
    expect(world.me.body.z).toBeGreaterThan(0.35);
    step({ use: true });
    step({ moveY: 1 }, 40);
    expect(world.me.body.z).toBeLessThan(-0.5);
  });

  it("ne se ferme pas sur quelqu'un", () => {
    const { world, step, door } = play(["rosa"]);
    world.fighters[1]!.brain = null;
    Object.assign(world.me.body, place(0, 1.2));
    Object.assign(world.fighters[1]!.body, place(0, 0));
    step({ use: true });
    expect(door.open).toBe(true);
  });

  it("laisse passer les balles", () => {
    const { world, events, step, door } = play(["rosa"]);
    const [me, rosa] = [world.me, world.fighters[1]!];
    rosa.brain = null;
    rosa.safe = me.safe = 0;
    Object.assign(me.body, place(0, 2));
    Object.assign(rosa.body, place(0, -1));
    door.open = false;
    step({ fire: true }, 5);
    const hurt = events.find(({ type }) => type === "hurt");
    expect(hurt).toMatchObject({ who: rosa, by: me });
  });

  it("arrête un bot le temps qu'il l'ouvre", () => {
    const { world, events, step, door } = play(["rosa"]);
    const rosa = world.fighters[1]!;
    Object.assign(world.me.body, place(5, 5));
    Object.assign(rosa.body, place(0, -2, Math.PI));
    door.open = false;
    door.turn = 0;
    // (il va là où il a vu quelqu'un pour la dernière fois)
    const brain = rosa.brain!;
    const { nav } = world;
    nav.path(rosa.body, place(0, 3), brain.path);
    brain.at = 1;
    step({}, 240);
    expect(events).toContainEqual({
      ...{ type: "door", by: rosa, at: 0, open: true },
    });
  });

  it("se rouvre à la partie suivante", () => {
    const { world, door } = play();
    door.open = false;
    door.turn = 0;
    restart(world);
    expect(door).toMatchObject({ open: true, turn: 1 });
  });

  it("se raconte aux autres appareils, une seule fois", () => {
    const [here, there] = [play(), play()];
    here.door.open = false;
    const wire = packEvent(here.world, {
      ...{ type: "door", by: here.world.me, at: 0, open: false },
    })!;
    expect(applyEvent(there.world, wire)).toMatchObject({ open: false });
    expect(there.door.open).toBe(false);
    expect(applyEvent(there.world, wire)).toBeNull();
    expect(applyEvent(there.world, ["door", 0, 7, 0])).toBeNull();
  });
});
