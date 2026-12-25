import { type Blueprint, ERAS } from "./blueprint";
import { readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { packed } from "./mask";
import { modelOf } from "./model";
import { SAMPLES } from "./samples";
import { FINE, SPAN, soilMap } from "./soil-map";
import { assemble } from "./workshop";

const kit = readKit(kitOnDisk());
const [W, D] = [30, 20];
const masked = (value: (i: number, j: number) => number) =>
  packed(
    Uint8Array.from({ length: W * D }, (_, k) =>
      value(k % W, Math.floor(k / W)),
    ),
  );
const field = (more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "Pré", halls: [], spawns: [], arms: [] },
  ...{ ground: { x: -4, z: 2, w: W, d: D }, mood: { horizon: "manor" } },
  ...more,
});
const castle = 1 + ERAS.indexOf("castle");
const half = masked((i) => (i < 12 ? castle : 0));

describe("les sols peints", () => {
  it("n'existent pas sans peinture : la carte garde sa matière", () => {
    expect(soilMap(field())).toBeNull();
    expect(soilMap(field({ paint: masked(() => 0) }))).toBeNull();
    for (const [id, plan] of Object.entries(SAMPLES)) {
      expect(soilMap(plan) === null).toBe(id !== "vallons");
    }
    expect(modelOf(field(), kit, { level: 0, roofs: false }).soils).toBeNull();
  });

  it("donnent un sol à chaque quart de mètre, celui de l'horizon sans peinture", () => {
    const { x, z, cells } = soilMap(field({ paint: half }))!;
    expect([x, z, cells.length]).toEqual([-4, 2, SPAN * SPAN]);
    const at = (i: number, j: number) =>
      ERAS[cells[Math.floor(j * FINE) * SPAN + Math.floor(i * FINE)]!];
    for (let j = 0.1; j < D; j += 0.25) {
      expect(at(10.9, j)).toBe("castle");
      expect(at(13.1, j)).toBe("manor");
    }
    // (au-delà du terrain aussi : rien n'y est peint)
    expect(at(40, 3)).toBe("manor");
  });

  it("se rejoignent sur une limite irrégulière, toujours la même", () => {
    const { cells } = soilMap(field({ paint: half }))!;
    const edge = Array.from({ length: D * FINE }, (_, v) => {
      const row = cells.subarray(v * SPAN, (v + 1) * SPAN);
      return row.lastIndexOf(ERAS.indexOf("castle"));
    });
    expect(new Set(edge).size).toBeGreaterThan(2);
    expect(Math.min(...edge)).toBeGreaterThan(11 * FINE);
    expect(Math.max(...edge)).toBeLessThan(13 * FINE);
    expect(soilMap(field({ paint: half }))!.cells).toEqual(cells);
  });

  it("n'ajoutent ni maillage, ni sommet", () => {
    const [plain, painted] = [{}, { paint: half }].map((more) =>
      assemble(field(more), kit, () => 0),
    );
    expect(painted!.zones).toHaveLength(plain!.zones.length);
    expect(painted!.ground).toEqual(plain!.ground);
    expect(painted!.rock).toBeNull();
  });
});
