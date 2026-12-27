import { mendPanes } from "./glass";
import { castRay } from "./ray";
import { TOWN } from "./town";
import { findVault } from "./vault";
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
const { panes = [] } = TOWN;

function setup() {
  const world = createWorld(TOWN, { bots: ["rosa"] });
  world.fighters.forEach((one) => (one.brain = null));
  const log: WorldEvent[] = [];
  const go = (seconds: number, input: Partial<PlayerInput> = {}) => {
    for (let i = 0; i < seconds / DT; i++) {
      stepWorld(world, { ...still, ...input }, DT, (e) => log.push(e));
    }
  };
  /** Face à une fenêtre de l'ouest du saloon, à l'étage */
  const at = world.panes.findIndex((p) => p.x < -13 && p.z > -9);
  const pane = world.panes[at]!;
  Object.assign(world.me.body, { x: pane.x + 1.2, y: 3.8, z: pane.z });
  const seen = () => log.filter(({ type }) => type === "shatter");
  return { world, go, at, pane, seen };
}

describe("les vitres", () => {
  it("sont chacune dans une ouverture, libre des deux côtés", () => {
    expect(panes.length).toBeGreaterThan(12);
    for (const { x, y, z, along, wide, high } of panes) {
      for (const [side, up] of [
        [0, 0],
        [0.45, 0.45],
        [-0.45, -0.45],
      ] as const) {
        const [dx, dz] = along === "x" ? [0, 1] : [1, 0];
        const from = {
          x: x - dx * 0.3 + (along === "x" ? side * wide : 0),
          y: y + up * high,
          z: z - dz * 0.3 + (along === "z" ? side * wide : 0),
        };
        const ray = { ...from, dx, dy: 0, dz };
        expect([x, z, castRay(ray, TOWN.blocks, [], 0.6)]).toEqual([
          ...[x, z, null],
        ]);
      }
    }
  });

  it("éclatent au premier tir, qui continue sa route", () => {
    const { go, at, pane, seen, world } = setup();
    go(DT, { yaw: Math.PI / 2, fire: true });
    expect(pane.broken).toBe(true);
    expect(seen()).toEqual([
      {
        ...{ type: "shatter", at, by: world.me },
        ...{ dx: expect.closeTo(-1), dz: expect.closeTo(0) },
      },
    ]);
    go(1, { yaw: Math.PI / 2, fire: true });
    expect(seen()).toHaveLength(1);
    expect(world.panes.filter(({ broken }) => broken)).toHaveLength(1);
  });

  it("restent entières quand on tire à côté", () => {
    const { go, seen } = setup();
    go(DT, { yaw: Math.PI / 2 + 0.7, fire: true });
    expect(seen()).toHaveLength(0);
  });

  it("éclatent quand on saute à travers, et on retombe dans la rue", () => {
    const { world, go, pane, seen } = setup();
    Object.assign(world.me.body, { x: pane.x + 0.8 });
    expect(findVault(world.me.body, -1, 0, TOWN.blocks)).not.toBeNull();
    go(DT, { yaw: Math.PI / 2, jump: true });
    go(2, { yaw: Math.PI / 2 });
    expect(seen()).toHaveLength(1);
    expect(world.me.body.x).toBeLessThan(-13.6);
    expect(world.me.body.y).toBeLessThan(0.5);
  });

  it("reviennent à la partie suivante", () => {
    const { world, go, pane } = setup();
    go(DT, { yaw: Math.PI / 2, fire: true });
    restart(world);
    expect(pane.broken).toBe(false);
  });

  it("se cassent une seule fois chez les autres joueurs", () => {
    const [host, guest] = [setup(), setup()];
    host.go(DT, { yaw: Math.PI / 2, fire: true });
    const wire = packEvent(host.world, host.seen()[0]!)!;
    expect(applyEvent(guest.world, wire)).toMatchObject({ at: host.at });
    expect(guest.pane.broken).toBe(true);
    expect(applyEvent(guest.world, wire)).toBeNull();
    mendPanes(guest.world.panes);
    expect(applyEvent(guest.world, ["shatter", 999, 0, 1])).toBeNull();
    expect(applyEvent(guest.world, ["shatter", "x", 0, 1])).toBeNull();
  });
});
