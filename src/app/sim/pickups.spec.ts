import { give } from "./arsenal";
import { PICKUP } from "./pickups";
import { ROOM } from "./room";
import { BOW, PAIR, REVOLVER, createWeapon, stepWeapon } from "./weapon";
import {
  PlayerInput,
  WorldEvent,
  createWorld,
  hurt,
  restart,
  stepWorld,
} from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};

const setup = (mirror = false) => {
  const world = createWorld(ROOM, { bots: ["rosa"], mirror });
  world.fighters.forEach((f) => (f.brain = null));
  const events: WorldEvent[] = [];
  const go = (seconds: number) => {
    for (let i = 0; i < seconds / DT; i++) {
      stepWorld(world, still, DT, (e) => events.push(e));
    }
  };
  const spot = world.pickups[0]!;
  const stand = (i: number) => {
    const { x, y, z } = spot;
    Object.assign(world.fighters[i]!.body, { x, y, z });
  };
  return { world, events, go, spot, stand };
};

describe("deuxième revolver", () => {
  it("se ramasse en passant dessus, et donne la paire chargée", () => {
    const { world, events, go, stand } = setup();
    expect(world.me.weapon.def).toBe(REVOLVER);
    stand(0);
    go(DT);
    expect(world.me.weapon).toMatchObject({ def: PAIR, ammo: PAIR.magazine });
    expect(events).toContainEqual({
      ...{ type: "pick", who: world.me, at: 0, hand: true },
    });
  });

  it("peut être un arc, à prendre même quand on a la paire", () => {
    const { world, go } = setup();
    world.me.weapon = createWeapon(PAIR);
    const at = world.pickups.findIndex((p) => p.gives === BOW);
    const { x, y, z } = world.pickups[at]!;
    Object.assign(world.me.body, { x, y, z });
    go(DT);
    expect(world.me.weapon).toMatchObject({ def: BOW, ammo: 1 });
    expect(world.pickups[at]!.wait).toBeGreaterThan(0);
  });

  it("ne reprend pas une arme déjà dans son sac", () => {
    const { world, go, spot, stand } = setup();
    give(world.me, PAIR);
    give(world.me, BOW);
    stand(0);
    go(0.3);
    expect(spot.wait).toBe(0);
    expect(world.me.weapon.def).toBe(BOW);
  });

  it("revient après un moment, pas avant", () => {
    const { world, go, stand } = setup();
    stand(0);
    go(DT);
    world.me.body.x += 3;
    stand(1);
    go(PICKUP.back - 1);
    expect(world.fighters[1]!.weapon.def).toBe(REVOLVER);
    go(1.1);
    expect(world.fighters[1]!.weapon.def).toBe(PAIR);
  });

  it("reste au sol pour celui qui a déjà la paire", () => {
    const { world, go, stand, spot } = setup();
    world.me.weapon = createWeapon(PAIR);
    stand(0);
    go(0.5);
    expect(spot.wait).toBe(0);
  });

  it("se perd en mourant, et la salle est regarnie à la revanche", () => {
    const { world, go, stand, spot } = setup();
    stand(0);
    go(DT);
    world.me.safe = 0;
    hurt(world, world.me, world.fighters[1]!, "head", "R", 999, () => 0);
    go(3.3);
    expect(world.me.weapon.def).toBe(REVOLVER);
    expect(spot.wait).toBeGreaterThan(0);
    restart(world);
    expect(spot.wait).toBe(0);
  });

  it("n'est donné que par l'hôte", () => {
    const { world, go, stand } = setup(true);
    stand(0);
    go(0.2);
    expect(world.me.weapon.def).toBe(REVOLVER);
  });
});

describe("paire de revolvers", () => {
  it("tire bien plus de balles dans le même temps", () => {
    const count = (def: typeof PAIR) => {
      const w = createWeapon(def);
      let shots = 0;
      for (let i = 0; i < 1.9 / DT; i++) {
        shots += stepWeapon(w, true, false, DT) === "shot" ? 1 : 0;
      }
      return shots;
    };
    expect(count(PAIR)).toBeGreaterThanOrEqual(count(REVOLVER) * 1.6);
  });
});
