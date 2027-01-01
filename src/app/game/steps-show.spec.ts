import { createWorld } from "../sim/world";
import { ARENAS } from "../sim/arenas";
import { StepsShow } from "./steps-show";

type Heard = [tread: string, volume: number, pan: number, rate?: number];

function start(other: "rosa" | "kenji" = "rosa") {
  const world = createWorld(ARENAS.karaoke, { bots: [other] });
  const heard: Heard[] = [];
  const keys = vi.fn();
  const sounds = { tread: (...all: Heard) => void heard.push(all), keys };
  const show = new StepsShow(world, sounds, false);
  /** Fait courir quelqu'un le long de l'avenue, à cette distance du joueur */
  const run = (at: number, z: number) => {
    const { body } = world.fighters[at]!;
    Object.assign(body, { x: 3.5, y: -0.12, z, grounded: true });
    for (let i = 0; i < 40; i++) {
      body.x += 6.5 / 60;
      show.update(1 / 60, world.me);
    }
    return heard.splice(0);
  };
  return { world, run, keys };
}

describe("les pas entendus", () => {
  it("fait tinter les clés d'un garde un pas sur deux, et de personne d'autre", () => {
    const guard = start("kenji");
    Object.assign(guard.world.me.body, { x: 5, y: -0.12, z: 2 });
    const steps = guard.run(1, 0).length + guard.run(1, 0).length;
    expect(steps).toBeGreaterThan(1);
    expect(guard.keys).toHaveBeenCalledTimes(Math.floor(steps / 2));
    expect(guard.keys.mock.calls[0]![0]).toBe("kenji");
    const other = start();
    other.run(1, 0);
    expect(other.keys).not.toHaveBeenCalled();
  });

  it("joue les siens au milieu, à peine, sur la rue mouillée", () => {
    const { run } = start();
    const mine = run(0, -2);
    expect(mine.length).toBeGreaterThan(0);
    for (const [tread, volume, pan] of mine) {
      expect(["wet", "puddle"]).toContain(tread);
      expect(volume).toBeLessThan(0.25);
      expect(pan).toBe(0);
    }
  });

  it("place ceux d'un autre, et se tait quand il est accroupi, loin ou mort", () => {
    const { world, run } = start();
    const { me } = world;
    const other = world.fighters[1]!;
    Object.assign(me.body, { x: 5, y: -0.12, z: 2, yaw: 0, grounded: true });
    const near = run(1, 0);
    expect(near.length).toBeGreaterThan(0);
    expect(near[0]![1]).toBeGreaterThan(0.3);
    me.body.z = 60;
    expect(run(1, 0)).toEqual([]);
    me.body.z = 2;
    other.body.stance.mode = "crouch";
    expect(run(1, 0)).toEqual([]);
    other.body.stance.mode = "stand";
    other.alive = false;
    expect(run(1, 0)).toEqual([]);
  });

  it("ne crépite pas quand toute une foule court", () => {
    const bots = ["rosa", "hana", "reiko", "barnabe", "girolle"] as const;
    const world = createWorld(ARENAS.karaoke, { bots });
    let heard = 0;
    const sounds = { tread: () => void heard++, keys: vi.fn() };
    const show = new StepsShow(world, sounds, false);
    world.fighters.forEach(({ body }, i) =>
      Object.assign(body, { x: i * 0.4, y: -0.12, z: 0, grounded: true }),
    );
    for (let i = 0; i < 120; i++) {
      world.fighters.slice(1).forEach(({ body }, n) => {
        body.x += (4 + n * 0.5) / 60;
      });
      show.update(1 / 60, world.me);
    }
    // (sans limite, une trentaine : ils partent ensemble, et leurs pas se couvrent)
    expect(heard).toBeGreaterThan(5);
    expect(heard).toBeLessThan(24);
  });
});
