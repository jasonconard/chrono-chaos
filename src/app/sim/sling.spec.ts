import { damageOf } from "./arrows";
import { ZONES } from "./zones";
import { FIGHT } from "./fighter";
import { give } from "./arsenal";
import { ROOM } from "./room";
import { BOW, REVOLVER, SLING, WeaponDef, createWeapon } from "./weapon";
import { PlayerInput, WorldEvent, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};

describe("lance-pierre", () => {
  const setup = (def: WeaponDef, distance = 4) => {
    const world = createWorld(ROOM, { bots: ["rosa"] });
    const { me } = world;
    const foe = world.fighters[1]!;
    foe.brain = null;
    me.weapon = createWeapon(def);
    Object.assign(me.body, { x: 0, y: 0, z: 3, yaw: 0 });
    Object.assign(foe.body, { x: 0, y: 0, z: 3 - distance, yaw: 0 });
    const events: WorldEvent[] = [];
    const go = (seconds: number, over: Partial<PlayerInput> = {}) => {
      for (let i = 0; i < Math.round(seconds / DT); i++) {
        stepWorld(world, { ...still, ...over }, DT, (e) => events.push(e));
      }
    };
    /** Tendu à fond, puis lâché */
    const shoot = (pitch: number) => {
      go(def.charge!.time * 1.1, { fire: true, pitch });
      go(DT, { pitch });
      go(1);
    };
    return { foe, events, go, shoot };
  };
  const HEAD = 0.04;
  const BELLY = -0.08;

  it("se tend deux fois plus vite que l'arc, et se recharge plus vite", () => {
    expect(SLING.charge!.time).toBeLessThanOrEqual(BOW.charge!.time / 2);
    expect(SLING.reload).toBeLessThan(BOW.reload);
  });

  it("fait moins mal que l'arc : à fond, une tête ne suffit pas, deux oui", () => {
    const { foe, shoot } = setup(SLING);
    shoot(HEAD);
    expect(foe.alive).toBe(true);
    expect(foe.health).toBeLessThan(FIGHT.health);
    foe.safe = 0;
    Object.assign(foe.body, { x: 0, z: -1 });
    shoot(HEAD);
    expect(foe).toMatchObject({ alive: false, fatal: "head" });
  });

  it("ne tue pas d'un coup, même du plus haut", () => {
    const dart = { id: 1, def: SLING, power: 1, floor: 50 };
    expect(damageOf(dart, 0) * ZONES.head.damage).toBeLessThan(FIGHT.health);
  });

  it("demande trois cailloux dans le corps", () => {
    const { foe, shoot } = setup(SLING);
    shoot(BELLY);
    const lost = FIGHT.health - foe.health;
    expect(lost).toBeGreaterThanOrEqual(34);
    expect(lost).toBeLessThan(50);
  });

  it("retombe plus que la flèche", () => {
    const drop = (def: WeaponDef) => {
      const { foe, events, shoot } = setup(def);
      foe.body.x = 8;
      shoot(0);
      const strike = events.find((e) => e.type === "strike");
      return strike?.type === "strike" ? 1.62 - strike.hit.y : NaN;
    };
    expect(drop(SLING)).toBeGreaterThan(drop(BOW) * 1.5);
    expect(drop(SLING)).toBeLessThan(1.6);
  });

  it("se ramasse dans la salle", () => {
    expect(ROOM.pickups.some(({ gives }) => gives === SLING)).toBe(true);
  });

  it("laisse le bot choisir l'arc de loin et le revolver de près", () => {
    const held = (gap: number) => {
      const world = createWorld(ROOM, { bots: ["rosa"], seed: 3 });
      const [me, bot] = world.fighters as [typeof world.me, typeof world.me];
      give(bot, BOW);
      give(bot, SLING);
      let swaps = 0;
      for (let i = 0; i < 1.5 / DT; i++) {
        me.safe = 0;
        me.health = FIGHT.health;
        Object.assign(me.body, { x: 5, y: 0, z: 7 });
        Object.assign(bot.body, { x: 5 - gap, y: 0, z: 7 });
        if (i === 0) {
          bot.body.yaw = -Math.PI / 2;
        }
        stepWorld(
          world,
          still,
          DT,
          (e) => (swaps += e.type === "swap" ? 1 : 0),
        );
      }
      expect(swaps).toBeLessThan(4);
      return bot.weapon.def;
    };
    expect(held(4)).toBe(REVOLVER);
    expect(held(14)).toBe(BOW);
  });
});
