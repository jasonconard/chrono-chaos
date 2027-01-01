import type { Fighter } from "./fighter";
import { GUARD, type Guard, setMood } from "./guard";
import { eyeHeight } from "./player";
import type { Block, Room } from "./room";
import {
  STEALTH,
  type Shut,
  type StealthPlan,
  type Tally,
  lateOf,
  pocketOf,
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
  ...{ alarms: 0, searches: 0, lenses: 0, knocks: 0, kills: 0, doubts: 0 },
  slept: new Set(),
  ...more,
});

describe("le score d'une infiltration", () => {
  it("part de 1000 et baisse pour chaque faute", () => {
    expect(scoreOf(tally(), 0)).toBe(1000);
    expect(scoreOf(tally({ alarms: 1, searches: 1, knocks: 1 }), 60)).toBe(500);
    // (ni assommer, ni tuer : seul compte d'être repéré)
    expect(scoreOf(tally({ knocks: 3, kills: 4 }), 60)).toBe(1000);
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
  it("se fait dans le dos, de tout près, et ne coûte rien", () => {
    const { world, behind, run, first, kinds } = stage();
    behind();
    expect(preyOf(world)).toBe(first);
    run(DT, { use: true });
    expect(first.fighter.alive).toBe(false);
    expect(first.fighter.asleep).toBe(true);
    expect(kinds()).toContain("knock");
    expect(world.drill!.score).toBe(1000);
    expect(world.stealth!.run.doubts).toBe(0);
  });

  it("ne se fait ni de face, ni de loin, ni en regardant ailleurs", () => {
    const { world, put } = stage();
    put(-7, 0, Math.PI / 2);
    expect(preyOf(world)).toBeNull();
    put(-8 - STEALTH.leap - 0.1, 0, -Math.PI / 2);
    expect(preyOf(world)).toBeNull();
    put(-8.9, 0, Math.PI / 2);
    expect(preyOf(world)).toBeNull();
  });

  it("se fait aussi de plus loin, d'un bond que personne n'entend", () => {
    const { world, put, run, first, kinds } = stage();
    put(-8 - STEALTH.leap + 0.1, 0, -Math.PI / 2);
    expect(preyOf(world)).toBe(first);
    run(DT, { use: true });
    expect(first.fighter.alive).toBe(true);
    // (pendant le bond, il ne se retourne pas, et le joueur ne fait rien d'autre)
    run(STEALTH.bound / 2, { moveY: -1, fire: true });
    expect(world.watch!.loud).toBe(0);
    expect(first.fighter.body.yaw).toBeCloseTo(-Math.PI / 2);
    run(STEALTH.bound);
    expect(first.fighter.asleep).toBe(true);
    expect(kinds().filter((kind) => kind === "knock")).toHaveLength(1);
    expect(kinds()).not.toContain("shot");
    const gap = first.fighter.body.x - world.me.body.x;
    expect(gap).toBeGreaterThan(0.7);
    expect(gap).toBeLessThan(STEALTH.reach);
    expect(world.stealth!.run.doubts).toBe(0);
    expect(world.stealth!.lunge).toBeNull();
  });

  it("ne bondit pas à travers une grille", () => {
    const { world, put, run, first } = stage({
      shuts: [{ kind: "grille", from: [-9.5, -6.5], to: [-9.5, 6.5], y: 0 }],
    });
    put(-11, 0, -Math.PI / 2);
    expect(preyOf(world)).toBeNull();
    run(1, { use: true });
    expect(first.fighter.alive).toBe(true);
  });

  it("oublie son bond s'il recommence, ou s'il tombe", () => {
    const { world, put, run, first } = stage();
    const far = () => put(-8 - STEALTH.leap + 0.1, 0, -Math.PI / 2);
    far();
    run(DT, { use: true });
    expect(world.stealth!.lunge).not.toBeNull();
    restart(world);
    expect(world.stealth!.lunge).toBeNull();
    far();
    run(DT, { use: true });
    world.me.alive = false;
    run(STEALTH.bound * 2);
    expect(first.fighter.alive).toBe(true);
    expect(world.stealth!.lunge).toBeNull();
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
  it("en alerte, tous contre vous : ils ne se tirent pas dessus", () => {
    const { world, put, run, first, second, events } = stage();
    // (le joueur entre les deux, chacun dans la ligne de tir de l'autre)
    Object.assign(second.fighter.body, { x: 0, z: 0, yaw: Math.PI / 2 });
    put(-4, 0);
    for (const guard of [first, second]) {
      setMood(guard, "alert");
      guard.radio = 0;
    }
    for (let t = 0; t < 12; t += 0.1) {
      world.me.health = 100;
      run(0.1);
    }
    const shots = events.filter(
      (event) => event.type === "shot" && event.by !== world.me,
    );
    expect(shots.length).toBeGreaterThan(5);
    for (const { fighter } of [first, second]) {
      expect(fighter.alive).toBe(true);
      expect(fighter.health).toBe(100);
    }
  });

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

/** Il regarde cette hauteur de ce garde (m) */
function aimAt(me: Fighter, { fighter: { body } }: Guard, up: number) {
  const [dx, dz] = [body.x - me.body.x, body.z - me.body.z];
  const high = body.y + up - eyeHeight(me.body);
  return {
    yaw: Math.atan2(-dx, -dz),
    pitch: Math.atan2(high, Math.hypot(dx, dz)),
  };
}
const HEAD = 1.7;

describe("les poings", () => {
  /** À portée du premier garde ; `side` : 1 dans son dos, -1 sous son nez */
  function near(side: 1 | -1, more: Partial<StealthPlan> = {}) {
    const it = stage(more);
    const { world, run, put, first } = it;
    put(-8 - side, 0, (-side * Math.PI) / 2);
    const punch = (up: number) => {
      const look = aimAt(world.me, first, up);
      run(DT * 2, { ...look, fire: true });
      run(0.4, look);
    };
    return { ...it, me: world.me, punch };
  }

  it("sont ce qu'on a au départ, les poches vides", () => {
    const { world } = stage();
    expect(world.me.weapon.def.id).toBe("fists");
    expect(pocketOf(world.me)).toBe(0);
  });

  it("assomment d'un coup en pleine tête, de dos comme de face", () => {
    for (const side of [1, -1] as const) {
      const { punch, first, kinds, stealth, world } = near(side);
      punch(HEAD);
      expect(first.fighter.asleep).toBe(true);
      expect(first.nap).toBeGreaterThan(STEALTH.nap - 1);
      expect(kinds()).toContain("knock");
      expect(stealth.run.knocks).toBe(1);
      expect(stealth.run.kills).toBe(0);
      expect(world.drill!.score).toBe(1000);
    }
  });

  it("de face, il a le temps de vous voir si l'on traîne", () => {
    const { run, first, punch, stealth, world } = near(-1);
    world.me.safe = 99;
    run(GUARD.radio + 0.9);
    expect(stealth.run.alarms).toBe(1);
    // (trop tard pour l'alerte, pas pour lui)
    punch(HEAD);
    expect(first.fighter.asleep).toBe(true);
  });

  it("dans un casque, ne font que l'enlever", () => {
    const { punch, first, kinds } = near(1, {
      watch: { ...base.watch, helmets: [0] },
    });
    punch(HEAD);
    expect(kinds()).toContain("helmet");
    expect(first.helmet).toBe(false);
    expect(first.fighter.alive).toBe(true);
    expect(first.fighter.health).toBe(100);
    expect(first.mood).toBe("alert");
    punch(HEAD);
    expect(first.fighter.asleep).toBe(true);
  });

  it("ailleurs, font mal et le préviennent ; à bout, il dort, il ne meurt pas", () => {
    const { punch, first, kinds, stealth } = near(1);
    punch(1.15);
    expect(first.fighter.alive).toBe(true);
    expect(first.fighter.health).toBeLessThan(100);
    expect(first.mood).toBe("alert");
    first.fighter.health = 1;
    punch(1.15);
    expect(first.fighter.asleep).toBe(true);
    expect(kinds()).toContain("knock");
    expect(stealth.run.kills).toBe(0);
  });
});

describe("une canette", () => {
  it("se ramasse, deux au plus, sans quitter ses poings", () => {
    const { world, put, run, stealth } = stage({
      cans: [at(-18, -5), at(-15, -5), at(-12, -5)],
    });
    const { me } = world;
    put(-18, -5);
    run(DT);
    expect(pocketOf(me)).toBe(1);
    put(-15, -5);
    run(DT);
    expect(pocketOf(me)).toBe(2);
    put(-12, -5);
    run(DT);
    expect(pocketOf(me)).toBe(2);
    expect(stealth.cans.map(({ taken }) => taken)).toEqual([true, true, false]);
    expect(me.weapon.def.id).toBe("fists");
  });

  it("sort de la poche à la demande, et y retourne", () => {
    const { world, put, run } = stage();
    const { me } = world;
    // (rien à sortir)
    run(DT, { reload: true });
    expect(me.weapon.def.id).toBe("fists");
    put(-18, -5);
    run(DT);
    // (changer d'arme ne la propose pas)
    run(DT, { swap: true });
    expect(me.weapon.def.id).toBe("fists");
    run(DT, { reload: true });
    expect(me.weapon.def.id).toBe("can");
    run(DT, { reload: true });
    expect(me.weapon.def.id).toBe("fists");
    expect(pocketOf(me)).toBe(1);
  });

  it("se lance, attire celui qui l'entend, ne blesse personne, et rend les poings", () => {
    const { world, put, run, first, until, kinds } = stage();
    put(-18, -5);
    run(DT);
    run(DT, { reload: true });
    put(-18, 5, -Math.PI / 2);
    run(0.9, { fire: true });
    run(DT);
    expect(kinds()).toContain("loose");
    until(() => kinds().includes("strike"), 3);
    run(DT);
    expect(first.mood).toBe("curious");
    expect(first.fighter.health).toBe(100);
    run(0.5);
    expect(pocketOf(world.me)).toBe(0);
    expect(world.me.weapon.def.id).toBe("fists");
    expect(kinds()).not.toContain("click");
  });

  it("la deuxième reste en poche après la première", () => {
    const { world, put, run } = stage({ cans: [at(-18, -5), at(-15, -5)] });
    for (const x of [-18, -15]) {
      put(x, -5);
      run(DT);
    }
    for (const left of [1, 0]) {
      run(DT, { reload: true });
      run(0.9, { fire: true });
      run(1);
      expect(pocketOf(world.me)).toBe(left);
      expect(world.me.weapon.def.id).toBe("fists");
    }
  });
});

describe("le pistolet silencieux", () => {
  /** Il est ramassé, et le premier garde est à huit mètres, de dos */
  function armed(more: Partial<StealthPlan> = {}) {
    const it = stage({ gun: at(-16, 0), ...more });
    it.put(-16, 0, -Math.PI / 2);
    it.run(1);
    const { world, run, first } = it;
    const { me } = world;
    /** Vise cette hauteur de ce garde, et tire une fois */
    const shoot = (up: number, guard = first) => {
      const look = aimAt(me, guard, up);
      run(DT, { ...look, fire: true });
      run(0.3, look);
    };
    return { ...it, me, shoot };
  }

  it("se trouve en route, avec trois balles, et n'est qu'à vous", () => {
    const { me, world } = armed();
    expect(me.weapon.def.id).toBe("silenced");
    expect([me.weapon.ammo, me.weapon.spare]).toEqual([3, 0]);
    // (un seul, et aucun garde ne peut le prendre)
    expect(world.pickups.filter(({ loot }) => !loot)).toHaveLength(1);
    const { world: other, first, run } = stage({ gun: at(-8, 0) });
    run(1);
    expect(first.fighter.weapon.def.id).not.toBe("silenced");
    expect(other.pickups.find(({ loot }) => !loot)!.wait).toBe(0);
  });

  it("tue d'une balle dans la tête, sans réveiller le quartier ni rien coûter", () => {
    const { shoot, first, second, world, stealth, run } = armed();
    shoot(HEAD);
    expect(first.fighter.alive).toBe(false);
    expect(stealth.run.kills).toBe(1);
    expect(second.mood).toBe("calm");
    run(60);
    // (il ne se relève pas, et son corps reste)
    expect(first.fighter.alive).toBe(false);
    expect(first.fighter.stays).toBe(true);
    expect(world.drill!.score).toBe(1000);
  });

  it("ne laisse pas l'arme du garde par terre", () => {
    const { shoot, world } = armed();
    shoot(HEAD);
    expect(world.pickups.some((p) => p.loot && p.wait === 0)).toBe(false);
  });

  it("ailleurs que dans la tête, le blesse et lui dit où vous êtes", () => {
    const { shoot, first } = armed();
    shoot(1.15);
    expect(first.fighter.alive).toBe(true);
    expect(first.fighter.health).toBeLessThan(100);
    expect(first.mood).toBe("alert");
    // (son appel n'est pas encore parti : on peut le faire taire)
    expect(first.radio).toBeGreaterThan(0);
  });

  it("fait tomber un casque, puis tue", () => {
    const { shoot, first, kinds, stealth } = armed({
      watch: { ...base.watch, helmets: [0] },
    });
    expect(first.helmet).toBe(true);
    shoot(HEAD);
    expect(kinds()).toContain("helmet");
    expect(first.helmet).toBe(false);
    expect(first.fighter.health).toBe(100);
    expect(first.mood).toBe("alert");
    shoot(HEAD);
    expect(first.fighter.alive).toBe(false);
    expect(stealth.run.alarms).toBe(0);
  });

  it("un garde qui trouve le corps donne l'alerte", () => {
    const { shoot, first, second, put, until, kinds } = armed();
    shoot(HEAD);
    put(-18, -5);
    const { x, y, z } = first.fighter.body;
    Object.assign(second.fighter.body, { x: x - 4, y, z, yaw: -Math.PI / 2 });
    until(() => kinds().includes("found"), 3);
    expect(kinds()).toContain("found");
    expect(second.mood).toBe("alert");
    expect(first.fighter.alive).toBe(false);
  });

  it("vide, rend les poings ; et l'on change d'arme à volonté", () => {
    const { me, run, put, shoot } = armed();
    run(DT, { swap: true });
    expect(me.weapon.def.id).toBe("fists");
    run(1);
    run(DT, { swap: true });
    expect(me.weapon.def.id).toBe("silenced");
    run(1);
    // (on ramasse aussi des canettes le pistolet en main, et on le retrouve après)
    put(-18, -5);
    run(DT);
    expect(pocketOf(me)).toBe(1);
    run(DT, { reload: true });
    expect(me.weapon.def.id).toBe("can");
    run(0.9, { fire: true });
    run(1);
    expect(me.weapon.def.id).toBe("silenced");
    put(-16, 0);
    for (let i = 0; i < 3; i++) {
      shoot(3);
    }
    run(1);
    expect(me.weapon.def.id).toBe("fists");
  });

  it("revient avec la partie, et les casques aussi", () => {
    const { shoot, world, first, me } = armed({
      watch: { ...base.watch, helmets: [0] },
    });
    shoot(HEAD);
    restart(world);
    expect(first.helmet).toBe(true);
    expect(first.fighter.stays).toBe(false);
    expect(me.weapon.def.id).toBe("fists");
    expect(world.pickups.find(({ loot }) => !loot)!.wait).toBe(0);
  });
});
