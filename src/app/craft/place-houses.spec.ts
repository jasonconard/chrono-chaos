// @ts-expect-error (les types de Node ne sont pas installés)
import { readFileSync } from "node:fs";
import type { Block } from "../sim/room";
import { type Blueprint, HALF, type House, STOREY } from "./blueprint";
import { shiftOf } from "./build-room";
import { DROP, GONE, LOW } from "./caps";
import { doorsOf } from "./doors";
import { HOUSES, housed } from "./house-list";
import { HOUSE_THINGS } from "./house-things";
import { readKit } from "./kit";
import { Lattice } from "./lattice";
import { modelOf, seenOf } from "./model";
import { type Placed, placePieces, placeThing } from "./place-pieces";
import { SAMPLES } from "./samples";
import { weld } from "./weld";
import { casts } from "./workshop";

/** Le kit et les bâtiments, bout à bout, comme le jeu les charge (craft-crew.ts) */
const files = ["western", "western-houses"].map(
  (name) => readFileSync(`src/assets/kit/${name}.glb`) as Uint8Array,
);
const whole = new Uint8Array(
  files.reduce((sum, { length }) => sum + length, 0),
);
files.reduce((at, file) => (whole.set(file, at), at + file.length), 0);
const kit = readKit(whole.buffer);

const TURNS = [undefined, 1, 2, 3] as const;
const OUT = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] } as const;
const alone = (house: House): Blueprint => ({
  ...{ version: 1, name: "Seul", spawns: [], arms: [], halls: [] },
  ...{ ground: { x: 0, z: 0, w: 40, d: 40 }, houses: [house] },
});
const at = (id: string, turn?: 1 | 2 | 3): House => ({
  ...{ id, x: 10, z: 12 },
  ...(turn ? { turn } : {}),
});
const cut = (plan: Blueprint, level = 0): Placed[] =>
  seenOf(new Lattice(plan), kit, { level, roofs: false });

/** Tous les triangles de ces pièces, dans le repère de la carte */
function facesOf(plan: Blueprint, placed: readonly Placed[]): number[][] {
  const [dx, dz] = shiftOf(new Lattice(plan));
  const [zone] = weld(placed, kit, Infinity);
  const { index, places } = zone!;
  return Array.from({ length: index.length / 3 }, (_, k) =>
    [0, 1, 2].flatMap((c) => {
      const v = 3 * index[3 * k + c]!;
      return [places[v]! - dx, places[v + 1]!, places[v + 2]! - dz];
    }),
  );
}

/** Combien de faces un trait à plat traverse, le long de x ou de z */
function crossed(
  faces: readonly number[][],
  from: readonly [number, number, number],
  axis: 0 | 2,
  long: number,
): number {
  const [u, v] = [axis === 0 ? 2 : 0, 1];
  return faces.filter((face) => {
    const p = [0, 3, 6].map((k) => face.slice(k, k + 3));
    const side = (a: number[], b: number[]) =>
      (b[u]! - a[u]!) * (from[v]! - a[v]!) -
      (b[v]! - a[v]!) * (from[u]! - a[u]!);
    const s = [side(p[0]!, p[1]!), side(p[1]!, p[2]!), side(p[2]!, p[0]!)];
    if (!(s.every((q) => q > 0) || s.every((q) => q < 0))) {
      return false;
    }
    const sum = s[0]! + s[1]! + s[2]!;
    const deep =
      (s[1]! * p[0]![axis]! + s[2]! * p[1]![axis]! + s[0]! * p[2]![axis]!) /
      sum;
    return deep > from[axis] - long && deep < from[axis] + long;
  }).length;
}

describe("un bâtiment, dessiné", () => {
  it("a toutes ses pièces dans le kit, à leur poids", () => {
    for (const { id, pieces } of HOUSES) {
      const sum = pieces.reduce(
        (all, piece) =>
          all +
          kit
            .get(id + piece)!
            .reduce((n, { index }) => n + index.length / 3, 0),
        0,
      );
      expect(sum).toBe(HOUSE_THINGS[id]!.triangles);
      expect(pieces).toContain(".top");
    }
  });

  it.each(HOUSES)(
    "$name : ses murs se baissent en entier, rien n'en reste debout",
    (spec) => {
      const plan = alone(at(spec.id));
      const { blocks, walls } = housed(plan.houses![0]!);
      const stairs = blocks.filter(({ rise, min }) => rise && min[1] < STOREY);
      for (let level = 0; level < spec.levels; level++) {
        const floor = facesOf(
          plan,
          placePieces(new Lattice(plan)).filter(
            ({ piece }) => piece === `${spec.id}.${level}`,
          ),
        );
        const near = (x: number, z: number, some: readonly Block[]) =>
          some.some(
            ({ min, max }) =>
              x > min[0] - 0.3 &&
              x < max[0] + 0.3 &&
              z > min[2] - 0.3 &&
              z < max[2] + 0.3,
          );
        const shell = walls
          .filter((wall) => wall.level === level)
          .map(({ block }) => blocks[block]!);
        const standing = floor.filter((face) => {
          const [x, y, z] = [0, 1, 2].map(
            (k) => (face[k]! + face[k + 3]! + face[k + 6]!) / 3,
          ) as [number, number, number];
          const high = y > level * STOREY + LOW + 0.3;
          return high && near(x, z, shell) && !near(x, z, stairs);
        });
        // (une corde, une hotte, des cierges : ce qui est contre un mur y reste)
        expect(standing.length).toBeLessThan(100);
      }
    },
  );

  it.each(HOUSES)(
    "$name, tourné : ses murs sont là où l'on se cogne, ses portes sont ouvertes",
    (spec) => {
      for (const turn of TURNS) {
        const plan = alone(at(spec.id, turn));
        const { rect, doors, walls, blocks } = housed(plan.houses![0]!);
        const faces = facesOf(
          plan,
          placePieces(new Lattice(plan)).filter(({ piece }) =>
            piece.startsWith(`${spec.id}.`),
          ),
        );
        for (const { x, z, to } of doors) {
          const [i, j] = OUT[to];
          // (à côté du milieu, où la forge a un poteau)
          const aside = 0.45;
          const eye = [
            ...[x - i * HALF + Math.abs(j) * aside, 1.6],
            z - j * HALF + Math.abs(i) * aside,
          ] as [number, number, number];
          expect(crossed(faces, eye, i ? 0 : 2, 0.4)).toBe(0);
        }
        for (const { block, side } of walls) {
          const { min, max } = blocks[block]!;
          const across = side === "n" || side === "s" || side === "x" ? 2 : 0;
          const middle = (k: 0 | 1 | 2) => (min[k] + max[k]) / 2;
          // (un peu à côté du milieu, pour ne pas viser l'arête de deux faces)
          const eye = [
            ...[middle(0) + 0.013, middle(1) + 0.029, middle(2) + 0.017],
          ] as [number, number, number];
          expect(crossed(faces, eye, across, 0.3)).toBeGreaterThan(0);
        }
        // (un auvent dépasse, plus haut qu'une tête)
        for (const face of faces) {
          const y = Math.min(face[1]!, face[4]!, face[7]!);
          const [x, z] = [face[0]!, face[2]!];
          const over = y < 2.2 ? 0.02 : 1.3;
          expect(x > rect.x - over && x < rect.x + rect.w + over).toBe(true);
          expect(z > rect.z - over && z < rect.z + rect.d + over).toBe(true);
        }
      }
    },
  );

  it("se voit étage par étage, sans son toit", () => {
    const names = (level: number, id = "saloon") =>
      cut(alone(at(id)), level)
        .map(({ piece }) => piece)
        .filter((piece) => piece.startsWith(id));
    const up = names(1).filter((piece) => piece.startsWith("saloon.1"));
    expect(names(0).every((piece) => piece.startsWith("saloon.0"))).toBe(true);
    expect(up.length).toBeGreaterThan(4);
    expect(names(1)).toHaveLength(names(0).length + up.length);
    // (de plus haut encore, il reste sans toit, comme une salle)
    expect(names(2)).toEqual(names(1));
    expect(names(-1)).toEqual([]);
    expect(names(1, "forge").every((piece) => piece !== "forge.top")).toBe(
      true,
    );
  });

  it("baisse le mur qui cache une pièce, où qu'il soit tourné", () => {
    // 1 nord, 2 sud, 4 ouest, 8 est : le côté du mur où il y a une pièce
    const bits = (turn?: 1 | 2 | 3) =>
      Object.fromEntries(
        cut(alone(at("saloon", turn)), 1)
          .filter(({ piece }) => /^saloon\.1.$/.test(piece))
          .map(({ piece, sides }) => [piece.slice(-1), sides]),
      );
    expect(bits()).toEqual({ n: 2, s: 1, w: 8, e: 4, z: 12 });
    // (un quart de tour : ce qui était au nord est à l'est)
    expect(bits(1)).toEqual({ n: 4, s: 8, w: 2, e: 1, z: 3 });
    expect(bits(2)).toEqual({ n: 1, s: 2, w: 4, e: 8, z: 12 });
    const below = cut(alone(at("saloon")), 1).filter(({ piece }) =>
      piece.startsWith("saloon.0"),
    );
    expect(below.every(({ sides }) => !sides)).toBe(true);
  });

  it("ferme le dessus de ses murs coupés", () => {
    for (const turn of TURNS) {
      const plan = alone(at("saloon", turn));
      const [dx, dz] = shiftOf(new Lattice(plan));
      const { walls, blocks } = housed(plan.houses![0]!);
      const lids = cut(plan).filter(({ piece }) => piece === "coupe");
      expect(lids.every(({ y }) => Math.abs(y - 3) < 1e-6)).toBe(true);
      for (const { level, block } of walls) {
        if (level > 0) {
          continue;
        }
        const { min, max } = blocks[block]!;
        const area = lids
          .filter(({ x, z }) => {
            const [i, j] = [x - dx, z - dz];
            return (
              i >= min[0] - 1e-6 &&
              i <= max[0] + 1e-6 &&
              j >= min[2] - 1e-6 &&
              j <= max[2] + 1e-6
            );
          })
          .reduce((sum, { clip }) => sum + (clip?.[0]?.[3] ?? 1), 0);
        const long = Math.max(max[0] - min[0], max[2] - min[2]);
        expect(area).toBeGreaterThanOrEqual(long - 0.4);
        // Un mur plein descend avec la coupe, le dessus d'une porte s'en va
        const full = min[1] < LOW;
        const flags = lids
          .filter(({ x, z }) => {
            const [i, j] = [x - dx, z - dz];
            return (
              i > min[0] - 0.01 && i < max[0] && j > min[2] && j < max[2] + 0.01
            );
          })
          .map(({ sides }) => sides! & (DROP | GONE));
        expect(!full || flags.includes(DROP)).toBe(true);
      }
      const ends = cut(plan).filter(({ piece }) => piece === "coupe-bout");
      expect(ends).toHaveLength(8);
    }
  });

  it("ne coupe ni ne ferme rien quand on voit son toit", () => {
    const plan = alone(at("hotel"));
    const all = seenOf(new Lattice(plan), kit, { level: 0, roofs: true });
    expect(all.some(({ piece }) => piece === "hotel.top")).toBe(true);
    expect(all.some(({ sides }) => !!sides)).toBe(false);
    expect(all.some(({ piece }) => piece.startsWith("coupe"))).toBe(false);
  });

  it("a ses battants, au milieu de ses quatre portes", () => {
    for (const turn of TURNS) {
      const plan = alone(at("saloon", turn));
      const lattice = new Lattice(plan);
      const doors = doorsOf(lattice);
      expect(doors).toHaveLength(4);
      expect(doors.every(({ y, tall }) => y === 0.2 && tall)).toBe(true);
      // (chaque battant ferme sa moitié du passage, à 5 cm près)
      const faces = facesOf(
        plan,
        placePieces(lattice, true).filter(({ piece }) => piece === "battant"),
      );
      for (const { x, z, along } of doors) {
        for (const side of [-1.1, -0.3, 0.3, 1.1]) {
          const eye = along === "x" ? [x + side, 1.3, z] : [x, 1.3, z + side];
          expect(
            crossed(
              faces,
              eye as [number, number, number],
              along === "x" ? 2 : 0,
              0.2,
            ),
          ).toBeGreaterThan(0);
        }
      }
    }
    expect(doorsOf(new Lattice(alone(at("hotel"))))).toEqual([]);
  });

  it("tient ses lampes par une chaîne, jusqu'à son plafond", () => {
    const plan = alone(at("saloon"));
    const { rect } = housed(plan.houses![0]!);
    const hung = (y: number, level?: number) =>
      placeThing(new Lattice(plan), {
        ...{ piece: "lustre-roue", y, x: rect.x + 6, z: rect.z + 7 },
        ...(level ? { level } : {}),
      }).find(({ piece }) => piece === "chaine");
    // (0,88 m du lustre à son crochet)
    expect(hung(1.5)!.scale![1]).toBeCloseTo(3.4 - 1.5 - 0.88);
    expect(hung(1.5, 1)!.scale![1]).toBeCloseTo(3 - 1.5 - 0.88);
    expect(hung(2.75)).toBeUndefined();
  });

  it("cache avec son mur ce qui y est accroché, et avec son toit ce qui y est posé", () => {
    const house = at("bank");
    const plan = { ...alone(house), things: housed(house).things };
    const seen = (level: number) =>
      cut(plan, level).filter(({ thing }) => thing !== undefined);
    const safe = seen(0).find(({ piece }) => piece === "porte-coffre")!;
    expect(safe).toBeDefined();
    const bags = (level: number) =>
      seen(level).filter(({ piece, y }) => piece === "sac" && y > 4);
    expect(bags(0)).toEqual([]);
    expect(bags(1)).toEqual([]);
    const inn = { ...alone(at("saloon")), things: housed(at("saloon")).things };
    const wheel = cut(inn).find(({ piece }) => piece === "roue-fortune")!;
    // (au mur de l'est, qui a la salle à l'ouest)
    expect(wheel.sides).toBe(4);
  });

  it("fait de l'ombre par ses blocs, et par son toit", () => {
    const house = at("saloon");
    const plan = { ...alone(house), things: housed(house).things };
    const lattice = new Lattice(plan);
    const dark = placePieces(lattice).filter((one) => casts(lattice, one));
    const names = new Set(dark.map(({ piece }) => piece));
    expect(names.has("saloon.top")).toBe(true);
    expect(
      [...names].filter((name) => name.startsWith("saloon.")),
    ).toHaveLength(1);
    // (le soleil n'entre que par les fenêtres : rien pour un meuble de l'intérieur)
    expect(names.has("piano")).toBe(false);
    expect(names.has("table-jeu")).toBe(false);
  });

  it("pèse dans la jauge autant qu'annoncé", () => {
    const empty = { ...alone(at("saloon")), houses: [] };
    const shown = { level: 0, roofs: true };
    const bare = modelOf(empty, kit, shown).triangles;
    for (const { id, triangles } of HOUSES) {
      const plan = { ...alone(at(id)), things: housed(at(id)).things };
      // (en plus : les battants et les chaînes)
      const more = modelOf(plan, kit, shown).triangles - bare - triangles;
      expect(more).toBeGreaterThanOrEqual(0);
      expect(more).toBeLessThan(1200);
    }
  });

  it("ne change rien à une carte sans bâtiment", () => {
    const placed = placePieces(new Lattice(SAMPLES.moyenne), true);
    const again = placePieces(
      new Lattice({ ...SAMPLES.moyenne, houses: [] }),
      true,
    );
    expect(again).toEqual(placed);
  });
});
