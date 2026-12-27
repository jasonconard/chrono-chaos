import { ALLEY } from "./alley";
import { CATS_RULE, provoke } from "./cats";
import { revive } from "./fighter";
import type { Block, Room } from "./room";
import { WorldEvent, createWorld, restart, stepWorld } from "./world";

const DT = 1 / 60;
const still = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const slab = (min: Block["min"], max: Block["max"]): Block => ({
  ...{ look: "plank" as const, min, max },
});
const FLOOR = slab([-40, -1, -40], [40, 0, 40]);
const PERCH = slab([-0.5, 0, -8.5], [0.5, 1.1, -7.5]);

/** Un joueur tourné vers un chat perché à `far` mètres */
function meet(more: Block[] = [], options = {}, far = 8) {
  const spot = { x: 0, y: 0, z: far - 8, yaw: 0 };
  const room = {
    ...{ id: "alley", blocks: [FLOOR, PERCH, ...more], targets: [] },
    ...{ spawn: spot, pickups: [], kits: [] },
    spawns: [spot, { x: 30, y: 0, z: 30, yaw: 0 }],
    cats: [[0, 1.1, -8, 0]],
  } as unknown as Room;
  const world = createWorld(room, { bots: ["rosa"], ...options });
  const { me } = world;
  const other = world.fighters[1]!;
  // (l'autre ne vient pas s'en mêler)
  Object.assign(other, { alive: false, since: -999 });
  revive(me, spot);
  me.safe = 0;
  const log: WorldEvent[] = [];
  const emit = (event: WorldEvent) => log.push(event);
  const go = (seconds: number, input = () => still) => {
    for (let i = 0; i < seconds / DT; i++) {
      stepWorld(world, input(), DT, emit);
    }
  };
  /** Une balle, à `aside` mètres du chat */
  const shoot = (aside = 0) => {
    const ray = { x: aside, y: 1.4, z: far - 8, dx: 0, dy: 0, dz: -1 };
    provoke(world, me, ray, 60, emit);
  };
  const count = (type: WorldEvent["type"]) =>
    log.filter((event) => event.type === type).length;
  return { world, me, other, go, shoot, count, log, cat: world.cats[0]! };
}

describe("les chats de Bourbon Alley", () => {
  it("y sont, et restent assis tant qu'on les laisse tranquilles", () => {
    expect(ALLEY.cats!.length).toBeGreaterThan(5);
    const { go, me, cat, shoot } = meet();
    shoot(2);
    go(5);
    expect(cat.mode).toBe("sit");
    expect(me.health).toBe(100);
  });

  it("sautent au visage de qui leur tire dessus, puis griffent et repartent", () => {
    const { go, me, cat, shoot, count } = meet();
    shoot();
    expect(cat.mode).toBe("crouch");
    go(CATS_RULE.crouch + 0.05);
    expect(cat.mode).toBe("leap");
    expect(me.health).toBe(100);
    go(1);
    expect(cat.mode).toBe("cling");
    expect(count("pounce")).toBe(1);
    go(CATS_RULE.cling + CATS_RULE.home + 0.1);
    expect(count("hurt")).toBe(CATS_RULE.scratches.length);
    expect(me.health).toBeGreaterThan(10);
    expect(me.health).toBeLessThan(60);
    expect(cat).toMatchObject({ mode: "sit", x: 0, y: 1.1, z: -8 });
  });

  it("peuvent tuer, sans que personne y gagne", () => {
    const { go, me, other, shoot, log } = meet();
    me.health = 20;
    shoot();
    go(2);
    expect(me.alive).toBe(false);
    expect([me.kills, me.deaths, other.kills]).toEqual([0, 1, 0]);
    expect(log.filter((e) => e.type === "hurt").at(-1)).toMatchObject({
      ...{ cat: true, dead: true },
    });
  });

  it("ne tuent pas d'un seul coup de griffe, même quand un tir tue", () => {
    const { go, me, shoot, count } = meet([], { rules: { lethal: true } });
    shoot();
    go(4);
    expect(count("hurt")).toBe(CATS_RULE.scratches.length);
    expect(me.alive).toBe(true);
  });

  it("abandonnent si l'on se cache derrière un mur", () => {
    const { go, me, cat, shoot } = meet([slab([2, 0, -4], [6, 4, -3.6])]);
    shoot();
    me.body.x = 7;
    go(3);
    expect(cat.mode).toBe("sit");
    expect(me.health).toBe(100);
  });

  it("lâchent prise quand on glisse", () => {
    const { go, cat, shoot, count } = meet([], {}, 20);
    shoot();
    // (il court, puis s'accroupit en pleine course dès qu'il l'a sur le nez)
    go(4, () => ({ ...still, moveY: 1, crouch: cat.mode === "cling" }));
    expect(count("pounce")).toBe(1);
    expect(count("hurt")).toBeLessThan(2);
  });

  it("boudent ensuite, et tout s'oublie à la partie suivante", () => {
    const { go, cat, shoot, world } = meet();
    shoot();
    go(5);
    expect(cat.mode).toBe("sit");
    shoot();
    expect(cat.mode).toBe("sit");
    go(CATS_RULE.sulk);
    shoot();
    expect(cat.mode).toBe("crouch");
    restart(world);
    expect(cat).toMatchObject({ mode: "sit", prey: null, sulk: 0 });
  });

  it("ne s'en prennent pas à qui est trop loin", () => {
    const { shoot, cat } = meet([], {}, CATS_RULE.reach + 4);
    shoot();
    expect(cat.mode).toBe("sit");
  });

  it("attendent l'hôte chez un invité", () => {
    const { cat, shoot } = meet([], { mirror: true });
    shoot();
    expect(cat.mode).toBe("sit");
  });
});
