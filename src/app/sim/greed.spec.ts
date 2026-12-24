import { ARENAS } from "./arenas";
import { STEP } from "./fixed-loop";
import { createWorld, stepWorld } from "./world";

const IDLE = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};

describe("Bots et armes posées", () => {
  it("vont s'équiper : tout le set sert dans la partie", () => {
    let picks = 0;
    const used = new Set<string>();
    // (d'une partie à l'autre, de 2 à 7 armes ramassées : on compte sur huit)
    for (let seed = 1; seed <= 8; seed++) {
      const world = createWorld(ARENAS.town, {
        bots: ["rosa", "noel", "hana", "eddie", "roxy", "katya", "juno"],
        set: ["nine", "ninepair", "uzi", "sniper", "launcher"],
        seed,
        rules: { goal: 999, time: 120 },
      });
      // (sans le joueur : il resterait planté là)
      Object.assign(world.me, { remote: true, alive: false, since: -1e9 });
      for (let i = 0; i < 60 / STEP; i++) {
        stepWorld(world, IDLE, STEP, (event) => {
          picks += event.type === "pick" ? 1 : 0;
        });
        world.fighters.forEach((f) => used.add(f.weapon.def.id));
      }
    }
    expect(used.size).toBeGreaterThanOrEqual(5);
    expect(picks).toBeGreaterThanOrEqual(26);
  }, 30000);
});
