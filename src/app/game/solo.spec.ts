import { ARENAS } from "../sim/arenas";
import { MAP_IDS } from "../sim/maps";
import { STEP } from "../sim/fixed-loop";
import { createWorld, stepWorld } from "../sim/world";
import { DEFAULT_SET } from "../sim/armory";
import { soloOf } from "./solo";

const STILL = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const loadout = { cast: "rosa", set: DEFAULT_SET, map: "town" } as const;

describe("la balade", () => {
  it("laisse seul dans la carte, sans fin de partie, avec les armes au sol", () => {
    for (const map of MAP_IDS) {
      const world = createWorld(ARENAS[map], soloOf(loadout, map, null, 4));
      expect(world.fighters).toHaveLength(1);
      expect(world.me.cast).toBe("rosa");
      expect(world.match).toBeNull();
      expect(world.targets).toHaveLength(0);
      expect(world.pickups.length).toBeGreaterThan(3);
    }
  });

  it("remet debout après une chute dans le vide", () => {
    const world = createWorld(ARENAS.tower, soloOf(loadout, "tower", null, 4));
    Object.assign(world.me.body, { x: 200, y: -40, z: 0 });
    const seen: string[] = [];
    for (let i = 0; i < 8 / STEP; i++) {
      stepWorld(world, STILL, STEP, ({ type }) => seen.push(type));
    }
    expect(seen).toContain("plunge");
    expect(seen).toContain("respawn");
    expect(world.me.alive).toBe(true);
  });
});
