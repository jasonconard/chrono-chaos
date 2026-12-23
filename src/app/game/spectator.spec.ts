import { castRay } from "../sim/ray";
import { ROOM } from "../sim/room";
import { createWorld } from "../sim/world";
import { Spectator } from "./spectator";

const setup = () => {
  const rules = { mode: "survival", lives: 1 } as const;
  const bots = ["rosa", "goro", "nyx"] as const;
  const world = createWorld(ROOM, { bots, rules });
  world.me.alive = false;
  world.me.deaths = 1;
  world.me.killer = world.fighters[2]!;
  return { world, spectator: new Spectator(world) };
};

describe("le spectateur", () => {
  it("suit d'abord son vainqueur, puis les autres à la demande", () => {
    const { world, spectator } = setup();
    expect(spectator.who).toBe(world.fighters[2]);
    spectator.next();
    expect(spectator.who).toBe(world.fighters[3]);
    spectator.next();
    // (jamais soi-même)
    expect(spectator.who).toBe(world.fighters[1]);
  });

  it("passe à un autre quand le sien est éliminé", () => {
    const { world, spectator } = setup();
    const seen = world.fighters[2]!;
    Object.assign(seen, { alive: false, deaths: 1, since: 0.5 });
    spectator.step(0.1);
    // (le temps de voir sa chute)
    expect(spectator.who).toBe(seen);
    seen.since = 3;
    spectator.step(0.1);
    expect(spectator.who).toBe(world.fighters[3]);
  });

  it("filme derrière lui, sans passer dans les murs", () => {
    const { world, spectator } = setup();
    const { body } = world.fighters[2]!;
    const south = { x: 0, y: 1.5, z: 0, dx: 0, dy: 0, dz: 1 };
    const wall = castRay(south, ROOM.blocks, [], 60)!.z;
    for (const [z, far] of [
      [0, 3],
      // (dos au mur du fond)
      [wall - 1, 1],
    ] as const) {
      Object.assign(body, { x: 0, y: 0, z, yaw: 0 });
      for (let i = 0; i < 120; i++) {
        spectator.step(1 / 60);
      }
      const { eye, aim } = spectator;
      const back = eye.z - body.z;
      expect(back).toBeGreaterThan(0);
      expect(aim.z).toBeLessThan(eye.z);
      expect(eye.y).toBeGreaterThan(1.4);
      expect(far === 3 ? back > 2.4 : eye.z < wall).toBe(true);
    }
  });
});
