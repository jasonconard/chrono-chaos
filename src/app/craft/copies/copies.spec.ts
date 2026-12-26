import { MAPS } from "../../sim/maps";
import type { Blueprint } from "../blueprint";
import { inspect } from "../check";
import { readBlueprint } from "../read";
import { COPIES, type CopyId } from ".";

const ids = Object.keys(COPIES) as CopyId[];

describe("les cartes du jeu refaites en modules", () => {
  const plans = new Map<CopyId, Blueprint>();
  beforeAll(async () => {
    for (const id of ids) {
      plans.set(id, await COPIES[id]());
    }
  });

  it("portent le nom de l'originale", () => {
    for (const [id, plan] of plans) {
      expect(plan.name).toBe(MAPS[id].name);
    }
  });

  it("se relisent sans rien perdre", () => {
    for (const plan of plans.values()) {
      expect(readBlueprint(JSON.parse(JSON.stringify(plan)))).toEqual(plan);
    }
  });

  it("se jouent dans tous les modes, sans défaut", () => {
    for (const [id, plan] of plans) {
      const { faults, modes } = inspect(plan);
      expect(faults, id).toEqual([]);
      expect(modes.length, id).toBe(11);
    }
  });
});
