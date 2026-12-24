import { createPath, traceArc } from "./arc";
import { ARMS } from "./armory";
import { give } from "./arsenal";
import { FIGHT } from "./fighter";
import { PICKUP, take } from "./pickups";
import { Block, ROOM } from "./room";
import { applyEvent, packEvent } from "./wire";
import { WeaponDef, createWeapon, stepWeapon } from "./weapon";
import { PlayerInput, WorldEvent, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};

/** Face à quelqu'un d'immobile, `gap` mètres devant ; un troisième, loin */
function duel(def: WeaponDef, gap: number, mirror = false, room = ROOM) {
  const world = createWorld(room, { bots: ["rosa", "noel"], mirror });
  const [me, foe, third] = world.fighters as [
    ...[typeof world.me, typeof world.me, typeof world.me],
  ];
  const events: WorldEvent[] = [];
  for (const f of world.fighters) {
    f.brain = null;
    f.safe = 0;
  }
  me.weapon = createWeapon(def);
  Object.assign(me.body, { x: 0, y: 0, z: 7 });
  Object.assign(foe.body, { x: 0, y: 0, z: 7 - gap });
  Object.assign(third.body, { x: -4, y: 0, z: -7 });
  const go = (seconds: number, over: Partial<PlayerInput> = {}) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      stepWorld(world, { ...still, ...over }, DT, (e) => events.push(e));
    }
  };
  const of = <T extends WorldEvent["type"]>(type: T) =>
    events.filter(
      (e): e is Extract<WorldEvent, { type: T }> => e.type === type,
    );
  return { world, me, foe, third, go, of, events };
}

describe("fusil à pompe", () => {
  it("se recharge cartouche par cartouche", () => {
    const w = createWeapon(ARMS.pump);
    w.ammo = 5;
    stepWeapon(w, false, true, DT);
    const loaded: number[] = [];
    for (let i = 0; i < 4 / DT; i++) {
      if (stepWeapon(w, false, false, DT) === "loaded") {
        loaded.push(w.ammo);
      }
    }
    expect(loaded).toEqual([6, 7, 8]);
    expect(w.reloading).toBe(0);
  });

  it("tire au milieu du rechargement avec ce qu'il a déjà", () => {
    const w = createWeapon(ARMS.pump);
    w.ammo = 3;
    stepWeapon(w, false, true, DT);
    expect(w.reloading).toBeGreaterThan(0);
    expect(stepWeapon(w, true, false, DT)).toBe("shot");
    expect(w).toMatchObject({ ammo: 2, reloading: 0 });
  });
});

describe("lance-roquettes", () => {
  it("attend qu'on relâche, part tout droit, et abat celui qu'il touche", () => {
    const { world, me, foe, go, of } = duel(ARMS.rocket, 8);
    go(0.6, { fire: true });
    expect(of("loose")).toHaveLength(0);
    const path = createPath();
    traceArc(world, me, path);
    expect(path.hit?.fighter).toBe(foe);
    go(DT);
    expect(of("loose")).toHaveLength(1);
    go(1);
    expect(of("strike")[0]!.hit.fighter).toBe(foe);
    expect(foe.alive).toBe(false);
  });

  it("propulse celui qui tire à ses pieds, sans le tuer", () => {
    const { me, go } = duel(ARMS.rocket, 12);
    go(DT, { fire: true, pitch: -1.45 });
    go(DT, { pitch: -1.45 });
    let top = 0;
    for (let i = 0; i < 60; i++) {
      go(DT, { pitch: -1.45 });
      top = Math.max(top, me.body.y);
    }
    expect(top).toBeGreaterThan(1);
    expect(me.alive).toBe(true);
    expect(me.health).toBeLessThan(FIGHT.health);
  });

  it("pousse les autres loin de l'explosion", () => {
    const { foe, go } = duel(ARMS.launcher, 6);
    Object.assign(foe, { health: 1000 });
    const { z } = foe.body;
    go(DT, { fire: true });
    go(1);
    expect(foe.body.z).toBeLessThan(z - 0.5);
  });
});

describe("lance-grenades", () => {
  it("rebondit sur un mur et n'explose qu'au bout de deux secondes", () => {
    const { world, foe, go, of } = duel(ARMS.launcher, 6);
    foe.body.x = 9;
    go(1, { fire: true, pitch: -0.5 });
    expect(of("loose")).toHaveLength(0);
    go(DT, { pitch: -0.5 });
    expect(of("loose")).toHaveLength(1);
    go(1.6);
    expect(of("strike")).toHaveLength(0);
    expect(of("burst")).toHaveLength(0);
    expect(of("bounce").length).toBeGreaterThan(0);
    expect(world.arrows.filter((a) => a.live)).toHaveLength(1);
    go(0.6);
    expect(of("burst")).toHaveLength(1);
    expect(world.arrows.some((a) => a.live)).toBe(false);
  });

  it("explose au contact de quelqu'un", () => {
    const { foe, go, of } = duel(ARMS.launcher, 6);
    go(1, { fire: true });
    go(0.6);
    expect(of("strike")[0]?.hit.fighter).toBe(foe);
    expect(foe.health).toBeLessThan(FIGHT.health);
  });
});

describe("visée du lance-grenades", () => {
  it("annonce l'endroit exact de l'explosion, rebonds compris", () => {
    const { world, me, foe, go, of } = duel(ARMS.launcher, 6);
    foe.body.x = 9;
    go(0.3, { fire: true, pitch: 0.1 });
    const path = createPath();
    // (relâchée au pas suivant, elle a la même force)
    traceArc(world, me, path);
    go(DT, { pitch: 0.1 });
    go(2.2, { pitch: 0.1 });
    expect(of("bounce").length).toBeGreaterThan(0);
    const { x, y, z } = of("burst")[0]!;
    const end = path.points.subarray(path.count * 3 - 3, path.count * 3);
    expect(Math.hypot(end[0]! - x, end[1]! - y, end[2]! - z)).toBeLessThan(0.1);
  });

  it("va plus loin en tenant plus longtemps", () => {
    const speed = (held: number) => {
      const { world, go } = duel(ARMS.launcher, 6);
      go(held, { fire: true });
      go(DT);
      const { vx, vy, vz } = world.arrows.find((a) => a.live)!;
      return Math.hypot(vx, vy, vz);
    };
    expect(speed(1)).toBeGreaterThan(speed(DT) * 1.3);
  });
});

describe("fusil de précision", () => {
  /** Tenu `held` secondes, puis relâché */
  const shoot = (held: number, pitch: number) => {
    const { foe, go, of } = duel(ARMS.sniper, 6);
    go(held, { fire: true, pitch });
    expect(of("shot")).toHaveLength(0);
    go(DT, { pitch });
    expect(of("shot")).toHaveLength(1);
    return { foe, zone: of("hurt")[0]?.zone };
  };

  it("tue d'une balle dans la tête, zoom à fond", () => {
    const { foe, zone } = shoot(1.5, 0.012);
    expect(zone).toBe("head");
    expect(foe.alive).toBe(false);
  });

  it("demande deux balles dans le corps", () => {
    const { foe, zone } = shoot(1.5, -0.08);
    expect(zone).toBe("torso");
    expect(foe.health).toBeGreaterThan(0);
    expect(foe.health).toBeLessThanOrEqual(FIGHT.health / 2);
  });

  it("fait moins mal sans prendre le temps de viser", () => {
    expect(shoot(DT, 0.012).foe.alive).toBe(true);
  });
});

describe("mine laser", () => {
  /** Posée sur le mur du fond, le rayon vers -z */
  const posed = () => {
    const all = duel(ARMS.mine, 9);
    const { me, foe } = all;
    const wall = 8.6;
    Object.assign(me.body, { x: 5, z: wall - 1.2 });
    Object.assign(foe.body, { x: 9 });
    all.go(DT, { fire: true, yaw: Math.PI });
    expect(all.of("loose")).toHaveLength(0);
    all.go(0.15, { yaw: Math.PI });
    return all;
  };
  /** Lancée en visant là ; rend la mine collée */
  const roof: Block = { look: "wall", min: [-12, 4, -9], max: [12, 4.4, 9] };
  const hall = { ...ROOM, blocks: [...ROOM.blocks, roof] };
  const aimedAt = (pitch: number, foeAhead = false) => {
    const all = duel(ARMS.mine, foeAhead ? 3 : 9, false, hall);
    if (!foeAhead) {
      all.foe.body.x = 9;
    }
    all.go(0.3, { fire: true, pitch });
    const path = createPath();
    traceArc(all.world, all.me, path);
    all.go(1, { pitch });
    return { ...all, path, mine: all.world.mines.find((m) => m.live)! };
  };

  it("se colle de loin au mur, au sol ou au plafond visé, là où le trait l'annonce", () => {
    for (const [pitch, up] of [
      [0, 0],
      [-0.8, 1],
      [1.2, -1],
    ] as const) {
      const { mine, path } = aimedAt(pitch);
      expect(mine.ny).toBeCloseTo(up);
      const { x, y, z } = path.hit!;
      const off = Math.hypot(mine.x - x, mine.y - y, mine.z - z);
      expect(off).toBeLessThan(0.3);
      expect(path.beam).toBeCloseTo(mine.length, 0);
    }
  });

  it("ne blesse personne en vol", () => {
    const { foe, of, mine } = aimedAt(0, true);
    expect(mine).toBeDefined();
    expect(of("strike")).toHaveLength(0);
    expect(foe.health).toBe(FIGHT.health);
  });

  it("se colle au mur et tend un rayon jusqu'au prochain obstacle", () => {
    const { world, me, of } = posed();
    expect(of("mine")).toHaveLength(1);
    const mine = world.mines.find((m) => m.live)!;
    expect(mine.by).toBe(me);
    expect(Math.hypot(mine.nx, mine.ny, mine.nz)).toBeCloseTo(1);
    expect(mine.length).toBeGreaterThan(1);
  });

  it("saute quand on coupe le rayon, mais seulement une seconde après la pose", () => {
    const { me, go, of } = posed();
    // (celui qui l'a posée est dans le rayon)
    go(0.7, { yaw: Math.PI });
    expect(of("boom")).toHaveLength(0);
    go(0.6, { yaw: Math.PI });
    expect(of("boom")).toHaveLength(1);
    expect(me.health).toBeLessThan(FIGHT.health);
  });

  it("saute aussi quand on tire dessus", () => {
    const { me, go, of } = posed();
    me.weapon = createWeapon(ARMS.revolver);
    go(DT, { fire: true, yaw: Math.PI });
    expect(of("boom")).toHaveLength(1);
  });

  it("se raconte à travers le réseau", () => {
    const { world, of } = posed();
    const copy = duel(ARMS.revolver, 9, true);
    const wire = JSON.parse(JSON.stringify(packEvent(world, of("mine")[0]!)));
    expect(applyEvent(copy.world, wire)?.type).toBe("mine");
    const mine = copy.world.mines.find((m) => m.live)!;
    expect(mine.length).toBeCloseTo(world.mines.find((m) => m.live)!.length, 1);
    const at = copy.world.mines.indexOf(mine);
    const boom = packEvent(world, {
      ...{ type: "boom", by: world.me, at, def: ARMS.mine },
      ...{ x: 0, y: 0, z: 0 },
    });
    expect(applyEvent(copy.world, boom!)?.type).toBe("boom");
    expect(mine.live).toBe(false);
  });
});

describe("cocktail Molotov", () => {
  const lit = () => {
    const all = duel(ARMS.molotov, 5);
    all.foe.body.x = 9;
    all.go(0.6, { fire: true, pitch: -0.6 });
    all.go(1.2, { pitch: -0.6 });
    return all;
  };

  it("laisse une flaque de feu qui brûle, puis s'éteint", () => {
    const { world, foe, go, of } = lit();
    expect(of("ignite")).toHaveLength(1);
    const fire = world.fires.find((f) => f.left > 0)!;
    Object.assign(foe.body, { x: fire.x, y: fire.y, z: fire.z });
    go(1.5);
    expect(foe.health).toBeLessThan(FIGHT.health - 15);
    expect(foe.alive).toBe(true);
    expect(foe.gag).toBeNull();
    foe.body.x += 6;
    const { health } = foe;
    go(1);
    expect(foe.health).toBe(health);
    go(8);
    expect(world.fires.every((f) => f.left <= 0)).toBe(true);
  });
});

describe("extincteur", () => {
  it("assomme, et crache un nuage quand le coup est armé à fond", () => {
    const { world, foe, go, of } = duel(ARMS.extinguisher, 1.6);
    go(DT, { fire: true });
    go(DT);
    expect(foe.health).toBeLessThan(FIGHT.health);
    expect(of("cloud")).toHaveLength(0);
    go(2, { fire: true });
    go(DT);
    expect(of("cloud")).toHaveLength(1);
    expect(world.clouds.filter((c) => c.left > 0)).toHaveLength(1);
  });

  it("éteint le feu", () => {
    const { world, me, go } = duel(ARMS.extinguisher, 9);
    const { x, z } = me.body;
    const by = me;
    const lit = { left: 5, x, y: 0, z: z - 2, radius: 2, by };
    Object.assign(world.fires[0]!, { ...lit, def: ARMS.molotov });
    go(2, { fire: true });
    go(DT);
    expect(world.fires[0]!.left).toBe(0);
  });
});

describe("paire de 9 mm", () => {
  it("remplace le pistolet simple", () => {
    const { me } = duel(ARMS.nine, 5);
    give(me, ARMS.ninepair);
    expect(me.weapon.def).toBe(ARMS.ninepair);
    expect(me.bag.some(({ def }) => def === ARMS.nine)).toBe(false);
  });
});

describe("armes puissantes", () => {
  it("mettent plus longtemps à revenir", () => {
    const { world, me } = duel(ARMS.nine, 5);
    const wait = (gives: WeaponDef) => {
      const pickup = { ...world.pickups[0]!, gives };
      take(me, pickup);
      return pickup.wait;
    };
    expect(wait(ARMS.uzi)).toBe(PICKUP.back);
    for (const id of ["rocket", "launcher", "sniper"] as const) {
      expect(wait(ARMS[id])).toBe(45);
    }
  });
});
