import type { Blueprint, Hall } from "./blueprint";
import { CELLS_TOWER } from "./cells-tower";
import { DRESSES, FINISHES, type Slot, dressOf, topOf } from "./dresses";
import { TOWER_DRESSES, TOWER_FINISHES } from "./dresses-tower";
import { type Kit, readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { Lattice } from "./lattice";
import { placePieces } from "./place-pieces";
import { shapeOf } from "./rim-pieces";
import { setHeight } from "./tune";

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
const count = (piece: string, ...halls: Hall[]) =>
  placed(...halls).filter((one) => one.piece === piece).length;

describe("les habillages de la tour", () => {
  it("ont tous leur nom, leur univers et des matières de leur planche", () => {
    const all = [
      ...Object.entries(TOWER_DRESSES),
      ...Object.values(TOWER_FINISHES).flatMap((part) => Object.entries(part)),
    ];
    expect(new Set(all.map(([, { name }]) => name)).size).toBe(all.length);
    for (const [id, { name, paints }] of all) {
      expect([id, id.startsWith("tower/")]).toEqual([id, true]);
      expect(name.length, name).toBeLessThanOrEqual(18);
      for (const paint of Object.values(paints).filter((one) => one)) {
        const [era, cell] = paint[0].split("/");
        expect([id, era]).toEqual([id, "tower"]);
        expect(CELLS_TOWER, `${id} : ${cell}`).toHaveProperty(cell!);
        expect(paint[1]).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
    for (const [id, dress] of Object.entries(TOWER_DRESSES)) {
      expect(DRESSES[id]).toBe(dress);
      expect(dress.era).toBe("tower");
    }
    for (const part of ["walls", "floor", "ceiling", "facade"] as const) {
      expect(FINISHES[part]).toMatchObject(TOWER_FINISHES[part]);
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
    for (const dress of Object.keys(TOWER_DRESSES)) {
      look(room(dress));
      look(room(dress, { rim: "rail" }));
      look(room(dress, { top: "gable" }));
      look(room(dress, { top: "flat", tall: 2 }));
    }
    for (const walls of Object.keys(TOWER_FINISHES.walls)) {
      look(room("saloon", { finish: { walls } }));
    }
    for (const facade of Object.keys(TOWER_FINISHES.facade)) {
      look(room("saloon", { finish: { facade } }));
      look(room("tower/office", { finish: { facade: "teal" } }));
    }
    expect([...bare]).toEqual([]);
  });
});

describe("le toit d'une salle, sans réglage", () => {
  it("est pentu au western, plat à la tour, ouvert sur une terrasse", () => {
    expect(topOf({ dress: "saloon" })).toBe("gable");
    expect(topOf({ dress: "tower/office" })).toBe("terrace");
    expect(topOf({ dress: "tower/roof" })).toBe("open");
    expect(topOf({ dress: "tower/office", top: "gable" })).toBe("gable");
  });

  it("d'un bureau : un acrotère, et du gravier, pas de la moquette", () => {
    const pieces = placed(room("tower/office"));
    expect(pieces.filter(({ piece }) => piece === "toit")).toEqual([]);
    expect(pieces.some(({ piece }) => piece === "parapet")).toBe(true);
    const floors = pieces.filter(({ piece }) => piece === "sol");
    const paints = (y: number) =>
      new Set(
        floors
          .filter((one) => (one.y > 1 ? 1 : 0) === y)
          .map(({ dress }) => dress!.paints.floor![0]),
      );
    expect([...paints(0)]).toEqual(["tower/carpetblue"]);
    expect([...paints(1)]).toEqual(["tower/gravel"]);
  });

  it("d'une terrasse western garde son plancher", () => {
    const floors = placed(room("saloon", { top: "terrace" })).filter(
      ({ piece }) => piece === "sol",
    );
    const { floor } = dressOf({ dress: "saloon" }).paints;
    expect(floors.filter(({ dress }) => dress!.paints.floor !== floor)).toEqual(
      [],
    );
  });

  it("se referme quand on le demande, même sur une terrasse", () => {
    const open = plan(room("tower/roof"));
    const { plan: shut } = setHeight(open, 0, "one") as { plan: Blueprint };
    expect(topOf(shut.halls[0]!)).toBe("terrace");
    const { plan: back } = setHeight(shut, 0, "open") as { plan: Blueprint };
    expect(topOf(back.halls[0]!)).toBe("open");
  });
});

describe("ce que la tour n'a pas", () => {
  it("pas de volets aux fenêtres, sauf sur une façade western", () => {
    expect(count("volets", room("saloon"))).toBe(1);
    expect(count("volets", room("tower/office"))).toBe(0);
    const teal = { finish: { facade: "teal" } };
    expect(count("volets", room("tower/office", teal))).toBe(1);
    const panels = { finish: { facade: "tower/panels" } };
    expect(count("volets", room("saloon", panels))).toBe(0);
  });

  it("pas de poutres sous un faux plafond, mais sous une dalle de béton", () => {
    expect(count("poutre", room("saloon"))).toBeGreaterThan(0);
    expect(count("poutre", room("tower/office"))).toBe(0);
    expect(count("poutre", room("tower/parking"))).toBeGreaterThan(0);
    const tiles = { finish: { ceiling: "tower/tiles" } };
    expect(count("poutre", room("saloon", tiles))).toBe(0);
  });
});

describe("le kit de la tour", () => {
  const PIECES = [
    ...["mur", "mur-porte", "mur-fenetre", "mur-vitre", "mur-arche"],
    ...["facade", "facade-porte", "facade-fenetre", "facade-vitre"],
    ...["facade-arche", "angle", "angle-facade", "bande", "parapet"],
    ...["parapet-angle", "chaperon", "chaperon-angle", "poutre"],
    ...["balustrade", "potelet", "poteau", "frise", "battant", "escalier"],
    ...["rampe-o", "rampe-e"],
  ];

  it("a ses pièces à lui, à la place de celles du western", () => {
    expect(PIECES.filter((one) => !kit.has(`tower/${one}`))).toEqual([]);
    expect(PIECES.filter((one) => !kit.has(one))).toEqual([]);
  });

  it("ne déborde jamais d'une matière, qui fait deux mètres de côté", () => {
    const over = new Set<string>();
    for (const piece of PIECES) {
      for (const { slot, uvs } of kit.get(`tower/${piece}`)!) {
        if (uvs.some((v) => v < -0.001 || v > 2.001)) {
          over.add(`${piece} ${slot}`);
        }
      }
    }
    expect([...over]).toEqual([]);
  });

  it("ferme ses murs à la même place et à la même hauteur", () => {
    const box = (piece: string) => {
      const out = [9, 9, 9, -9, -9, -9];
      for (const { places } of kit.get(piece)!) {
        places.forEach((v, i) => {
          out[i % 3] = Math.min(out[i % 3]!, v);
          out[(i % 3) + 3] = Math.max(out[(i % 3) + 3]!, v);
        });
      }
      return out;
    };
    for (const piece of PIECES.filter((one) => /^(mur|facade)/.test(one))) {
      const [mine, theirs] = [box(`tower/${piece}`), box(piece)];
      // (une plinthe et un cadre dépassent, mais moins que ceux du western)
      for (const k of [0, 1, 3, 4]) {
        expect([piece, k, mine[k]]).toEqual([
          ...[piece, k, expect.closeTo(theirs[k]!, 2)],
        ]);
      }
    }
  });

  it("une salle vide de bureau ne pèse pas plus qu'un saloon, à 20 % près", () => {
    const weigh = (hall: Hall) =>
      placed(hall).reduce(
        (sum, one) =>
          sum +
          shapeOf(kit, one)!.reduce((all, { index }) => all + index.length, 0) /
            3,
        0,
      );
    for (const more of [{}, { rim: "rail" as const }]) {
      const saloon = weigh(room("saloon", { top: "terrace", ...more }));
      expect(weigh(room("tower/office", more)) / saloon).toBeLessThan(1.2);
    }
  });
});
