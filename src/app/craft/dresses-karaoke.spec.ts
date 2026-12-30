import { type Blueprint, type Hall, STOREY } from "./blueprint";
import { buildRoom } from "./build-room";
import { CELLS_KARAOKE } from "./cells-karaoke";
import { DRESSES, FINISHES, type Slot, dressOf, topOf } from "./dresses";
import { KARAOKE_DRESSES, KARAOKE_FINISHES } from "./dresses-karaoke";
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

describe("les habillages de Karaoké-chō", () => {
  it("ont tous leur nom, leur univers et des matières de leur planche", () => {
    const all = [
      ...Object.entries(KARAOKE_DRESSES),
      ...Object.values(KARAOKE_FINISHES).flatMap((part) =>
        Object.entries(part),
      ),
    ];
    expect(new Set(all.map(([, { name }]) => name)).size).toBe(all.length);
    for (const [id, { name, paints }] of all) {
      expect([id, id.startsWith("karaoke/")]).toEqual([id, true]);
      expect(name.length, name).toBeLessThanOrEqual(18);
      for (const paint of Object.values(paints).filter((one) => one)) {
        const [era, cell] = paint[0].split("/");
        expect([id, era]).toEqual([id, "karaoke"]);
        expect(CELLS_KARAOKE, `${id} : ${cell}`).toHaveProperty(cell!);
        expect(paint[1]).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
    for (const [id, dress] of Object.entries(KARAOKE_DRESSES)) {
      expect(DRESSES[id]).toBe(dress);
      expect(dress.era).toBe("karaoke");
    }
    for (const part of ["walls", "floor", "ceiling", "facade"] as const) {
      expect(FINISHES[part]).toMatchObject(KARAOKE_FINISHES[part]);
    }
  });

  it("n'ont aucun emplacement vide : une salle seule trouve sa planche", () => {
    for (const dress of Object.keys(KARAOKE_DRESSES)) {
      const halls = [{ x: 0, z: 0, w: 4, d: 4, dress }];
      expect([dress, erasOf({ halls })]).toEqual([
        ...[dress, ["town", "karaoke"]],
      ]);
    }
  });

  it("peignent tout ce que montrent leurs pièces, et celles du western", () => {
    const bare = new Set<string>();
    for (const dress of Object.keys(KARAOKE_DRESSES)) {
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
    for (const dress of [
      "karaoke/arcade",
      "karaoke/tatami",
      "karaoke/capsule",
    ]) {
      expect(new Set(floors(dress, 1))).toEqual(new Set(["karaoke/tar"]));
      expect(floors(dress, 0)).not.toContain("karaoke/tar");
    }
  });

  it("ses vitres ont leur aspect : un châssis coulissant, et une vitrine", () => {
    const looks = (dress: string) => {
      const plan: Blueprint = {
        ...{ version: 1, name: "essai", spawns: [], arms: [] },
        ground: { x: 0, z: 0, w: 24, d: 24 },
        halls: [
          {
            ...{ x: 6, z: 6, w: 10, d: 8, dress },
            walls: { s: [{ at: 4, kind: "window" }], e: "curtain" },
          },
        ],
      };
      return new Set(buildRoom(plan).panes!.map(({ look }) => look));
    };
    expect(looks("karaoke/konbini")).toEqual(new Set(["slide", "front"]));
    expect(looks("saloon")).toEqual(new Set([undefined]));
  });

  it("une finition de murs a la forme de ce qu'elle montre", () => {
    const form = (dress: string, walls?: string) =>
      dressOf({ dress, ...(walls && { finish: { walls } }) }).form;
    expect(form("karaoke/arcade")).toBe("neon");
    expect(form("karaoke/arcade", "karaoke/concrete")).toBe("brut");
    expect(form("karaoke/arcade", "karaoke/tileg")).toBeUndefined();
    expect(form("karaoke/backroom", "karaoke/velvetr")).toBe("neon");
    expect(form("karaoke/ramen", "karaoke/shoji")).toBe("bois");
    // (celle d'un autre univers n'en dit rien, et dehors il n'y a pas de murs)
    expect(form("karaoke/backroom", "damask")).toBe("brut");
    expect(form("karaoke/street", "karaoke/night")).toBe("fer");
  });

  it("un tube court sous le plafond des salles à néon, et sous tous les toits", () => {
    const slots = (dress: string, piece: string) =>
      shapeOf(kit, { piece, dress: DRESSES[dress]! })!.map(({ slot }) => slot);
    for (const dress of ["karaoke/arcade", "karaoke/karaoke"]) {
      expect([dress, slots(dress, "mur")]).toEqual([
        ...[dress, expect.arrayContaining(["neon"])],
      ]);
    }
    for (const dress of ["karaoke/ramen", "karaoke/backroom"]) {
      expect(slots(dress, "mur")).not.toContain("neon");
      expect(slots(dress, "corniche-toit")).toContain("neon");
    }
  });

  it("toit plat à parapet, sauf dehors", () => {
    expect(topOf({ dress: "karaoke/bar" })).toBe("terrace");
    expect(topOf({ dress: "karaoke/street" })).toBe("open");
  });
});
