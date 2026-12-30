import {
  type Blueprint,
  ERAS,
  HORIZONS,
  type Horizon,
  SIDES,
} from "./blueprint";
import { grassParts, tuftsOf } from "./grass";
import { Lattice } from "./lattice";
import { packed } from "./mask";
import { readBlueprint } from "./read";
import { rimPieces } from "./rim-pieces";
import { CLIFF, eraOf, horizonOf, rimBlocks, soilEraOf } from "./rims";
import { soilMap } from "./soil-map";
import { styleOf } from "./works";

const [W, D] = [24, 20];
const all = packed(new Uint8Array(W * D).fill(1));
const plan = (horizon?: Horizon, more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "Rue", halls: [], arms: [] },
  spawns: [{ x: 4, z: 4 }],
  ground: { x: 0, z: 0, w: W, d: D },
  ...(horizon ? { mood: { horizon } } : {}),
  ...more,
});

describe("une carte au bord d'une avenue", () => {
  it("garde son horizon une fois enregistrée puis relue", () => {
    const map = plan("avenue");
    expect(readBlueprint(JSON.parse(JSON.stringify(map)))).toEqual(map);
  });

  it("est en ville : les matières de la tour, et du bitume au sol", () => {
    const map = plan("avenue");
    expect(horizonOf(map)).toBe("avenue");
    expect(eraOf(map)).toBe("tower");
    expect(styleOf(map)).toBe("tower");
    expect(soilEraOf(map)).toBe("alley");
  });

  it("ne change rien aux autres horizons, où tout est du même univers", () => {
    const lands = ERAS.filter((era) => era !== "karaoke");
    // (Karaoké-chō n'a pas de paysage à lui : il est sur l'avenue)
    expect(HORIZONS).toEqual([...lands, "avenue"]);
    for (const era of lands) {
      const map = plan(era);
      expect([horizonOf(map), eraOf(map), soilEraOf(map)]).toEqual([
        ...[era, era, era],
      ]);
    }
    expect([horizonOf(plan()), eraOf(plan()), soilEraOf(plan())]).toEqual([
      ...["town", "town", "town"],
    ]);
  });

  it("continue son bitume autour des sols peints, et ses herbes avec", () => {
    const paint = packed(
      Uint8Array.from({ length: W * D }, (_, k) => (k % W < 6 ? 1 : 0)),
    );
    const map = plan("avenue", { paint, grass: all });
    const { cells } = soilMap(map)!;
    expect(new Set(cells)).toEqual(
      new Set([ERAS.indexOf("town"), ERAS.indexOf("alley")]),
    );
    const eras = new Set(tuftsOf(new Lattice(map)).map(({ era }) => era));
    expect(eras).toEqual(new Set(["town", "alley"]));
    expect(grassParts("herbe:alley:0")).toBeDefined();
  });

  it("donne sur une fosse à parois droites, avec un fond, du côté d'un vide", () => {
    const map = plan("avenue", { edges: { e: "void" } });
    const pieces = rimPieces(new Lattice(map), false);
    const kinds = new Set(pieces.map(({ piece }) => piece.split(":")[0]));
    expect(kinds).toContain("rive-corniche");
    expect(kinds).not.toContain("rive-falaise");
    // (le toit d'une tour, lui, n'a rien dessous)
    const floors = (horizon: Horizon) =>
      rimBlocks({ ...map, mood: { horizon } }, -1).filter(
        ({ edge, max }) => edge === "beyond" && max[1] === -CLIFF,
      ).length;
    expect(floors("avenue")).toBeGreaterThan(0);
    expect(floors("tower")).toBe(0);
  });

  it("a une rue tout autour : le sol continue au-delà de chaque côté fermé", () => {
    const level = rimBlocks(plan("avenue"), -1).filter(
      ({ edge }) => edge === "beyond",
    );
    expect(level).toHaveLength(SIDES.length);
    expect(level.every(({ max }) => max[1] === 0)).toBe(true);
    expect(Math.min(...level.map(({ min }) => min[0]))).toBeLessThan(-50);
  });
});
