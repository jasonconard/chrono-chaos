import { ROOM, Room } from "./room";
import { rayBlock } from "./ray";
import { TARGET } from "./targets";
import { PlayerInput, WorldEvent, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const range: Room = {
  id: "hall",
  blocks: [{ look: "floor", min: [-9, -1, -20], max: [9, 0, 9] }],
  spawn: { x: 0, y: 0, z: 0, yaw: 0 },
  spawns: [],
  targets: [{ x: 0, y: 0, z: -6, yaw: 0 }],
  pickups: [],
};
const setup = (room: Room) => {
  const world = createWorld(room);
  const events: WorldEvent[] = [];
  const go = (input: Partial<PlayerInput>, steps = 1) => {
    for (let i = 0; i < steps; i++) {
      stepWorld(world, { ...still, ...input }, DT, (e) => events.push(e));
    }
  };
  return { world, events, go };
};

describe("stepWorld", () => {
  it("abat la cible visée et compte le point", () => {
    const { world, events, go } = setup(range);
    go({ fire: true, pitch: Math.atan2(TARGET.center - 1.6, 6) });
    expect(events[0]).toMatchObject({ type: "shot", down: true });
    expect(world.downs).toBe(1);
  });

  it("tire là où pointe la main, pas là où l'on regarde", () => {
    const { world, events, go } = setup(range);
    const { center: y } = TARGET;
    const aim = { x: 0.3, y, z: -1, dx: 0, dy: 0, dz: -1 };
    go({ fire: true, yaw: Math.PI / 2, aim });
    expect(events[0]).toMatchObject({ type: "shot", hit: { x: 0.3, y } });
    expect(world.targets[0]!.health).toBeLessThan(TARGET.health);
    go({}, 40);
    events.length = 0;
    go({ fire: true, yaw: Math.PI / 2 });
    expect(events[0]).toMatchObject({ type: "shot", hit: null });
  });

  it("fait « clic » une fois par pression, chargeur vide", () => {
    const { world, events, go } = setup(range);
    const clicks = () => events.filter(({ type }) => type === "click").length;
    world.me.weapon.ammo = 0;
    go({ fire: true }, 10);
    expect(clicks()).toBe(1);
    go({});
    go({ fire: true });
    expect(clicks()).toBe(2);
    world.me.weapon.reloading = 0;
    world.me.weapon.ammo = 6;
    go({});
    go({ fire: true });
    expect(clicks()).toBe(2);
  });

  it("signale l'endroit touché quand on tire à côté", () => {
    const { world, events, go } = setup(range);
    go({ fire: true, pitch: -0.5 });
    const shot = events[0]!;
    expect(shot.type === "shot" && shot.hit?.y).toBeCloseTo(0, 6);
    expect(world.downs).toBe(0);
  });

  it("ne laisse pas passer à travers une cible debout", () => {
    const { world, go } = setup(range);
    go({ moveY: 1 }, 120);
    expect(world.me.body.z).toBeGreaterThan(-6);
  });

  it("pose toutes les cibles de la salle à l'air libre", () => {
    for (const { x, y, z, yaw } of ROOM.targets) {
      const nx = Math.sin(yaw);
      const nz = Math.cos(yaw);
      const ray = { x, y: y + TARGET.center, z, dx: nx, dy: 0, dz: nz };
      for (const block of ROOM.blocks) {
        const hit = rayBlock(ray, block);
        expect(hit === null || hit.t > 1.5).toBe(true);
      }
    }
  });

  it("ne cherche les chemins des bots que si quelqu'un les demande", () => {
    let asked = 0;
    const room: Room = {
      ...range,
      get leap() {
        asked++;
        return 1;
      },
    };
    const { world, go } = setup(room);
    go({ moveY: 1 }, 10);
    expect(asked).toBe(0);
    const { nav } = world;
    expect(nav.walkable(0, 0, 0)).toBe(true);
    expect(world.nav).toBe(nav);
    expect(asked).toBe(1);
  });
});
