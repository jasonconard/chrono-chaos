import { ARMS } from "./armory";
import { Arrow, damageOf } from "./arrows";
import { FIGHT } from "./fighter";
import { Block, ROOM } from "./room";
import { worth } from "./taste";
import { WeaponDef, areaOf, createWeapon } from "./weapon";
import { applyEvent, packEvent } from "./wire";
import { PlayerInput, WorldEvent, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};

/** La salle avec un plafond : rien ne s'en échappe */
const roof: Block = { look: "wall", min: [-12, 4, -9], max: [12, 4.4, 9] };
const HALL = { ...ROOM, blocks: [...ROOM.blocks, roof] };

/** Face à quelqu'un d'immobile, `gap` mètres devant ; un troisième, loin */
function duel(def: WeaponDef, gap: number, mirror = false) {
  const world = createWorld(HALL, { bots: ["rosa", "noel"], mirror });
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

describe("fusil cafteur", () => {
  /** Tenu `held` secondes, puis relâché */
  const shoot = (held: number, pitch: number) => {
    const { foe, go, of } = duel(ARMS.beam, 6);
    go(held, { fire: true, pitch });
    expect(of("shot")).toHaveLength(0);
    go(DT, { pitch });
    expect(of("shot")).toHaveLength(1);
    expect(of("loose")).toHaveLength(0);
    return { foe, zone: of("hurt")[0]?.zone };
  };

  it("tue d'un tir dans la tête à pleine visée, pas d'un appui bref", () => {
    const { foe, zone } = shoot(1.5, 0.012);
    expect(zone).toBe("head");
    expect(foe.alive).toBe(false);
    expect(shoot(DT, 0.012).foe.alive).toBe(true);
  });

  it("demande deux tirs dans le corps", () => {
    const { foe, zone } = shoot(1.5, -0.08);
    expect(zone).toBe("torso");
    expect(foe.health).toBeGreaterThan(0);
    expect(foe.health).toBeLessThanOrEqual(FIGHT.health / 2);
  });

  it("laisse son rayon dans l'air, et tire moins vite que le fusil de précision", () => {
    const { beam, sniper } = ARMS;
    expect(beam.linger).toBeCloseTo(0.5, 1);
    expect(sniper.linger).toBeUndefined();
    expect(beam.interval).toBeGreaterThan(sniper.interval);
    expect(beam.magazine).toBeLessThanOrEqual(4);
  });
});

describe("postillonneur", () => {
  /** L'adversaire est ailleurs : la bille ne rencontre que des murs */
  const alone = (over: Partial<PlayerInput>, mirror = false) => {
    const all = duel(ARMS.ricochet, 6, mirror);
    Object.assign(all.foe.body, { x: -10, z: 7 });
    all.go(DT, { fire: true, ...over });
    return all;
  };
  const ball = (arrows: readonly Arrow[]) => arrows.find((a) => a.live);

  it("part à l'appui et blesse au contact, sans explosion", () => {
    const { foe, go, of } = duel(ARMS.ricochet, 6);
    go(DT, { fire: true, pitch: -0.08 });
    expect(of("loose")).toHaveLength(1);
    go(0.5);
    expect(of("strike")[0]!.hit.fighter).toBe(foe);
    expect(of("hurt")).toHaveLength(1);
    expect(foe.health).toBeCloseTo(
      FIGHT.health - ARMS.ricochet.damage * 0.8,
      5,
    );
    expect(areaOf(ARMS.ricochet)).toBe(0);
  });

  it("rebondit deux fois, puis s'éteint au troisième mur", () => {
    const { world, go, of } = alone({ pitch: -0.5 });
    go(3);
    expect(of("bounce")).toHaveLength(2);
    expect(of("strike")).toHaveLength(1);
    expect(of("strike")[0]!.hit.block).not.toBeNull();
    expect(of("burst")).toHaveLength(0);
    expect(ball(world.arrows)).toBeUndefined();
  });

  it("repart du mur comme un rayon sur un miroir, à peine ralentie", () => {
    const { world, go, of } = alone({ pitch: -0.5 });
    const { vx, vy, vz } = ball(world.arrows)!;
    const speed = Math.hypot(vx, vy, vz);
    while (of("bounce").length === 0) {
      go(DT);
    }
    const after = ball(world.arrows)!;
    const now = Math.hypot(after.vx, after.vy, after.vz);
    // (le sol : la hauteur s'inverse, le reste continue)
    expect(after.vy / now).toBeCloseTo(-vy / speed, 5);
    expect(after.vz / now).toBeCloseTo(vz / speed, 5);
    expect(now).toBeLessThan(speed);
    expect(now).toBeGreaterThan(speed * 0.8);
  });

  it("touche après un rebond, aussi fort", () => {
    const { foe, go, of } = duel(ARMS.ricochet, 3.5);
    // (à mi-chemin, par terre : elle remonte dans le ventre)
    go(DT, { fire: true, pitch: -0.62 });
    go(1);
    expect(of("bounce")).toHaveLength(1);
    expect(of("strike")[0]!.hit.fighter).toBe(foe);
    expect(foe.health).toBeLessThan(FIGHT.health);
  });

  it("fait toujours aussi mal, d'où qu'elle tombe", () => {
    const def = ARMS.ricochet;
    const dart = { id: 1, def, power: 1, floor: 5 };
    expect(damageOf(dart, 0)).toBe(def.damage);
  });

  it("rebondit de la même façon sur un autre appareil", () => {
    const { world, go, of } = alone({ pitch: -0.5, yaw: 0.4 });
    const copy = duel(ARMS.ricochet, 6, true);
    Object.assign(copy.foe.body, { x: -10, z: 7 });
    copy.me.remote = true;
    const wire = JSON.parse(JSON.stringify(packEvent(world, of("loose")[0]!)));
    expect(applyEvent(copy.world, wire)?.type).toBe("loose");
    for (let i = 0; i < 40; i++) {
      go(DT);
      copy.go(DT);
      const [a, b] = [ball(world.arrows), ball(copy.world.arrows)];
      expect(!!a).toBe(!!b);
      if (a && b) {
        const off = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
        expect(off).toBeLessThan(0.05);
      }
    }
    expect(copy.of("bounce").length).toBe(of("bounce").length);
    expect(of("bounce").length).toBeGreaterThan(0);
  });
});

describe("les bots", () => {
  /** Le bot fait face au joueur, qui se tient immobile ou court sur le côté */
  const drill = (def: WeaponDef, gap: number, run = 0) => {
    const world = createWorld(ROOM, { bots: ["rosa"], seed: 4 });
    const [me, bot] = world.fighters as [typeof world.me, typeof world.me];
    bot.weapon = createWeapon(def);
    let hits = 0;
    let shots = 0;
    for (let i = 0; i < 60 * 12; i++) {
      me.safe = 0;
      me.health = FIGHT.health;
      const x = 5 + run * Math.sin(i * DT);
      Object.assign(me.body, { x, y: 0, z: 7, vx: run * Math.cos(i * DT) });
      Object.assign(bot.body, { x: 5 - gap, y: 0, z: 7 });
      bot.weapon.spare = def.spare;
      stepWorld(world, still, DT, (e) => {
        const mine = "by" in e && e.by === bot;
        shots += mine && (e.type === "shot" || e.type === "loose") ? 1 : 0;
        hits += mine && e.type === "hurt" ? 1 : 0;
      });
    }
    return { hits, shots };
  };

  it("se servent des deux", () => {
    for (const def of [ARMS.beam, ARMS.ricochet]) {
      const { hits, shots } = drill(def, 9);
      expect(shots, def.id).toBeGreaterThan(3);
      expect(hits, def.id).toBeGreaterThan(0);
    }
  });

  it("préfèrent le rayon de loin et la bille de près", () => {
    const { beam, ricochet } = ARMS;
    expect(worth(beam, 25)).toBeGreaterThan(worth(ricochet, 25) + 0.1);
    expect(worth(ricochet, 5)).toBeGreaterThan(worth(beam, 5) + 0.1);
  });
});
