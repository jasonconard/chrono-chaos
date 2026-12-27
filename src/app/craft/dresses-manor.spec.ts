import { type Blueprint, type Hall, STOREY } from "./blueprint";
import { buildRoom } from "./build-room";
import { CELLS_MANOR } from "./cells-manor";
import { DRESSES, FINISHES, type Slot, topOf } from "./dresses";
import { VILLA_DRESSES, VILLA_FINISHES } from "./dresses-manor";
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

describe("les habillages de la villa", () => {
  it("le bord d'un plancher prend les boiseries de la salle, dehors la pierre", () => {
    const pieces = placePieces(
      new Lattice({
        ...{ version: 1, name: "essai", spawns: [], arms: [] },
        ground: { x: 0, z: 0, w: 24, d: 24 },
        halls: [
          { x: 6, z: 6, w: 10, d: 8, dress: "manor/hall", tall: 2 },
          {
            ...{ x: 6, z: 14, w: 10, d: 3, dress: "manor/hall" },
            walls: { n: "none" },
          },
          {
            ...{ x: 6, z: 14, w: 10, d: 3, dress: "manor/hall", level: 1 },
            walls: { n: "rail" },
          },
        ],
      } satisfies Blueprint),
    );
    const rims = pieces.filter(({ piece }) => piece === "rive");
    const { crown, band } = DRESSES["manor/hall"]!.paints;
    expect(crown).not.toEqual(band);
    expect(rims.length).toBeGreaterThan(5);
    expect(new Set(rims.map(({ dress }) => dress!.paints.band))).toEqual(
      new Set([crown]),
    );
  });

  it("ont tous leur nom, leur univers et des matières de leur planche", () => {
    const all = [
      ...Object.entries(VILLA_DRESSES),
      ...Object.values(VILLA_FINISHES).flatMap((part) => Object.entries(part)),
    ];
    expect(new Set(all.map(([, { name }]) => name)).size).toBe(all.length);
    for (const [id, { name, paints }] of all) {
      expect([id, id.startsWith("manor/")]).toEqual([id, true]);
      expect(name.length, name).toBeLessThanOrEqual(18);
      for (const paint of Object.values(paints).filter((one) => one)) {
        const [era, cell] = paint[0].split("/");
        expect([id, era]).toEqual([id, "manor"]);
        expect(CELLS_MANOR, `${id} : ${cell}`).toHaveProperty(cell!);
        expect(paint[1]).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
    for (const [id, dress] of Object.entries(VILLA_DRESSES)) {
      expect(DRESSES[id]).toBe(dress);
      expect(dress.era).toBe("manor");
    }
    for (const part of ["walls", "floor", "ceiling", "facade"] as const) {
      expect(FINISHES[part]).toMatchObject(VILLA_FINISHES[part]);
    }
  });

  it("n'ont aucun emplacement vide : une salle seule trouve sa planche", () => {
    for (const dress of Object.keys(VILLA_DRESSES)) {
      const halls = [{ x: 0, z: 0, w: 4, d: 4, dress }];
      expect([dress, erasOf({ halls })]).toEqual([
        ...[dress, ["town", "manor"]],
      ]);
    }
  });

  it("peignent tout ce que montrent leurs pièces, et celles du western", () => {
    const bare = new Set<string>();
    for (const dress of Object.keys(VILLA_DRESSES)) {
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

  it("sur une terrasse, on marche sur la pierre : ni moquette, ni parquet", () => {
    const floors = (dress: string, level: number) =>
      placed(dress, { top: "terrace" })
        .filter(({ piece, y }) => piece === "sol" && y === level * STOREY)
        .map((one) => one.dress!.paints.floor![0]);
    for (const dress of ["manor/bedroom", "manor/salon", "manor/lab"]) {
      expect(new Set(floors(dress, 1))).toEqual(new Set(["manor/stonef"]));
    }
    expect(floors("manor/bedroom", 0)).toContain("manor/carpetb");
  });

  it("des guillotines aux fenêtres, une verrière dans chaque baie", () => {
    const looks = (dress: string, more: Partial<Hall> = {}, next?: string) => {
      const walls: Hall["walls"] = {
        ...{ n: [{ at: 1, kind: "window" }], s: [{ at: 1, kind: "curtain" }] },
      };
      const beside = next ? [{ x: 4, z: 8, w: 4, d: 4, dress: next }] : [];
      const { panes = [] } = buildRoom({
        ...{ version: 1, name: "essai", spawns: [], arms: [] },
        ground: { x: 0, z: 0, w: 14, d: 14 },
        halls: [{ x: 4, z: 4, w: 4, d: 4, dress, walls, ...more }, ...beside],
      });
      return panes.map(({ look }) => look ?? "").sort();
    };
    expect(looks("manor/hall")).toEqual(["iron", "sash"]);
    expect(looks("manor/lab")).toEqual(["iron", "sash"]);
    expect(looks("saloon", { finish: { facade: "manor/hall" } })).toEqual([
      ...["", ""],
    ]);
    // Contre un château, le vitrail l'emporte
    expect(looks("manor/hall", {}, "castle/chapel")).toEqual(["sash", "stain"]);
  });

  it("un toit pentu, sauf dehors", () => {
    expect(topOf({ dress: "manor/hall" })).toBe("gable");
    expect(topOf({ dress: "manor/garden" })).toBe("open");
  });
});
