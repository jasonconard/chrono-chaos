import type { Blueprint } from "./blueprint";
import { DRESSES } from "./dresses";
import type { Kit, KitPart } from "./kit";
import { Lattice } from "./lattice";
import type { Placed } from "./place-pieces";
import { squareOf, terrain, weld } from "./weld";

/** Un carré d'un mètre, debout, tourné vers le sud */
const square: KitPart = {
  ...{ slot: "high", count: 4, tints: null, narrow: true },
  places: new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]),
  normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]),
  uvs: new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]),
  index: new Uint32Array([0, 1, 2, 0, 2, 3]),
};
const kit: Kit = new Map([["carre", [square]]]);
const put = (x: number, more: Partial<Placed> = {}): Placed => ({
  ...{ piece: "carre", x, y: 0, z: 0, turn: 0 },
  dress: DRESSES["saloon"]!,
  ...more,
});

describe("la soudure des pièces", () => {
  it("fait un seul maillage par zone", () => {
    const zones = weld([put(1), put(2), put(20)], kit);
    expect(zones.map(({ count }) => count)).toEqual([8, 4]);
    expect(zones[0]!.index).toHaveLength(12);
  });

  it("tourne une pièce, sa face avec", () => {
    const [zone] = weld([put(5, { turn: 90 })], kit);
    // (le sud regarde vers l'est, comme les objets du jeu)
    expect([...zone!.normals.subarray(0, 3)]).toEqual([127, 0, 0]);
    expect(zone!.places[3]).toBeCloseTo(5);
    expect(zone!.places[5]).toBeCloseTo(-1);
  });

  it("coupe ce qui dépasse, sans sommet perdu", () => {
    const [half] = weld([put(0, { clip: [[1, 0, 0, 0.5]] })], kit);
    const xs = [...half!.index].map((i) => half!.places[3 * i]!);
    expect(Math.max(...xs)).toBeCloseTo(0.5);
    expect(new Set(half!.index).size).toBe(half!.count);
    // (tout est coupé : il ne reste rien, et rien ne casse)
    expect(weld([put(0, { clip: [[1, 0, 0, -1]] })], kit)[0]!.count).toBe(0);
  });

  it("retient où sont les triangles de chaque objet", () => {
    const placed = [
      put(1),
      put(2, { thing: 4 }),
      put(3, { thing: 4 }),
      put(4, { thing: 7, clip: [[1, 0, 0, 0.5]] }),
      put(5, { thing: 8, clip: [[1, 0, 0, -1]] }),
      put(20, { thing: 9 }),
      put(6, { thing: 4 }),
    ];
    const [near, far] = weld(placed, kit);
    // (deux pièces qui se suivent ne font qu'un morceau ; un objet tout coupé, aucun)
    expect([...near!.spans]).toEqual([4, 6, 12, 7, 18, 9, 4, 27, 6]);
    expect([...far!.spans]).toEqual([9, 0, 6]);
    expect([near!.square, far!.square]).toEqual(["0,0", "1,0"]);
    expect(squareOf(20, 0)).toBe("1,0");
    expect(squareOf(-0.5, 17)).toBe("-1,1");
  });

  it("dit quelle pièce manque au kit", () => {
    expect(() => weld([put(0, { piece: "tour" })], kit)).toThrow("tour");
  });

  it("ne met pas de terrain sous les bâtiments", () => {
    const plan: Blueprint = {
      ...{ version: 1, name: "Essai", spawns: [], arms: [] },
      ground: { x: 0, z: 0, w: 6, d: 5 },
      halls: [{ x: 1, z: 1, w: 2, d: 2, dress: "saloon" }],
    };
    const { index } = terrain(new Lattice(plan));
    expect(index.length / 6).toBe(30 - 4);
  });
});
