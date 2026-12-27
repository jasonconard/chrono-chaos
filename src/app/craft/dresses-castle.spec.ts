import { type Blueprint, type Hall, STOREY } from "./blueprint";
import { buildRoom } from "./build-room";
import { CELLS_CASTLE } from "./cells-castle";
import { DRESSES, FINISHES, type Slot, topOf } from "./dresses";
import { CASTLE_DRESSES, CASTLE_FINISHES } from "./dresses-castle";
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

describe("les habillages du château", () => {
  it("ont tous leur nom, leur univers et des matières de leur planche", () => {
    const all = [
      ...Object.entries(CASTLE_DRESSES),
      ...Object.values(CASTLE_FINISHES).flatMap((part) => Object.entries(part)),
    ];
    expect(new Set(all.map(([, { name }]) => name)).size).toBe(all.length);
    for (const [id, { name, paints }] of all) {
      expect([id, id.startsWith("castle/")]).toEqual([id, true]);
      expect(name.length, name).toBeLessThanOrEqual(18);
      for (const paint of Object.values(paints).filter((one) => one)) {
        const [era, cell] = paint[0].split("/");
        expect([id, era]).toEqual([id, "castle"]);
        expect(CELLS_CASTLE, `${id} : ${cell}`).toHaveProperty(cell!);
        expect(paint[1]).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
    for (const [id, dress] of Object.entries(CASTLE_DRESSES)) {
      expect(DRESSES[id]).toBe(dress);
      expect(dress.era).toBe("castle");
    }
    for (const part of ["walls", "floor", "ceiling", "facade"] as const) {
      expect(FINISHES[part]).toMatchObject(CASTLE_FINISHES[part]);
    }
  });

  it("n'ont aucun emplacement vide : une salle seule trouve sa planche", () => {
    for (const dress of Object.keys(CASTLE_DRESSES)) {
      const halls = [{ x: 0, z: 0, w: 4, d: 4, dress }];
      expect([dress, erasOf({ halls })]).toEqual([
        ...[dress, ["town", "castle"]],
      ]);
    }
  });

  it("peignent tout ce que montrent leurs pièces, et celles du western", () => {
    const bare = new Set<string>();
    for (const dress of Object.keys(CASTLE_DRESSES)) {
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

  it("des plombs aux fenêtres, et un vitrail dans chaque baie", () => {
    const looks = (dress: string, facade?: string) => {
      const walls: Hall["walls"] = {
        ...{ n: [{ at: 1, kind: "window" }], s: [{ at: 1, kind: "curtain" }] },
      };
      const finish = facade ? { finish: { facade } } : {};
      const { panes = [] } = buildRoom({
        ...{ version: 1, name: "essai", spawns: [], arms: [] },
        ground: { x: 0, z: 0, w: 14, d: 14 },
        halls: [{ x: 4, z: 4, w: 4, d: 4, dress, walls, ...finish }],
      });
      return panes.map(({ look }) => look).sort();
    };
    expect(looks("castle/chapel")).toEqual(["lead", "stain"]);
    expect(looks("saloon")).toEqual([undefined, undefined]);
    expect(looks("tower/office", "castle/ashlar")).toEqual([
      ...[undefined, undefined],
    ]);
  });

  it("à l'écurie, une ouverture ne coupe pas de croix de charpente", () => {
    const walls = placed("castle/stable").filter(({ piece }) =>
      /^(mur|facade)/.test(piece),
    );
    const cells = (pierced: boolean) =>
      new Set(
        walls
          .filter(({ piece }) => piece.includes("-") === pierced)
          .map(({ piece, dress }) => {
            const slot = piece.startsWith("mur") ? "high" : "siding";
            return dress!.paints[slot]![0];
          }),
      );
    expect(cells(false)).toEqual(new Set(["castle/timber"]));
    expect(cells(true)).toEqual(new Set(["castle/stucco"]));
  });

  it("sur une terrasse, on marche sur des dalles : ni paille, ni damier", () => {
    const floors = (dress: string, level: number) =>
      placed(dress, { top: "terrace" })
        .filter(({ piece, y }) => piece === "sol" && y === level * STOREY)
        .map((one) => one.dress!.paints.floor![0]);
    for (const dress of ["castle/stable", "castle/hall", "castle/keep"]) {
      expect(new Set(floors(dress, 1))).toEqual(new Set(["castle/flags"]));
    }
    expect(floors("castle/stable", 0)).toContain("castle/straw");
  });

  it("un toit pentu, sauf dehors ; et sa terrasse a des créneaux", () => {
    expect(topOf({ dress: "castle/keep" })).toBe("gable");
    expect(topOf({ dress: "castle/rampart" })).toBe("open");
    const names = placed("castle/keep", { top: "terrace" }).map(
      ({ piece }) => piece,
    );
    expect(names).toContain("merlon");
    expect(names).not.toContain("parapet");
  });
});
