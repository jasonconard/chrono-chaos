import { STRIDE, type Samples } from "./bake";
import type { Blueprint, Hall } from "./blueprint";
import {
  type Doorway,
  HINGE,
  doorsOf,
  leafDress,
  leavesOf,
  lightAround,
} from "./doors";
import { DRESSES } from "./dresses";
import { readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { Lattice } from "./lattice";
import { placePieces } from "./place-pieces";
import { shapeOf } from "./rim-pieces";

/** Des points de lumière, chacun avec sa part de ciel */
function samplesAt(points: readonly (readonly [number, number, number])[]) {
  const samples: Samples = {
    count: points.length,
    places: Float32Array.from(points.flat()),
    normals: new Float32Array(3 * points.length),
    coarse: new Uint8Array(points.length),
  };
  return samples;
}
const lightOf = (...skies: readonly number[]) => {
  const light = new Float32Array(STRIDE * skies.length);
  skies.forEach((sky, k) => light.set([sky, 2 * sky], STRIDE * k));
  return light;
};
const door: Doorway = { x: 4, y: 0, z: 4, along: "x" };

describe("les battants", () => {
  it("ferment le passage à deux, chacun sur son montant", () => {
    expect(leavesOf("x", 3, 4)).toEqual([
      { x: 4 - HINGE, z: 4, turn: 0 },
      { x: 4 + HINGE, z: 4, turn: 180 },
    ]);
    // (tourné comme un objet : à 90°, ce qui allait vers l'est va vers le nord)
    expect(leavesOf("z", 3, 4)).toEqual([
      { x: 3, z: 5 + HINGE, turn: 90 },
      { x: 3, z: 5 - HINGE, turn: 270 },
    ]);
  });

  it("prennent la lumière des murs d'à côté, des deux côtés", () => {
    const samples = samplesAt([
      ...([
        [4, 1, 3.5],
        [4, 1, 4.5],
        [12, 1, 4],
        [4, 5, 4],
      ] as const),
    ]);
    const light = lightAround([door], samples, lightOf(1, 0, 0.9, 0.9));
    expect(light).toHaveLength(STRIDE);
    expect(light[0]).toBeCloseTo(0.5);
    expect(light[1]).toBeCloseTo(1);
  });

  it("prennent celle du point le plus proche s'il n'y a rien autour", () => {
    const samples = samplesAt([
      [9, 1, 4],
      [20, 1, 4],
    ]);
    const other = { ...door, x: 18 };
    const light = lightAround([door, other], samples, lightOf(0.25, 0.75));
    expect([light[0], light[STRIDE]]).toEqual([0.25, 0.75]);
  });

  describe("entre deux salles", () => {
    /** Celle du nord (ou de l'ouest), puis celle du sud (ou de l'est) */
    const between = ([one, two]: readonly [string, string], across = false) => {
      const [a, b]: Hall[] = [
        { x: 6, z: 6, w: 6, d: 6, dress: one },
        across
          ? { x: 12, z: 6, w: 6, d: 6, dress: two }
          : { x: 6, z: 12, w: 6, d: 6, dress: two },
      ] as const;
      const walls = {
        [across ? "e" : "s"]: [{ at: 2, kind: "swing" as const }],
      };
      const plan: Blueprint = {
        ...{ version: 1, name: "essai", spawns: [], arms: [] },
        ground: { x: 0, z: 0, w: 24, d: 24 },
        halls: [{ ...a!, walls }, b!],
      };
      const lattice = new Lattice(plan);
      const [found] = doorsOf(lattice);
      const drawn = placePieces(lattice, true).find(
        ({ piece }) => piece === "battant",
      );
      return { found: found!, drawn: drawn!.dress! };
    };

    it("un vaisseau garde son sas, de quelque côté qu'il soit", () => {
      const hull = DRESSES["planet/hull"]!;
      for (const across of [false, true]) {
        for (const other of ["planet/bunker", "planet/desert", "alley/flat"]) {
          for (const pair of [
            ["planet/hull", other],
            [other, "planet/hull"],
          ] as const) {
            const { found, drawn } = between(pair, across);
            expect([pair, found.era, found.form, found.leaf]).toEqual([
              ...[pair, "planet", "vaisseau", hull.paints.leaf],
            ]);
            expect(drawn).toBe(hull);
          }
        }
      }
    });

    it("ailleurs, rien ne change : la première salle qui a un univers", () => {
      const { found } = between(["alley/street", "alley/bank"]);
      expect(found.leaf).toBe(DRESSES["alley/street"]!.paints.leaf);
      expect(between(["saloon", "manor/hall"]).found.era).toBe("manor");
      expect(between(["saloon", "saloon"]).found.era).toBeUndefined();
    });
  });

  it("un sas de vaisseau a son cadre d'os ; les autres gardent les gonds de leur univers", () => {
    const kit = readKit(kitOnDisk());
    const all = Object.values(DRESSES);
    for (const dress of all) {
      const { era, form } = dress;
      if (era && era !== "planet") {
        const [first, own] = [
          all.find((one) => one.era === era)!,
          leafDress(era, form),
        ];
        for (const { slot } of shapeOf(kit, { piece: "battant", dress })!) {
          if (slot !== "leaf") {
            expect([dress.name, own.paints[slot as "iron"]]).toEqual([
              ...[dress.name, first.paints[slot as "iron"]],
            ]);
          }
        }
      }
    }
    expect(leafDress("planet", "vaisseau").paints.trim![0]).toBe("planet/bone");
    expect(leafDress("planet").paints.trim![0]).toBe("planet/steel");
    expect(leafDress("town")).toBe(DRESSES["saloon"]);
  });
});
