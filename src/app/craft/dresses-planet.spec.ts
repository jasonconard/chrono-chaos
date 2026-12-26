import { type Blueprint, type Hall, STOREY } from "./blueprint";
import { buildRoom } from "./build-room";
import { CELLS_PLANET } from "./cells-planet";
import { DRESSES, FINISHES, type Slot, topOf } from "./dresses";
import { PLANET_DRESSES, PLANET_FINISHES } from "./dresses-planet";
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

describe("les habillages de la Planète K", () => {
  it("ont tous leur nom, leur univers et des matières de leur planche", () => {
    const all = [
      ...Object.entries(PLANET_DRESSES),
      ...Object.values(PLANET_FINISHES).flatMap((part) => Object.entries(part)),
    ];
    expect(new Set(all.map(([, { name }]) => name)).size).toBe(all.length);
    for (const [id, { name, paints }] of all) {
      expect([id, id.startsWith("planet/")]).toEqual([id, true]);
      expect(name.length, name).toBeLessThanOrEqual(18);
      for (const paint of Object.values(paints).filter((one) => one)) {
        const [era, cell] = paint[0].split("/");
        expect([id, era]).toEqual([id, "planet"]);
        expect(CELLS_PLANET, `${id} : ${cell}`).toHaveProperty(cell!);
        expect(paint[1]).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
    for (const [id, dress] of Object.entries(PLANET_DRESSES)) {
      expect(DRESSES[id]).toBe(dress);
      expect(dress.era).toBe("planet");
    }
    for (const part of ["walls", "floor", "ceiling", "facade"] as const) {
      expect(FINISHES[part]).toMatchObject(PLANET_FINISHES[part]);
    }
  });

  it("n'ont aucun emplacement vide : une salle seule trouve sa planche", () => {
    for (const dress of Object.keys(PLANET_DRESSES)) {
      const halls = [{ x: 0, z: 0, w: 4, d: 4, dress }];
      expect([dress, erasOf({ halls })]).toEqual([
        ...[dress, ["town", "planet"]],
      ]);
    }
  });

  it("peignent tout ce que montrent leurs pièces, et celles du western", () => {
    const bare = new Set<string>();
    for (const dress of Object.keys(PLANET_DRESSES)) {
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

  it("sur le toit d'un bunker, on marche sur le béton ; sur un vaisseau, ses écailles", () => {
    const floors = (dress: string, level: number) =>
      placed(dress, { top: "terrace" })
        .filter(({ piece, y }) => piece === "sol" && y === level * STOREY)
        .map((one) => one.dress!.paints.floor![0]);
    expect(new Set(floors("planet/mess", 1))).toEqual(
      new Set(["planet/formd"]),
    );
    expect(new Set(floors("planet/nest", 1))).toEqual(
      new Set(["planet/deckf"]),
    );
    expect(floors("planet/mess", 0)).toContain("planet/wood");
  });

  it("ses vitres ont leur aspect : de l'acier au bunker, des os au vaisseau", () => {
    const looks = (...dresses: readonly string[]) =>
      new Set(
        buildRoom({
          ...{ version: 1, name: "essai", spawns: [], arms: [] },
          ground: { x: 0, z: 0, w: 30, d: 24 },
          halls: dresses.map((dress, k) => ({
            ...{ x: 6 + 8 * k, z: 6, w: 8, d: 8, dress },
            walls: { n: [{ at: 4, kind: "window" }], e: "curtain" },
          })),
        }).panes!.map(({ look }) => look),
      );
    expect(looks("planet/mess")).toEqual(new Set(["slit", "truss"]));
    expect(looks("planet/nest")).toEqual(new Set(["eye", "ribs"]));
    // (entre les deux, celles du vaisseau ; une autre salle ne change pas)
    expect(looks("planet/bunker", "planet/hull")).toEqual(
      new Set(["slit", "eye", "ribs"]),
    );
    expect(looks("saloon")).toEqual(new Set([undefined]));
  });

  it("un toit plat au bunker, une voûte au vaisseau, rien dehors", () => {
    expect(topOf({ dress: "planet/bunker" })).toBe("terrace");
    expect(topOf({ dress: "planet/hull" })).toBe("gable");
    expect(topOf({ dress: "planet/desert" })).toBe("open");
  });
});
