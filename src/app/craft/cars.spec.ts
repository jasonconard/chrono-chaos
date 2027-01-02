import { createWorld } from "../sim/world";
import type { CarSpot } from "../sim/cars";
import type { Blueprint, Thing } from "./blueprint";
import { buildRoom } from "./build-room";
import { countOf, MOST_CARS, PARKED, carsIn, isCar, parkedFull } from "./cars";
import { COPIES } from "./copies";
import { Lattice } from "./lattice";
import { objectOf } from "./objects";
import { placeCut, placePieces, placeThing } from "./place-pieces";
import { SHAPES } from "./shapes";
import { SIZES } from "./sizes";

const plan = (...things: readonly Thing[]): Blueprint => ({
  ...{ version: 1, name: "Parking", spawns: [], arms: [], things },
  halls: [{ x: 0, z: 0, w: 20, d: 20, dress: "saloon" }],
});
const parked = (thing: Thing): CarSpot => carsIn(plan(thing))[0]!;
const ids = Object.keys(PARKED);

describe("les voitures de l'éditeur", () => {
  it("sont les dix modèles, rangés dehors, et arrêtent les corps", () => {
    expect(new Set(ids.map((id) => PARKED[id]!.model)).size).toBe(10);
    for (const id of ids) {
      expect(objectOf(id)?.family, id).toBe("outside");
      expect(SHAPES[id]?.boxes.length, id).toBeGreaterThan(1);
      expect(isCar({ piece: id })).toBe(true);
    }
    expect(isCar({ piece: "alley/cabine" })).toBe(false);
  });

  it.each(ids)("%s : son moteur est sous son capot, à l'avant", (piece) => {
    const { box } = objectOf(piece)!;
    for (const turn of [0, 90, 180, 270]) {
      const { nose, body, engine } = parked({ piece, x: 9, z: 9, turn });
      const k = nose[0] === "x" ? 0 : 2;
      const ahead = nose[1] === "+" ? "max" : "min";
      // (l'avant du moteur est celui de la voiture)
      expect(engine[ahead][k]).toBeCloseTo(body[ahead][k]!, 3);
      const long = body.max[k]! - body.min[k]!;
      expect(long).toBeGreaterThan(body.max[2 - k]! - body.min[2 - k]!);
      expect(
        Math.abs(long - Math.max(box[3] - box[0], box[5] - box[2])),
      ).toBeLessThan(0.1);
    }
  });

  it("tournent comme leur pièce, dans l'angle qu'on veut", () => {
    const at = (piece: string, turn: number) => {
      const { nose, yaw } = parked({ piece, x: 9, z: 9, turn });
      return [nose, Math.round((yaw! * 180) / Math.PI)];
    };
    expect(at("alley/berline", 0)).toEqual(["x+", 0]);
    expect(at("alley/berline", 90)).toEqual(["z-", 90]);
    expect(at("karaoke/taxi", 0)).toEqual(["x-", 180]);
    expect(at("karaoke/taxi", 12)).toEqual(["x-", 192]);
    expect(at("manor/voiture", 90)).toEqual(["x+", 0]);
    expect(at("manor/voiture", 60)).toEqual(["x+", 330]);
  });

  it("suivent leur étage, leur hauteur et leur taille", () => {
    const piece = "alley/coupe";
    const spot = parked({ piece, x: 5, z: 6, y: 0.2, level: 1, scale: 0.5 });
    const plain = parked({ piece, x: 5, z: 6 });
    expect(spot).toMatchObject({ x: 5, z: 6, y: 4, scale: 0.5 });
    expect(spot.body.max[0] - 5).toBeCloseTo((plain.body.max[0] - 5) / 2);
    expect(spot.body.max[1] - 4).toBeCloseTo(plain.body.max[1] / 2);
  });

  it("sont des voitures en jeu, avec leurs blocs et un moteur à toucher", () => {
    for (const piece of ids) {
      for (const turn of [0, 90, 180, 270]) {
        const room = buildRoom(plan({ piece, x: 10, z: 10, turn }));
        const [spot] = room.cars!;
        expect(room.cars).toHaveLength(1);
        // (le milieu de la carte est à l'origine)
        expect([spot!.x, spot!.y, spot!.z]).toEqual([0, 0, 0]);
        const { min, max } = spot!.engine;
        const own = room.blocks.filter((block) =>
          [0, 1, 2].every(
            (k) =>
              block.min[k]! < max[k]! - 0.01 && block.max[k]! > min[k]! + 0.01,
          ),
        );
        // Devant, les blocs ne dépassent pas de ce qu'il faut toucher
        const k = spot!.nose[0] === "x" ? 0 : 2;
        const ahead = spot!.nose[1] === "+" ? "max" : "min";
        const tips = own
          .filter(({ look }) => look === "plank")
          .map((block) => block[ahead][k]!);
        expect(tips.length, piece).toBeGreaterThan(0);
        for (const tip of tips) {
          expect(Math.abs(tip)).toBeLessThan(
            Math.abs(spot![`engine`][ahead][k]!) + 0.01,
          );
        }
        expect(createWorld(room).cars).toHaveLength(1);
      }
    }
    expect(buildRoom(plan()).cars).toBeUndefined();
  });

  it("se dessinent avec la maquette, mais à part en jeu", () => {
    const thing = { piece: "karaoke/mini", x: 10, z: 10 };
    const lattice = new Lattice(plan(thing));
    const drawn = (all: readonly { readonly piece: string }[]) =>
      all.filter(({ piece }) => piece === thing.piece).length;
    expect(drawn(placePieces(lattice, true))).toBe(1);
    expect(drawn(placeCut(lattice, 0))).toBe(1);
    expect(drawn(placeThing(lattice, thing))).toBe(1);
    expect(drawn(placePieces(lattice))).toBe(0);
  });

  it("ne prennent pas plus de place dans la carte que les premières", () => {
    for (const id of ids) {
      expect(objectOf(id)!.triangles, id).toBeLessThan(1300);
      expect(objectOf(id)!.triangles, id).toBe(countOf(id, SIZES[id]![1]));
    }
    expect(countOf("alley/cabine", 176)).toBe(176);
  });

  it("ont une limite par carte, sans rien ôter aux cartes déjà faites", () => {
    const many = Array.from({ length: MOST_CARS }, (_, k) => ({
      ...{ piece: ids[k % ids.length]!, x: k, z: 0 },
    }));
    expect(parkedFull(many.slice(1), "alley/taxi")).toBe(false);
    expect(parkedFull(many, "alley/taxi")).toBe(true);
    expect(parkedFull(many, "alley/taxi", 3)).toBe(false);
    expect(parkedFull(many, "alley/cabine")).toBe(false);
  });

  it("explosent aussi dans les cartes du jeu refaites en modules", async () => {
    const count = async (id: keyof typeof COPIES) =>
      carsIn(await COPIES[id]()).length;
    expect(await count("alley")).toBe(11);
    expect(await count("karaoke")).toBe(4);
    expect(await count("manor")).toBe(1);
  });
});
