import { ARMS } from "./armory";
import { damageOf } from "./arrows";
import { FIGHT } from "./fighter";
import { LARSEN } from "./larsen";
import { Block, ROOM } from "./room";
import { WeaponDef, areaOf, createWeapon, damageAt } from "./weapon";
import { applyEvent, packEvent } from "./wire";
import { PlayerInput, WorldEvent, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const roof: Block = { look: "wall", min: [-12, 4, -9], max: [12, 4.4, 9] };
const HALL = { ...ROOM, blocks: [...ROOM.blocks, roof] };

/** Face à quelqu'un d'immobile, `gap` mètres devant ; un troisième, loin */
function duel(def: WeaponDef, gap: number, mirror = false) {
  const world = createWorld(HALL, { bots: ["rosa", "noel"], mirror });
  const [me, foe, third] = world.fighters;
  const events: WorldEvent[] = [];
  for (const f of world.fighters) {
    f.brain = null;
    f.safe = 0;
  }
  me!.weapon = createWeapon(def);
  Object.assign(me!.body, { x: 0, y: 0, z: 7 });
  Object.assign(foe!.body, { x: 0, y: 0, z: 7 - gap });
  Object.assign(third!.body, { x: -10, y: 0, z: 7 });
  const go = (seconds: number, over: Partial<PlayerInput> = {}) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      stepWorld(world, { ...still, ...over }, DT, (e) => events.push(e));
    }
  };
  const of = <T extends WorldEvent["type"]>(type: T) =>
    events.filter(
      (e): e is Extract<WorldEvent, { type: T }> => e.type === type,
    );
  return { world, me: me!, foe: foe!, third: third!, go, of };
}

describe("le micro", () => {
  it("frappe vite et fait peu de mal", () => {
    const { mic, bat } = ARMS;
    expect(mic.melee).toBe(true);
    expect(mic.interval).toBeLessThan(bat.interval);
    expect(mic.damage).toBeLessThan(bat.damage);
  });

  it("armé à fond, repousse ceux qui sont devant, même hors de portée", () => {
    const { foe, third, go, of } = duel(ARMS.mic, 3.6);
    go(ARMS.mic.windup!.time + 0.1, { fire: true });
    go(0.5);
    expect(of("larsen")).toHaveLength(1);
    expect(foe.body.z).toBeLessThan(7 - 3.6 - 0.5);
    // (le larsen pousse, il ne blesse pas)
    expect(foe.health).toBe(FIGHT.health);
    expect(third.body.x).toBeCloseTo(-10, 1);
  });

  it("ne pousse personne d'un coup bref, ni au-delà de son souffle", () => {
    const near = duel(ARMS.mic, 3.6);
    near.go(DT, { fire: true });
    near.go(0.5);
    expect(near.of("larsen")).toHaveLength(0);
    const far = duel(ARMS.mic, LARSEN.reach + 0.6);
    far.go(ARMS.mic.windup!.time + 0.1, { fire: true });
    far.go(0.5);
    expect(far.foe.body.z).toBeCloseTo(7 - LARSEN.reach - 0.6, 2);
  });

  it("en ligne, celui qui est poussé l'est sur son appareil", () => {
    const { world, go, of } = duel(ARMS.mic, 3.6);
    go(ARMS.mic.windup!.time + 0.1, { fire: true });
    go(DT);
    const wire = JSON.parse(JSON.stringify(packEvent(world, of("shot")[0]!)));
    const guest = duel(ARMS.mic, 3.6, true);
    guest.me.remote = true;
    guest.foe.remote = false;
    const heard: string[] = [];
    applyEvent(guest.world, wire, (e) => heard.push(e.type));
    expect(heard).toContain("larsen");
    // (chez lui, chacun ne déplace que son propre corps : l'élan suffit)
    expect(guest.foe.body.vz).toBeLessThan(-4);
  });
});

describe("le lance-peluches", () => {
  const { plush } = ARMS;

  it("cogne de près, chatouille de loin", () => {
    const dart = { id: 1, def: plush, power: 1, floor: 0 };
    expect(damageOf(dart, 0, 2)).toBe(plush.damage);
    expect(damageOf(dart, 0, 30)).toBeLessThan(plush.damage * 0.3);
    expect(damageOf(dart, 0, 12)).toBe(damageAt(plush, 12));
    expect(areaOf(plush)).toBe(0);
  });

  it("demande deux peluches dans le ventre", () => {
    expect(plush.damage * 0.8).toBeLessThan(FIGHT.health);
    expect(plush.damage * 0.8 * 2).toBeGreaterThan(FIGHT.health);
  });

  it("touche ce qui est devant, selon la distance", () => {
    const { foe, go, of } = duel(plush, 3);
    go(DT, { fire: true, pitch: -0.1 });
    go(0.6);
    expect(of("strike")[0]!.hit.fighter).toBe(foe);
    expect(foe.health).toBeCloseTo(FIGHT.health - plush.damage * 0.8, 5);
  });

  it("rebondit deux fois, puis s'arrête", () => {
    const { world, go, of } = duel(plush, 6);
    Object.assign(world.fighters[1]!.body, { x: 10, z: 7 });
    go(DT, { fire: true, pitch: -0.5 });
    go(4);
    expect(of("bounce")).toHaveLength(2);
    expect(world.arrows.some(({ live }) => live)).toBe(false);
  });
});
