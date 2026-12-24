import { ARENAS } from "./arenas";
import { STEP } from "./fixed-loop";
import { createWorld, stepWorld } from "./world";

const IDLE = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};

describe("Bots et armes posées", () => {
  it("vont s'équiper : tout le set sert dans la partie", () => {
    const world = createWorld(ARENAS.town, {
      bots: ["rosa", "noel", "hana", "eddie", "roxy", "katya", "juno"],
      set: ["nine", "ninepair", "uzi", "sniper", "launcher"],
      seed: 3,
      rules: { goal: 999, time: 120 },
    });
    // (sans le joueur : il resterait planté là)
    Object.assign(world.me, { remote: true, alive: false, since: -1e9 });
    let picks = 0;
    const used = new Set<string>();
    for (let i = 0; i < 60 / STEP; i++) {
      stepWorld(world, IDLE, STEP, (event) => {
        picks += event.type === "pick" ? 1 : 0;
      });
      world.fighters.forEach((f) => used.add(f.weapon.def.id));
    }
    expect(picks).toBeGreaterThanOrEqual(7);
    expect(used.size).toBeGreaterThanOrEqual(4);
  }, 30000);
});
