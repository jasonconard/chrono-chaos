import { type Blueprint, type Hall, STOREY } from "./blueprint";
import { CELLS_ALLEY } from "./cells-alley";
import { DRESSES, FINISHES, type Slot, topOf } from "./dresses";
import { ALLEY_DRESSES, ALLEY_FINISHES } from "./dresses-alley";
import { type Kit, readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { Lattice } from "./lattice";
import { placePieces } from "./place-pieces";
import { shapeOf } from "./rim-pieces";
import { erasOf } from "./sheets";

const kit: Kit = readKit(kitOnDisk());
const placed = (dress: string, more: Partial<Hall> = {}) =>
  placePieces(
    new Lattice({
      ...{ version: 1, name: "essai", spawns: [], arms: [] },
      ground: { x: 0, z: 0, w: 24, d: 24 },
      halls: [
        {
          ...{ x: 6, z: 6, w: 10, d: 8, dress },
          walls: {
            ...{ s: [{ at: 4, kind: "door" }], e: "curtain" },
            n: [{ at: 4, kind: "window" }],
          },
          ...more,
        },
      ],
    } satisfies Blueprint),
  );

describe("les habillages de Bourbon Alley", () => {
  it("ont tous leur nom, leur univers et des matières de leur planche", () => {
    const all = [
      ...Object.entries(ALLEY_DRESSES),
      ...Object.values(ALLEY_FINISHES).flatMap((part) => Object.entries(part)),
    ];
    expect(new Set(all.map(([, { name }]) => name)).size).toBe(all.length);
    for (const [id, { name, paints }] of all) {
      expect([id, id.startsWith("alley/")]).toEqual([id, true]);
      expect(name.length, name).toBeLessThanOrEqual(18);
      for (const paint of Object.values(paints).filter((one) => one)) {
        const [era, cell] = paint[0].split("/");
        expect([id, era]).toEqual([id, "alley"]);
        expect(CELLS_ALLEY, `${id} : ${cell}`).toHaveProperty(cell!);
        expect(paint[1]).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
    for (const [id, dress] of Object.entries(ALLEY_DRESSES)) {
      expect(DRESSES[id]).toBe(dress);
      expect(dress.era).toBe("alley");
    }
    for (const part of ["walls", "floor", "ceiling", "facade"] as const) {
      expect(FINISHES[part]).toMatchObject(ALLEY_FINISHES[part]);
    }
  });

  it("n'ont aucun emplacement vide : une salle seule trouve sa planche", () => {
    for (const dress of Object.keys(ALLEY_DRESSES)) {
      const halls = [{ x: 0, z: 0, w: 4, d: 4, dress }];
      expect([dress, erasOf({ halls })]).toEqual([
        ...[dress, ["town", "alley"]],
      ]);
    }
  });

  it("peignent tout ce que montrent leurs pièces, et celles du western", () => {
    const bare = new Set<string>();
    for (const dress of Object.keys(ALLEY_DRESSES)) {
      for (const top of ["gable", "terrace"] as const) {
        for (const one of placed(dress, { top })) {
          for (const { slot } of shapeOf(kit, one)!) {
            if (one.dress && !one.dress.paints[slot as Slot]) {
              bare.add(`${dress} : ${one.piece} (${slot})`);
            }
          }
        }
      }
    }
    expect([...bare]).toEqual([]);
  });

  it("sur une terrasse, on marche sur du goudron : ni tapis, ni parquet", () => {
    const floors = (dress: string, level: number) =>
      placed(dress, { top: "terrace" })
        .filter(({ piece, y }) => piece === "sol" && y === level * STOREY)
        .map((one) => one.dress!.paints.floor![0]);
    for (const dress of ["alley/flat", "alley/hotel", "alley/bank"]) {
      expect(new Set(floors(dress, 1))).toEqual(new Set(["alley/tar"]));
      expect(floors(dress, 0)).not.toContain("alley/tar");
    }
  });

  it("toit plat à parapet, sauf dehors", () => {
    expect(topOf({ dress: "alley/flat" })).toBe("terrace");
    expect(topOf({ dress: "alley/street" })).toBe("open");
  });
});
