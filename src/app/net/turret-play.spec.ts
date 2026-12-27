import { PLANET } from "../sim/planet";
import { TURRET_GUN, manning } from "../sim/turret";
import { type World, hurt } from "../sim/world";
import { applyEvent, packEvent } from "../sim/wire";
import { DT, MOBILE, WIFI, setup } from "./net-play.testing";

const spot = PLANET.turret!;

/** Deux joueurs sur la Planète K, l'un ou l'autre près de la tourelle */
const bunker = (weather = WIFI, guests = 1) => {
  const all = setup(weather, [], guests, {}, PLANET);
  const { world, others, go } = all;
  const every = [world, ...others.map((o) => o.world)];
  /** Pose ce joueur au même endroit chez tous */
  const put = (id: number, dx = 0.6, x = spot.x, z = spot.z) =>
    every.forEach((w) =>
      Object.assign(w.fighters[id]!.body, {
        ...{ x: x + dx, y: spot.y, z, yaw: Math.PI / 2 },
      }),
    );
  const holder = (w: World) => w.turret!.by?.id ?? null;
  go(0.5);
  for (const w of every) {
    w.fighters.forEach((f) => (f.safe = 0));
  }
  put(0, 8);
  put(1, 0.6);
  go(0.5);
  return { ...all, every, put, holder };
};

describe("la tourelle en ligne", () => {
  it("se prend et se quitte chez tous, par un invité", () => {
    const { every, holder, go } = bunker(MOBILE, 2);
    const use = { yaw: Math.PI / 2 };
    go(DT, {}, { ...use, use: true });
    // (l'autre invité est trop loin pour s'asseoir)
    go(0.6, {}, use);
    expect(every.map(holder)).toEqual([1, 1, 1]);
    for (const w of every) {
      expect(w.fighters[1]!.weapon.def).toBe(TURRET_GUN);
    }
    go(DT, {}, { ...use, jump: true });
    go(0.6, {}, use);
    expect(every.map(holder)).toEqual([null, null, null]);
    for (const w of every) {
      expect(w.fighters[1]!.weapon.def.id).toBe("revolver");
    }
  });

  it("tire pour de bon : l'hôte compte les coups de l'invité", () => {
    const { world, log, go } = bunker();
    const aim = { yaw: Math.PI / 2 };
    go(DT, {}, { ...aim, use: true });
    go(1.5, {}, { ...aim, fire: true });
    go(0.3, {}, aim);
    const shots = log.filter(
      ({ at, event }) => at === "host" && event.type === "shot",
    );
    expect(shots.length).toBeGreaterThan(8);
    expect(world.turret!.weapon.ammo).toBeLessThan(TURRET_GUN.magazine);
  });

  it("n'a qu'une place : à deux en même temps, l'hôte tranche", () => {
    const { every, holder, put, go } = bunker(MOBILE);
    put(0, -0.6);
    const aim = { yaw: Math.PI / 2 };
    go(DT, { ...aim, use: true }, { ...aim, use: true });
    go(1, aim, aim);
    expect(every.map(holder)).toEqual([0, 0]);
    expect(manning(every[1]!, every[1]!.me)).toBe(false);
    expect(every[1]!.me.weapon.def.id).toBe("revolver");
  });

  it("se libère quand son servant tombe, et il retrouve son arme", () => {
    const { every, world, holder, go } = bunker();
    const aim = { yaw: Math.PI / 2 };
    go(DT, {}, { ...aim, use: true });
    go(0.5, {}, aim);
    const [me, foe] = [world.me, world.fighters[1]!];
    foe.health = 1;
    hurt(world, foe, me, "torso", "L", 99, (event) => {
      const wire = packEvent(world, event);
      if (wire) {
        applyEvent(every[1]!, wire);
      }
    });
    go(0.6, {}, aim);
    expect(every.map(holder)).toEqual([null, null]);
    go(4, {}, aim);
    for (const w of every) {
      expect(w.fighters[1]!.alive).toBe(true);
      expect(w.fighters[1]!.weapon.def.id).toBe("revolver");
    }
  });
});
