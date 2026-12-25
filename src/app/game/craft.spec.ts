import type { Blueprint } from "../craft/blueprint";
import { SAMPLES } from "../craft/samples";
import { createWorld, stepWorld } from "../sim/world";
import { craftOf, craftRules, openCraft } from "./craft";
import { FIRST_RULES, MODE_NAMES, advised } from "./match-rules";
import type { GameMode } from "../sim/world";

const still = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const bare = (from: Blueprint): Blueprint => ({
  ...{ ...from, spawns: [], arms: [], kits: undefined },
});
const EMPTY: Blueprint = {
  ...{ version: 1, name: "Rien", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 20, d: 20 },
};

/** Ceux qui ne demandent ni zones, ni bases */
const MODES: readonly GameMode[] = [
  ...(["solo", "teams", "survival"] as const),
  ...(["countdown", "virus", "colossus"] as const),
];

describe("jouer sur sa carte", () => {
  const plans: Record<string, Blueprint> = {
    "une petite carte sans rien de posé": bare(SAMPLES.petite),
    "un terrain nu": EMPTY,
    "une grande cave sans escalier": {
      ...EMPTY,
      halls: [{ x: 0, z: 0, w: 20, d: 20, level: -1, dress: "cellar" }],
    },
    "une salle fermée, sans terrain": {
      ...EMPTY,
      ground: undefined,
      halls: [{ x: 0, z: 0, w: 8, d: 8, dress: "saloon" }],
    },
  };
  for (const [name, plan] of Object.entries(plans)) {
    it(`${name} : une minute, et personne sous le sol`, () => {
      const { room } = openCraft("essai", plan);
      const world = createWorld(room, {
        bots: ["cowboy", "rosa", "rascasse", "noel", "alba"],
        rules: { ...FIRST_RULES, time: Infinity, goal: 100 },
        seed: 3,
      });
      let low = 0;
      let went = 0;
      const before = world.fighters.map(({ body }) => ({ ...body }));
      for (let i = 0; i < 60 * 60; i++) {
        stepWorld(world, still, 1 / 60, () => undefined);
        for (const { id, body } of world.fighters) {
          low = Math.min(low, body.y);
          const { x, z } = before[id]!;
          went = Math.max(went, Math.hypot(body.x - x, body.z - z));
        }
      }
      expect(low).toBeGreaterThan(-0.05);
      // (et les bots se promènent)
      expect(went).toBeGreaterThan(3);
    }, 60_000);
  }

  it("va avec tous les modes qu'on lui laisse", () => {
    for (const mode of MODES) {
      const { room } = openCraft("essai", EMPTY);
      const world = createWorld(room, {
        bots: ["cowboy", "rosa", "rascasse", "noel", "alba"],
        rules: craftRules(advised(mode)),
        seed: 5,
      });
      for (let i = 0; i < 20 * 60; i++) {
        stepWorld(world, still, 1 / 60, () => undefined);
      }
      expect(world.fighters.every(({ body }) => body.y > -0.05)).toBe(true);
    }
  }, 60_000);

  it("complète la carte sans changer celle qu'on lui donne", () => {
    const plan = bare(SAMPLES.petite);
    const copy = structuredClone(plan);
    const craft = openCraft("abc", plan);
    expect(plan).toEqual(copy);
    expect(craft.id).toBe("abc");
    expect(craft.plan.spawns.length).toBeGreaterThanOrEqual(6);
    expect(craftOf(craft.room)).toBe(craft);
  });

  it("suit les règles de l'Arcade, sauf si le mode demande des zones ou des bases", () => {
    const kept = (Object.keys(MODE_NAMES) as GameMode[]).filter(
      (mode) => craftRules(advised(mode)).mode === mode,
    );
    expect(kept.sort()).toEqual([...MODES].sort());
    const teams = { ...advised("teams"), bots: 3, lethal: true };
    expect(craftRules(teams)).toEqual(teams);
    const zones = { ...advised("zones"), bots: 4 };
    expect(craftRules(zones)).toEqual({ ...FIRST_RULES, bots: 4 });
    expect(craftRules(null)).toEqual(FIRST_RULES);
  });
});
