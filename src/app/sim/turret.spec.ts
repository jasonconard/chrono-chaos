import { Nav } from "./nav";
import { PLANET } from "./planet";
import { castRay } from "./ray";
import { TURRET, TURRET_GUN, manning, turretNear } from "./turret";
import { trace } from "./trace";
import {
  PlayerInput,
  World,
  WorldEvent,
  createWorld,
  hurt,
  restart,
  sightOf,
  stepWorld,
} from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: Math.PI / 2, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const spot = PLANET.turret!;
const quiet = () => undefined;

/** Une partie, moi derrière la tourelle ; les autres rangés au fond du ravin */
function ready(more: Parameters<typeof createWorld>[1] = {}): World {
  const world = createWorld(PLANET, { bots: ["xzirr"], seed: 4, ...more });
  for (const { body } of world.fighters.slice(1)) {
    Object.assign(body, { x: -26, y: -3, z: 17.5 });
  }
  const { x, y, z } = spot;
  Object.assign(world.me.body, { x: x + 0.6, y, z, yaw: Math.PI / 2 });
  return world;
}
const press = (world: World, more: Partial<PlayerInput>, emit = quiet) => {
  const input = { ...still, ...more };
  stepWorld(world, input, DT, emit);
  return input;
};
const run = (
  world: World,
  more: Partial<PlayerInput>,
  time: number,
  emit: (event: WorldEvent) => void = quiet,
) => {
  for (let t = 0; t < time; t += DT) {
    stepWorld(world, { ...still, ...more }, DT, emit);
  }
};

describe("la tourelle du bunker", () => {
  it("se prend avec le bouton d'action, et se quitte pareil ou d'un saut", () => {
    for (const leave of [{ use: true }, { jump: true }]) {
      const world = ready();
      const { me } = world;
      const own = me.weapon;
      expect(turretNear(world, me)).toBe(true);
      press(world, { use: true });
      expect(manning(world, me)).toBe(true);
      expect(me.weapon.def).toBe(TURRET_GUN);
      run(world, { moveX: 1, moveY: 1, crouch: true, swap: true }, 0.5);
      expect(manning(world, me)).toBe(true);
      expect([me.body.x, me.body.z]).toEqual([spot.x, spot.z]);
      expect(me.body.stance.mode).toBe("stand");
      press(world, leave);
      expect(manning(world, me)).toBe(false);
      expect(me.weapon).toBe(own);
      expect(me.bag).toEqual([]);
      expect(me.body.grounded).toBe(!("jump" in leave));
    }
  });

  it("n'est à portée que de près, et n'a qu'une place", () => {
    const world = ready();
    const [me, bot] = world.fighters;
    me!.body.x += 3;
    expect(turretNear(world, me!)).toBe(false);
    me!.body.x -= 3;
    press(world, { use: true });
    Object.assign(bot!.body, { ...spot, x: spot.x + 0.5 });
    expect(turretNear(world, bot!)).toBe(false);
  });

  it("tourne sur 120° vers l'ouest, et ne tire ni sous ses pieds ni au ciel", () => {
    const world = ready();
    const { me } = world;
    press(world, { use: true });
    for (const [yaw, pitch] of [
      [Math.PI / 2 + 3, 1.4],
      [Math.PI / 2 - 3, -1.4],
      [Math.PI / 2 + 20 * Math.PI + 1.2, 0],
    ] as const) {
      const input = press(world, { yaw, pitch });
      const off = Math.abs(Math.atan2(-me.body.yaw + Math.PI / 2, 1));
      expect(off).toBeGreaterThan(0);
      const side = Math.cos(me.body.yaw - Math.PI / 2);
      expect(side).toBeGreaterThanOrEqual(Math.cos(TURRET.arc) - 1e-6);
      expect(me.body.pitch).toBeLessThanOrEqual(TURRET.up);
      expect(me.body.pitch).toBeGreaterThanOrEqual(-TURRET.down);
      // (le regard de la main suit : il ne reste pas en butée)
      expect(input.yaw).toBeCloseTo(me.body.yaw);
      expect(Math.abs(input.yaw - yaw)).toBeLessThan(3);
    }
    expect((TURRET.arc * 2 * 180) / Math.PI).toBeCloseTo(120);
  });

  it("couvre le désert, mais presque rien du ravin", () => {
    const nav = new Nav(PLANET.blocks, PLANET.leap);
    const eye = { x: spot.x, y: spot.y + 1.6, z: spot.z };
    const count = { sand: [0, 0], ravine: [0, 0] };
    nav.eachCell((cell) => {
      const [x, y, z] = [nav.x(cell), nav.height(cell), nav.z(cell)];
      const kind =
        y < -2.9 && x < 28
          ? "ravine"
          : y === 0 && x < 28 && x > -28
            ? "sand"
            : null;
      if (!kind) {
        return;
      }
      const d = [x - eye.x, y + 1.2 - eye.y, z - eye.z] as const;
      const far = Math.hypot(...d);
      const ray = { ...eye, dx: d[0] / far, dy: d[1] / far, dz: d[2] / far };
      const inside =
        -d[0] / Math.hypot(d[0], d[2]) > Math.cos(TURRET.arc) &&
        Math.abs(Math.asin(ray.dy)) < TURRET.down;
      count[kind][1]!++;
      count[kind][0]! +=
        inside && !castRay(ray, PLANET.blocks, [], far) ? 1 : 0;
    });
    expect(count.sand[0]! / count.sand[1]!).toBeGreaterThan(0.3);
    expect(count.ravine[0]! / count.ravine[1]!).toBeLessThan(0.05);
  });

  it("chauffe, se bloque le temps de refroidir, et refroidit seule", () => {
    const world = ready();
    const { me } = world;
    press(world, { use: true });
    run(world, {}, 0.5);
    let [shots, jam] = [0, 0];
    const count = (event: WorldEvent) => {
      shots += event.type === "shot" && event.by === me ? 1 : 0;
      jam += event.type === "reload" && event.by === me ? 1 : 0;
    };
    run(world, { fire: true }, 1, count);
    const warm = me.weapon.ammo;
    expect(shots).toBeGreaterThan(8);
    expect(warm).toBeLessThan(TURRET_GUN.magazine - 8);
    run(world, {}, 1.5, count);
    expect(me.weapon.ammo).toBeGreaterThan(warm);
    expect(jam).toBe(0);
    run(world, { fire: true }, 7, count);
    expect(jam).toBe(1);
    expect(me.weapon.reloading).toBeGreaterThan(0);
    run(world, {}, TURRET_GUN.reload, count);
    expect(me.weapon.reloading).toBe(0);
    expect(me.weapon.ammo).toBe(TURRET_GUN.magazine);
  });

  it("blesse au loin, et laisse la tête du servant à découvert", () => {
    const world = ready();
    const { me } = world;
    const bot = world.fighters[1]!;
    press(world, { use: true });
    // (plus près, le parapet du toit la cache : c’est l’angle mort)
    const from = { x: 5, y: 1.6, z: -1 };
    const [dx, dy, dz] = [
      ...[me.body.x - from.x, me.body.y + 1.68 - from.y, me.body.z - from.z],
    ] as [number, number, number];
    const far = Math.hypot(dx, dy, dz);
    const ray = { ...from, dx: dx / far, dy: dy / far, dz: dz / far };
    const hit = trace(world, bot, ray, 60);
    expect([hit?.fighter?.id, hit?.zone]).toEqual([me.id, "head"]);
    const sight = sightOf(me);
    expect(castRay(sight, PLANET.blocks, [], 20)).toBeNull();
  });

  it("se libère quand son servant tombe, sans laisser l'arme à terre", () => {
    const world = ready();
    const { me } = world;
    const own = me.weapon.def;
    press(world, { use: true });
    me.safe = 0;
    hurt(world, me, world.fighters[1]!, "head", "R", 999, quiet);
    expect(me.alive).toBe(false);
    expect(world.turret!.by).toBeNull();
    const loot = world.pickups.filter((p) => p.loot && p.wait === 0);
    expect(loot.map(({ gives }) => gives)).toEqual([own]);
  });

  it("est rendue au début d'une nouvelle partie", () => {
    const world = ready();
    press(world, { use: true });
    restart(world);
    expect(world.turret!.by).toBeNull();
    expect(world.me.weapon.def).not.toBe(TURRET_GUN);
  });

  it("n'existe pas en ligne ni dans les autres cartes", () => {
    const two = [
      { name: "A", cast: "cowboy" },
      { name: "B", cast: "xzirr" },
    ] as const;
    expect(ready({ humans: two }).turret).toBeNull();
    expect(ready({ mirror: true }).turret).toBeNull();
    expect(createWorld({ ...PLANET, turret: undefined }).turret).toBeNull();
  });

  it("attire les bots, qui tirent avec et la quittent", () => {
    const seen = { mounts: 0, leaves: 0, shots: 0, longest: 0 };
    // (deux montées toutes les trois parties, au hasard : il en faut beaucoup)
    for (let seed = 1; seed <= 30; seed++) {
      const world = createWorld(PLANET, {
        bots: ["xzirr", "comete", "rouille", "nyx", "juno", "kevin"],
        seed,
      });
      Object.assign(world.me.body, { x: -43, y: 0, z: -24 });
      world.me.safe = Infinity;
      let before = world.turret!.by;
      let since = 0;
      for (let t = 0; t < 90; t += DT) {
        stepWorld(world, still, DT, (event) => {
          if (event.type === "shot" && event.by.weapon.def === TURRET_GUN) {
            seen.shots++;
          }
        });
        const { by } = world.turret!;
        since = by && by === before ? since + DT : 0;
        seen.longest = Math.max(seen.longest, since);
        seen.mounts += by && by !== before ? 1 : 0;
        seen.leaves += before && by !== before ? 1 : 0;
        before = by;
      }
    }
    expect(seen.mounts).toBeGreaterThan(12);
    expect(seen.leaves).toBeGreaterThan(6);
    expect(seen.shots).toBeGreaterThan(120);
    expect(seen.longest).toBeLessThan(40);
  }, 120_000);
});
