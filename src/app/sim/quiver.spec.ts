import { ARMS } from "./armory";
import { give } from "./arsenal";
import { STUCK } from "./quiver";
import { ROOM } from "./room";
import { BOW, SLING, WeaponDef } from "./weapon";
import { applyEvent, packEvent } from "./wire";
import {
  PlayerInput,
  WorldEvent,
  createWorld,
  restart,
  stepWorld,
} from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};

/** Tire une fois vers le sol devant soi, puis attend */
function setup(def: WeaponDef = BOW, mirror = false) {
  const world = createWorld(ROOM, { bots: ["rosa"], mirror });
  world.fighters.forEach((f) => (f.brain = null));
  Object.assign(world.fighters[1]!.body, { x: -9, y: 1.2, z: -7 });
  Object.assign(world.me.body, { x: 0, y: 0, z: 7.5 });
  give(world.me, def);
  const log: WorldEvent[] = [];
  const go = (seconds: number, input: Partial<PlayerInput> = {}) => {
    for (let i = 0; i < seconds / DT; i++) {
      const wish = { ...still, pitch: -0.4, ...input };
      stepWorld(world, wish, DT, (e) => log.push(e));
    }
  };
  const shoot = () => {
    go(0.6, { fire: true });
    go(1.6);
  };
  const planted = () => world.stuck.filter(({ left }) => left > 0);
  const walk = (id = 0) => {
    const { x, z } = planted()[0]!;
    Object.assign(world.fighters[id]!.body, { x, y: 0, z: z + 0.5 });
    go(DT * 2);
  };
  return { world, log, go, shoot, planted, walk };
}

describe("les flèches plantées", () => {
  it.each([BOW, ARMS.crossbow])("se reprennent en passant : $id", (def) => {
    const { world, log, shoot, planted, walk } = setup(def);
    shoot();
    expect(planted()).toHaveLength(1);
    const { spare } = world.me.weapon;
    expect(spare).toBe(def.spare - 1);
    walk();
    expect(planted()).toHaveLength(0);
    expect(world.me.weapon.spare).toBe(spare + 1);
    expect(log.filter(({ type }) => type === "fetch")).toHaveLength(1);
  });

  it("laissent les cailloux, et ceux qui n'ont pas l'arme", () => {
    const pebble = setup(SLING);
    pebble.shoot();
    expect(pebble.planted()).toHaveLength(0);
    const { shoot, planted, walk } = setup();
    shoot();
    walk(1);
    expect(planted()).toHaveLength(1);
  });

  it("restent là quand la réserve est pleine", () => {
    const { world, shoot, planted, walk } = setup();
    shoot();
    world.me.weapon.spare = BOW.spare;
    walk();
    expect(planted()).toHaveLength(1);
  });

  it("ne s'attrapent pas à travers un mur", () => {
    const { world, go, planted } = setup();
    world.me.weapon.spare = 3;
    const wall = { def: BOW, x: 0, y: 1, z: 5, nx: 0, nz: -1, left: 10 };
    Object.assign(world.stuck[0]!, wall);
    Object.assign(world.me.body, { x: 0, y: 0, z: 5.7 });
    go(0.1);
    expect(planted()).toHaveLength(1);
    Object.assign(world.me.body, { x: 0, y: 0, z: 4.4 });
    go(0.1);
    expect(planted()).toHaveLength(0);
  });

  it("disparaissent au bout d'un moment, et à la partie suivante", () => {
    const { world, shoot, go, planted } = setup();
    shoot();
    go(STUCK.stay);
    expect(planted()).toHaveLength(0);
    shoot();
    expect(planted()).toHaveLength(1);
    restart(world);
    expect(planted()).toHaveLength(0);
  });

  it("sont rendues par l'hôte seul, chez tout le monde", () => {
    const [host, guest] = [setup(), setup(BOW, true)];
    host.shoot();
    guest.shoot();
    guest.walk();
    expect(guest.planted()).toHaveLength(1);
    const { spare } = guest.world.me.weapon;
    host.walk();
    const event = host.log.find(({ type }) => type === "fetch")!;
    const wire = packEvent(host.world, event)!;
    expect(applyEvent(guest.world, wire)?.type).toBe("fetch");
    expect(guest.planted()).toHaveLength(0);
    expect(guest.world.me.weapon.spare).toBe(spare + 1);
    expect(applyEvent(guest.world, ["fetch", 0, 99, 0, 0, 0])).toBeNull();
    expect(applyEvent(guest.world, ["fetch", 0, 2, "x", 0, 0])).toBeNull();
  });
});
