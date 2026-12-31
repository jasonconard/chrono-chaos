import { GUARD } from "./guard";
import type { Block, Room } from "./room";
import {
  STEALTH,
  type Shut,
  type StealthPlan,
  type Tally,
  lateOf,
  preyOf,
  scoreOf,
  shutBlocks,
  titleOf,
} from "./stealth";
import {
  type PlayerInput,
  type WorldEvent,
  createWorld,
  restart,
  stepWorld,
} from "./world";

const DT = 1 / 60;
const wall = (
  [x0, z0]: readonly [number, number],
  [x1, z1]: readonly [number, number],
): Block => ({ min: [x0, 0, z0], max: [x1, 3, z1], look: "wall" });
/** Une salle de 40 m sur 12, avec un passage à fermer au bout */
const blocks: readonly Block[] = [
  { min: [-21, -0.5, -7], max: [21, 0, 7], look: "floor" },
  ...[wall([-21, -7], [21, -6.5]), wall([-21, 6.5], [21, 7])],
  ...[wall([-21, -6.5], [-20.5, 6.5]), wall([20.5, -6.5], [21, 6.5])],
];
const spot = { x: -18, y: 0, z: 5, yaw: 0 };
const room: Room = {
  ...{ id: "hall", blocks, spawn: spot, spawns: [spot], targets: [] },
  pickups: [],
};
const at = (x: number, z: number) => ({ x, y: 0, z });
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const base: StealthPlan = {
  ...{ kind: "stealth", start: spot, goal: at(18, 0), shuts: [] },
  cans: [at(-18, -5)],
  stages: [
    { name: "A", min: [-21, -1, -7], max: [0, 3, 7], next: at(0, 0) },
    { name: "B", min: [0, -1, -7], max: [21, 3, 7], next: at(18, 0) },
  ],
  // (tournés vers l'est, l'un derrière l'autre)
  watch: {
    rounds: [
      [{ ...at(-8, 0), yaw: -Math.PI / 2 }],
      [{ ...at(12, 5), yaw: -Math.PI / 2 }],
    ],
  },
};

function stage(more: Partial<StealthPlan> = {}) {
  const world = createWorld(room, {
    ...{ bots: ["bruno", "victoria"], set: ["nine"] },
    ...{ rules: { time: Infinity, kits: false, goal: 99 } },
    drill: { ...base, ...more },
  });
  const events: WorldEvent[] = [];
  const run = (time: number, input: Partial<PlayerInput> = {}) => {
    for (let t = 0; t < time - DT / 2; t += DT) {
      const { yaw } = world.me.body;
      stepWorld(world, { ...still, yaw, ...input }, DT, (e) => events.push(e));
    }
  };
  const put = (x: number, z: number, yaw = world.me.body.yaw) =>
    Object.assign(world.me.body, { x, y: 0, z, yaw, vx: 0, vz: 0 });
  const until = (done: () => boolean, most: number) => {
    let time = 0;
    for (; time < most && !done(); time += DT) {
      run(DT);
    }
    return time;
  };
  /** Dans le dos du premier garde, tourné vers lui */
  const behind = () => put(-8.9, 0, -Math.PI / 2);
  const [first, second] = world.watch!.guards;
  const kinds = () => events.map(({ type }) => type);
  return {
    ...{ world, run, put, until, behind, first: first!, second: second! },
    ...{ events, kinds, stealth: world.stealth! },
  };
}
const tally = (more: Partial<Tally> = {}): Tally => ({
  ...{ alarms: 0, searches: 0, lenses: 0, knocks: 0, doubts: 0 },
  slept: new Set(),
  ...more,
});

describe("le score d'une infiltration", () => {
  it("part de 1000 et baisse pour chaque faute", () => {
    expect(scoreOf(tally(), 0)).toBe(1000);
    expect(scoreOf(tally({ alarms: 1, searches: 1, knocks: 1 }), 60)).toBe(450);
  });

  it("ne coûte rien pendant quatre minutes, puis 10 par tranche entamée", () => {
    expect([240, 240.5, 250, 251].map(lateOf)).toEqual([0, 10, 10, 20]);
  });

  it("ne descend pas sous zéro", () => {
    expect(scoreOf(tally({ alarms: 3 }), 900)).toBe(0);
  });
});

describe("le titre", () => {
  it("est celui de la partie qu'on a faite", () => {
    expect(titleOf(tally(), 7)).toBe("ghost");
    expect(titleOf(tally({ doubts: 9, alarms: 3 }), 7)).toBe("truck");
    const slept = new Set([1, 2]);
    expect(titleOf(tally({ doubts: 1, slept }), 2)).toBe("sandman");
    expect(titleOf(tally({ doubts: 1, slept }), 3)).toBeNull();
  });
});

describe("une fermeture", () => {
  const shut: Shut = { kind: "grille", from: [3, 0], to: [5, 0], y: 0 };

  it("monte jusqu'au linteau, ou à trois mètres dehors", () => {
    const lintel: Block = { min: [2, 2.2, -1], max: [6, 3, 1], look: "wall" };
    const [free] = shutBlocks([shut], blocks);
    const [under] = shutBlocks([shut], [...blocks, lintel]);
    expect(free!.max[1]).toBeCloseTo(3);
    expect(under!.max[1]).toBeCloseTo(2.2);
  });

  it("arrête les corps ; une grille laisse voir, pas un rideau de fer", () => {
    const [grille] = shutBlocks([shut], blocks);
    const [curtain] = shutBlocks([{ ...shut, kind: "curtain" }], blocks);
    expect(grille!.edge).toBe("fence");
    expect(curtain!.edge).toBeUndefined();
    const { put, run, world } = stage({
      shuts: [{ kind: "grille", from: [-16, -6.5], to: [-16, 6.5], y: 0 }],
    });
    put(-18, 0, -Math.PI / 2);
    run(2, { moveY: 1 });
    expect(world.me.body.x).toBeLessThan(-16);
    expect(room.blocks).toHaveLength(blocks.length);
  });
});

describe("une infiltration", () => {
  it("commence tout de suite, à 1000 points, chacun à son poste", () => {
    const { world, first, run } = stage();
    run(DT);
    expect(world.drill!.score).toBe(1000);
    expect(world.match!.played).toBeGreaterThan(0);
    expect(first.fighter.body.x).toBeCloseTo(-8);
    expect(world.me.body.x).toBeCloseTo(-18);
  });

  it("finit au coffre", () => {
    const { world, put, run, kinds } = stage();
    put(18, 0);
    run(DT);
    expect(world.drill!.done).toBe(true);
    expect(world.match!.over).toBe(true);
    expect(kinds()).toContain("over");
  });

  it("sait dans quelle partie du trajet on se trouve", () => {
    const { stealth, put, run } = stage();
    run(DT);
    expect(stealth.stage).toBe(0);
    put(3, -6);
    run(DT);
    expect(stealth.stage).toBe(1);
  });

  it("recommence du départ, comme si rien ne s'était passé", () => {
    const { world, behind, run, stealth, first } = stage();
    behind();
    run(DT, { use: true });
    restart(world);
    expect(first.fighter.alive).toBe(true);
    expect(first.nap).toBe(0);
    expect(stealth.run.knocks).toBe(0);
    expect(stealth.run.slept.size).toBe(0);
    expect(world.drill!.done).toBe(false);
    run(DT);
    expect(world.drill!.score).toBe(1000);
    expect(world.me.body.x).toBeCloseTo(-18);
  });
});

describe("assommer", () => {
  it("se fait dans le dos, de tout près, et coûte 50 points", () => {
    const { world, behind, run, first, kinds } = stage();
    behind();
    expect(preyOf(world)).toBe(first);
    run(DT, { use: true });
    expect(first.fighter.alive).toBe(false);
    expect(first.fighter.asleep).toBe(true);
    expect(kinds()).toContain("knock");
    expect(world.drill!.score).toBe(950);
    expect(world.stealth!.run.doubts).toBe(0);
  });

  it("ne se fait ni de face, ni de loin, ni en regardant ailleurs", () => {
    const { world, put } = stage();
    put(-7, 0, Math.PI / 2);
    expect(preyOf(world)).toBeNull();
    put(-9.6, 0, -Math.PI / 2);
    expect(preyOf(world)).toBeNull();
    put(-8.9, 0, Math.PI / 2);
    expect(preyOf(world)).toBeNull();
  });

  it("le fait dormir 45 s, puis il se relève sur place, méfiant", () => {
    const { behind, put, run, first, kinds } = stage();
    behind();
    run(DT, { use: true });
    put(-18, 5);
    run(STEALTH.nap - 1);
    expect(first.fighter.alive).toBe(false);
    run(1.1);
    expect(first.fighter.alive).toBe(true);
    expect(first.fighter.asleep).toBe(false);
    expect(first.fighter.body.x).toBeCloseTo(-8, 0);
    expect(first.wary).toBe(true);
    expect(kinds()).toContain("wake");
    expect(kinds()).not.toContain("respawn");
  });

  it("alerte le collègue qui le trouve, et le réveille", () => {
    const { behind, put, run, first, second, events, until, stealth } = stage({
      watch: {
        rounds: [
          [{ ...at(-8, 0), yaw: -Math.PI / 2 }],
          [{ ...at(3, 0), yaw: Math.PI / 2 }],
        ],
      },
    });
    // (sans se montrer à l'autre)
    behind();
    second.fighter.body.yaw = -Math.PI / 2;
    run(DT, { use: true });
    put(-18, 6);
    until(() => second.mood === "alert", 6);
    expect(events).toContainEqual({
      ...{ type: "found", who: first.fighter, by: second.fighter },
    });
    run(GUARD.radio + 0.2);
    expect(stealth.run.alarms).toBe(1);
    expect(first.nap).toBeLessThan(STEALTH.shaken);
  });
});

describe("les fautes", () => {
  it("une seule alerte, même si deux gardes l'appellent ensemble", () => {
    const { put, run, stealth, world } = stage({
      watch: {
        rounds: [
          [{ ...at(-8, 0), yaw: -Math.PI / 2 }],
          [{ ...at(-8, 2), yaw: -Math.PI / 2 }],
        ],
      },
    });
    put(-4, 1);
    world.me.safe = 99;
    run(GUARD.radio + 0.9);
    expect(stealth.run.alarms).toBe(1);
    expect(stealth.alarm).toBe(true);
    expect(world.drill!.score).toBe(600);
  });

  it("un garde qui part en recherche compte, pas ceux qu'il appelle", () => {
    const { stealth, world } = stage();
    const who = world.fighters[1]!;
    stealth.run.searches = 0;
    expect(scoreOf({ ...stealth.run, searches: 1 }, 0)).toBe(900);
    expect(who.human).toBe(false);
  });
});

describe("une canette", () => {
  it("on en a une au départ, on en ramasse, deux au plus", () => {
    const { world, put, run, stealth } = stage({
      cans: [at(-18, -5), at(-15, -5)],
    });
    const { weapon } = world.me;
    expect(weapon.def.id).toBe("can");
    expect(weapon.ammo + weapon.spare).toBe(1);
    put(-18, -5);
    run(DT);
    expect(weapon.ammo + weapon.spare).toBe(2);
    put(-15, -5);
    run(DT);
    expect(weapon.ammo + weapon.spare).toBe(2);
    expect(stealth.cans.map(({ taken }) => taken)).toEqual([true, false]);
  });

  it("se lance, attire celui qui l'entend, et ne blesse personne", () => {
    const { world, put, run, first, until, kinds } = stage();
    put(-18, 5, -Math.PI / 2);
    run(0.5, { fire: true });
    run(DT);
    expect(kinds()).toContain("loose");
    until(() => kinds().includes("strike"), 3);
    run(DT);
    expect(first.mood).toBe("curious");
    expect(first.fighter.health).toBe(100);
    expect(world.me.weapon.ammo + world.me.weapon.spare).toBe(0);
    // (les mains vides : ni poêle, ni clic)
    run(1, { fire: true });
    expect(world.me.weapon.def.id).toBe("can");
    expect(kinds()).not.toContain("click");
  });
});
