import type { Blueprint, Hall, Thing } from "./blueprint";
import { furnish } from "./furnish";
import { LAMPS } from "./lamps";
import { Lattice } from "./lattice";
import { hangs } from "./lots";
import { objectOf } from "./objects";
import { placed } from "./thing-box";

const PLENTY = 200_000;
/** Une salle nue, une porte au sud et une à l'est */
const room = (dress: string, more: Partial<Hall> = {}): Blueprint => ({
  ...{ version: 1, name: "essai", spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 34, d: 34 },
  halls: [
    {
      ...{ x: 4, z: 4, w: 10, d: 8, dress: `manor/${dress}` },
      walls: { s: "door", n: "wall", e: "door", w: "wall" },
      ...more,
    },
  ],
});
const filled = (plan: Blueprint, seed: number): readonly Thing[] =>
  furnish(plan, 0, seed, PLENTY).things ?? [];
const lampsIn = (things: readonly Thing[]) =>
  things.filter(({ piece }) => LAMPS[piece]);
const SIZES = [
  ...[
    [4, 4],
    [7, 5],
  ],
  ...[
    [10, 8],
    [14, 10],
  ],
] as const;

describe("meubler la villa", () => {
  // (la première lampe posée : un lot en apporte parfois une autre)
  it.each([
    ["lab", ["neon", "scialytique"]],
    ["crypt", ["lampe-cave", "chandelle-murale"]],
    ["mine", ["lampe-cave"]],
    ["attic", ["lampe-cave"]],
    ["glasshouse", ["lampe-cave"]],
    ["sixties", ["suspension"]],
    ["kitchen", ["suspension"]],
    ["yard", ["lampadaire"]],
    ["garden", ["lampadaire"]],
    ["hall", ["lustre", "applique"]],
    ["library", ["lustre", "applique"]],
  ] as const)("%s : ses lampes à elle", (dress, wanted) => {
    const own = wanted.map((one) => `manor/${one}`);
    for (const [w, d] of SIZES) {
      for (const seed of [1, 2, 3]) {
        const lamps = lampsIn(filled(room(dress, { w, d }), seed));
        const name = `${dress} ${w} × ${d}, graine ${seed}`;
        expect(lamps.length, name).toBeGreaterThan(0);
        const others = lamps.filter(({ piece }) => !own.includes(piece));
        expect(others, name).toEqual([]);
      }
    }
  });

  it("aucun coin d'une salle fermée n'est loin d'une lampe", () => {
    for (const dress of ["lab", "crypt", "mine", "attic", "kitchen"]) {
      for (const [w, d] of SIZES) {
        const lamps = lampsIn(filled(room(dress, { w, d }), 4));
        for (const [i, j] of [
          ...([0.5, w - 0.5] as const).flatMap((a) =>
            [0.5, d - 0.5].map((b) => [a, b] as const),
          ),
          [w / 2, d / 2] as const,
        ]) {
          const lit = lamps.some(
            ({ x, z, piece }) =>
              Math.hypot(x - 4 - i, z - 4 - j) < LAMPS[piece]!.reach * 0.85,
          );
          expect(lit, `${dress} ${w} × ${d} en ${i}, ${j}`).toBe(true);
        }
      }
    }
  });

  it("un scialytique vient avec sa table d'opération, et pas sans elle", () => {
    let seen = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const things = filled(room("lab", { w: 12, d: 10 }), seed);
      const [tables, beams] = ["table-operation", "scialytique"].map((id) =>
        things.filter(({ piece }) => piece === `manor/${id}`),
      );
      expect(beams).toHaveLength(tables!.length);
      tables!.forEach((table, k) => {
        const { x, z } = beams![k]!;
        expect(Math.hypot(x - table.x, z - table.z)).toBeLessThan(0.1);
      });
      seen += tables!.length;
    }
    expect(seen).toBeGreaterThan(2);
  });

  it("dehors, des lampadaires contre les murs, d'un côté puis de l'autre", () => {
    const plan = room("yard", { w: 20, d: 12, walls: { s: "arch" } });
    for (const seed of [1, 2, 3]) {
      const posts = lampsIn(filled(plan, seed));
      expect(posts.length).toBeGreaterThanOrEqual(3);
      for (const { z, y = 0 } of posts) {
        expect(Math.min(z - 4, 16 - z)).toBeLessThan(1.5);
        expect(y).toBe(0);
      }
      expect(new Set(posts.map(({ z }) => z < 10)).size).toBe(2);
    }
  });

  it("un tapis reste dans sa salle", () => {
    let seen = 0;
    for (const dress of ["salon", "sixties"]) {
      for (let seed = 1; seed <= 20; seed++) {
        for (const thing of filled(room(dress), seed)) {
          if (thing.piece !== "manor/tapis-rond") {
            continue;
          }
          const box = placed(objectOf(thing.piece)!.box, thing);
          const name = `${dress}, graine ${seed}`;
          expect(Math.min(box[0], box[2]), name).toBeGreaterThan(4);
          expect(box[3], name).toBeLessThan(14);
          expect(box[5], name).toBeLessThan(12);
          seen++;
        }
      }
    }
    expect(seen).toBeGreaterThan(5);
  });

  it("une bougie ne pend jamais dans le vide d'une porte", () => {
    const pierced = room("crypt", {
      ...{ w: 4, d: 4 },
      walls: { n: "window", s: "door", e: "door", w: "window" },
    });
    const lattice = new Lattice(pierced);
    const lamps = lampsIn(filled(pierced, 1));
    expect(lamps.length).toBeGreaterThan(0);
    for (const lamp of lamps) {
      const { hold } = objectOf(lamp.piece)!;
      expect(hold === "ceiling" || hangs(lattice, lamp)).toBe(true);
    }
  });
});
