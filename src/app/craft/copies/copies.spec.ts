import { MAPS, MAP_IDS, type MapId } from "../../sim/maps";
import type { Blueprint } from "../blueprint";
import { inspect } from "../check";
import { Lattice } from "../lattice";
import { readBlueprint } from "../read";
import { COPIES } from ".";

describe("les cartes du jeu refaites en modules", () => {
  const plans = new Map<MapId, Blueprint>();
  beforeAll(async () => {
    for (const id of MAP_IDS) {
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

  it("gardent la cour de Froidecuisse à ciel ouvert", () => {
    const castle = new Lattice(plans.get("castle")!);
    // (la fontaine, l'étal et la catapulte ; pas le balcon royal, qui couvre son entrée)
    for (const [i, j] of [
      [22, 21],
      [26, 26],
      [15, 22],
    ] as const) {
      expect(castle.roofed(0, i, j)).toBe(false);
    }
    expect(castle.roofed(0, 22, 13)).toBe(true);
  });

  it("se jouent dans tous les modes, sans défaut", () => {
    for (const [id, plan] of plans) {
      const { faults, modes } = inspect(plan);
      expect(faults, id).toEqual([]);
      expect(modes.length, id).toBe(11);
    }
  });
});
