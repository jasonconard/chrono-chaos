import type { Blueprint, Hall, Thing } from "./blueprint";
import { DRESSES } from "./dresses";
import { furnish } from "./furnish";
import { LAMPS } from "./lamps";
import { Lattice } from "./lattice";
import { hangs } from "./lots";
import { objectOf } from "./objects";
import { inWall } from "./obstacles";
import type { Box } from "./shapes";
import { placed } from "./thing-box";

const PLENTY = 200_000;
/** Une salle nue, une porte au sud et une à l'est */
const room = (dress: string, more: Partial<Hall> = {}): Blueprint => ({
  ...{ version: 1, name: "essai", spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 34, d: 34 },
  halls: [
    {
      ...{ x: 4, z: 4, w: 10, d: 8, dress: `alley/${dress}` },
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
const alley = Object.keys(DRESSES).filter((one) => one.startsWith("alley/"));
const closed = alley
  .filter((one) => !DRESSES[one]!.outside)
  .map((one) => one.slice("alley/".length));

describe("meubler Bourbon Alley", () => {
  it.each([
    ["flat", ["suspension"]],
    ["office", ["suspension"]],
    ["speakeasy", ["suspension"]],
    ["kitchen", ["suspension"]],
    ["laundry", ["suspension"]],
    ["garage", ["suspension"]],
    ["bank", ["lustre", "suspension"]],
    ["hotel", ["lustre", "suspension"]],
    ["cinema", ["lustre", "suspension"]],
    ["cellar", ["suspension", "applique"]],
    ["store", ["suspension", "applique"]],
    ["street", ["reverbere"]],
    ["lane", ["reverbere"]],
    ["roof", ["reverbere"]],
  ] as const)("%s : ses lampes à elle", (dress, wanted) => {
    const own = wanted.map((one) => `alley/${one}`);
    const seen = new Set<string>();
    for (const [w, d] of SIZES) {
      for (const seed of [1, 2, 3]) {
        const things = filled(room(dress, { w, d }), seed);
        // (de quoi casser : une lampe à pétrole ne compte pas)
        const lamps = lampsIn(things).filter(({ piece }) => piece !== "lampe");
        const name = `${dress} ${w} × ${d}, graine ${seed}`;
        expect(lamps.length, name).toBeGreaterThan(0);
        const others = lamps.filter(({ piece }) => !own.includes(piece));
        expect(others, name).toEqual([]);
        lamps.forEach(({ piece }) => seen.add(piece));
      }
    }
    expect([...seen].sort()).toEqual([...own].sort());
  });

  it.each(closed)("%s : aucun coin n'est loin d'une lampe", (dress) => {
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
  });

  it("ce qui est pour dehors n'entre pas, et la rue n'est pas sur le toit", () => {
    const out = ["store", "parasol", "enseigne-hotel", "berline", "camion"];
    for (const dress of closed) {
      for (let seed = 1; seed <= 6; seed++) {
        const names = filled(room(dress, { w: 12, d: 10 }), seed).map(
          ({ piece }) => piece,
        );
        const bad = names.filter((one) =>
          out.some((name) => one === `alley/${name}`),
        );
        expect(bad, `${dress}, graine ${seed}`).toEqual([]);
      }
    }
    for (let seed = 1; seed <= 6; seed++) {
      const names = filled(room("roof", { w: 14, d: 10 }), seed).map(
        ({ piece }) => piece,
      );
      expect(names).not.toContain("alley/berline");
      expect(names).not.toContain("alley/kiosque");
    }
  });

  it("dehors, des becs de gaz contre les murs, d'un côté puis de l'autre", () => {
    const plan = room("street", { w: 20, d: 12, walls: { s: "arch" } });
    for (const seed of [1, 2, 3]) {
      const posts = lampsIn(filled(plan, seed));
      expect(posts.length).toBeGreaterThanOrEqual(3);
      expect(new Set(posts.map(({ z }) => z < 10)).size).toBe(2);
    }
  });

  it("un tapis, une flaque ou des billets ne passent pas sous un mur", () => {
    const lattice = new Lattice(room("hotel"));
    let seen = 0;
    for (const dress of ["hotel", "flat", "office", "lane", "cellar"]) {
      for (let seed = 1; seed <= 20; seed++) {
        for (const thing of filled(room(dress), seed)) {
          const { hold, box } = objectOf(thing.piece)!;
          if (hold !== "floor") {
            continue;
          }
          const name = `${thing.piece}, ${dress}, graine ${seed}`;
          const [x0, y0, z0, x1, y1, z1] = placed(box, thing);
          // (un bidon adossé peut toucher le mur)
          const core = [x0 + 0.03, y0, z0 + 0.03, x1 - 0.03, y1, z1 - 0.03];
          expect(inWall(lattice, core as unknown as Box, 0), name).toBe(false);
          seen++;
        }
      }
    }
    expect(seen).toBeGreaterThan(200);
  });

  it("une applique ne pend jamais devant une porte", () => {
    const pierced = room("cellar", {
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
