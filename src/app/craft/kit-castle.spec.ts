import type { Blueprint, Hall } from "./blueprint";
import { CELLS_CASTLE } from "./cells-castle";
import { type Slot } from "./dresses";
import { CASTLE_DRESSES, CASTLE_FINISHES } from "./dresses-castle";
import { type Kit, readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { Lattice } from "./lattice";
import { placePieces } from "./place-pieces";
import { shapeOf } from "./rim-pieces";
import { erasOf } from "./sheets";

const kit: Kit = readKit(kitOnDisk());
const plan = (...halls: Hall[]): Blueprint => ({
  ...{ version: 1, name: "essai", spawns: [], arms: [], halls },
  ground: { x: 0, z: 0, w: 24, d: 24 },
});
const room = (dress: string, more: Partial<Hall> = {}): Hall => ({
  ...{ x: 6, z: 6, w: 10, d: 8, dress },
  walls: {
    s: [{ at: 4, kind: "door" }],
    n: [{ at: 4, kind: "window" }],
  },
  ...more,
});
const placed = (...halls: Hall[]) => placePieces(new Lattice(plan(...halls)));

describe("les habillages du château", () => {
  it("n'ont que des matières de leur planche, et une carte dit lesquelles", () => {
    const all = [
      ...Object.entries(CASTLE_DRESSES),
      ...Object.values(CASTLE_FINISHES).flatMap((part) => Object.entries(part)),
    ];
    for (const [id, { paints }] of all) {
      for (const paint of Object.values(paints).filter((one) => one)) {
        const [era, cell] = paint[0].split("/");
        expect([id, era]).toEqual([id, "castle"]);
        expect(CELLS_CASTLE, `${id} : ${cell}`).toHaveProperty(cell!);
      }
    }
    for (const dress of Object.keys(CASTLE_DRESSES)) {
      expect(erasOf(plan(room(dress)))).toEqual(["town", "castle"]);
    }
  });

  it("peignent tout ce que montrent leurs pièces, et celles du western", () => {
    const bare = new Set<string>();
    const look = (hall: Hall) => {
      for (const one of placed(hall)) {
        for (const { slot } of shapeOf(kit, one)!) {
          if (one.dress && !one.dress.paints[slot as Slot]) {
            bare.add(`${hall.dress} ${one.piece} ${slot}`);
          }
        }
      }
    };
    for (const dress of Object.keys(CASTLE_DRESSES)) {
      look(room(dress));
      look(room(dress, { rim: "rail" }));
      look(room(dress, { top: "gable" }));
      look(room(dress, { top: "flat", tall: 2 }));
    }
    for (const facade of Object.keys(CASTLE_FINISHES.facade)) {
      look(room("saloon", { finish: { facade } }));
      look(room("castle/keep", { finish: { facade: "teal" } }));
    }
    expect([...bare]).toEqual([]);
  });
});
