import type { Blueprint, Hall, Thing } from "./blueprint";
import { STRIDE, direct } from "./bake";
import { buildRoom, shiftOf } from "./build-room";
import { DRESSES } from "./dresses";
import { furnish } from "./furnish";
import { LAMPS, lampsOf } from "./lamps";
import { Lattice } from "./lattice";
import { objectOf } from "./objects";
import { inWall } from "./obstacles";
import type { Box } from "./shapes";
import { placed } from "./thing-box";
import { Tracer } from "./tracer";

const PLENTY = 200_000;
/** Une salle nue, une porte au sud et une à l'est */
const room = (dress: string, more: Partial<Hall> = {}): Blueprint => ({
  ...{ version: 1, name: "essai", spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 34, d: 34 },
  halls: [
    {
      ...{ x: 4, z: 4, w: 10, d: 8, dress: `planet/${dress}` },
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
const planet = Object.keys(DRESSES).filter((one) => one.startsWith("planet/"));
const closed = planet
  .filter((one) => !DRESSES[one]!.outside)
  .map((one) => one.slice("planet/".length));

/** Ce que les lampes seules envoient sur le sol d'une salle, mètre par mètre */
function lightOn(plan: Blueprint): readonly (number | null)[] {
  const lattice = new Lattice(plan);
  const [dx, dz] = shiftOf(lattice);
  const { x, z, w, d } = plan.halls[0]!;
  const count = w * d;
  const places = Array.from({ length: count }, (_, k) => [
    ...[x + (k % w) + 0.5 + dx, 0.03, z + Math.floor(k / w) + 0.5 + dz],
  ]).flat();
  const samples = {
    ...{ count, places: Float32Array.from(places) },
    normals: Float32Array.from({ length: 3 * count }, (_, k) => +(k % 3 === 1)),
    coarse: new Uint8Array(count),
  };
  const tracer = new Tracer(buildRoom(plan).blocks);
  const lamps = lampsOf(plan, [dx, dz]);
  const out = direct(samples, tracer, lamps, [0, 1, 0], 0, count);
  // (sous un meuble, on ne marche pas)
  return Array.from({ length: count }, (_, k) =>
    tracer.inside(places[3 * k]!, 0.3, places[3 * k + 2]!)
      ? null
      : out[STRIDE * k]!,
  );
}
const mean = (all: readonly number[]) =>
  all.reduce((sum, one) => sum + one, 0) / all.length;

describe("meubler la Planète K", () => {
  it.each([
    ["bunker", ["lampe-cage"]],
    ["mess", ["lampe-cage"]],
    ["dorm", ["lampe-cage"]],
    ["store", ["lampe-cage"]],
    ["command", ["lampe-cage"]],
    ["hull", ["lampe-alien"]],
    ["nest", ["lampe-alien"]],
    ["bridge", ["lampe-alien"]],
    ["cave", ["cristaux"]],
    ["desert", ["projecteur"]],
    ["slab", ["projecteur"]],
    ["deck", ["cristaux"]],
  ] as const)("%s : ses lampes à elle", (dress, wanted) => {
    const own = wanted.map((one) => `planet/${one}`);
    const seen = new Set<string>();
    for (const [w, d] of SIZES) {
      for (const seed of [1, 2, 3]) {
        const things = filled(room(dress, { w, d }), seed);
        const lamps = lampsIn(things);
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

  it.each(closed)("%s : on y voit assez clair pour jouer", (dress) => {
    for (const [w, d] of SIZES) {
      const plan = room(dress, { w, d });
      for (const seed of [1, 2]) {
        const lit = lightOn({ ...plan, things: filled(plan, seed) }).flatMap(
          (one) => one ?? [],
        );
        const name = `${dress} ${w} × ${d}, graine ${seed}`;
        expect(mean(lit), name).toBeGreaterThan(0.2);
        // (derrière une armoire, il fait noir ; pas dans un quart de la salle)
        const dark = lit.filter((one) => one < 0.03).length;
        expect(dark / lit.length, name).toBeLessThan(0.25);
      }
    }
  });

  it.each(Object.keys(LAMPS).filter((one) => one.startsWith("planet/")))(
    "%s n'est pas dans son propre objet : elle éclaire tout autour",
    (piece) => {
      const { hold, up } = objectOf(piece)!;
      const y = hold === "ceiling" ? up! : 0;
      const plan = room("bunker", { w: 9, d: 9 });
      const lit = lightOn({ ...plan, things: [{ piece, x: 8.5, z: 8.5, y }] });
      for (const [i, j] of [
        ...([
          [2, 4],
          [6, 4],
        ] as const),
        ...([
          [4, 2],
          [4, 6],
        ] as const),
      ]) {
        expect(lit[j * 9 + i], `${i}, ${j}`).toBeGreaterThan(0.1);
      }
    },
  );

  it("ce qui est pour dehors n'entre pas, et rien ne flotte seul", () => {
    const out = ["parasol", "debris-coque", "oeil-mort", "mat", "panneau"];
    const loose = ["hamac-alien", "linge"];
    for (const dress of planet.map((one) => one.slice("planet/".length))) {
      for (let seed = 1; seed <= 6; seed++) {
        const names = filled(room(dress, { w: 12, d: 10 }), seed).map(
          ({ piece }) => piece,
        );
        const inside = closed.includes(dress);
        const bad = names.filter((one) =>
          (inside ? out : []).some((name) => one === `planet/${name}`),
        );
        expect(bad, `${dress}, graine ${seed}`).toEqual([]);
        // (un hamac va entre ses deux cocons : un ensemble, pas un objet seul)
        const cocoons = names.filter((one) => one === "planet/cocon").length;
        for (const one of loose) {
          const alone = names.includes(`planet/${one}`) && cocoons < 2;
          expect(alone, `${one}, ${dress}, graine ${seed}`).toBe(false);
        }
      }
    }
  });

  it("dehors, des phares de camp d'un côté puis de l'autre ; dans la grotte, des cristaux", () => {
    const yard = room("slab", { w: 20, d: 12, walls: { s: "arch" } });
    const cave = room("cave", { w: 16, d: 11 });
    for (const seed of [1, 2, 3]) {
      const posts = lampsIn(filled(yard, seed));
      expect(posts.length).toBeGreaterThanOrEqual(3);
      expect(new Set(posts.map(({ z }) => z < 10)).size).toBe(2);
      expect(lampsIn(filled(cave, seed)).length).toBeGreaterThanOrEqual(6);
    }
  });

  it("une couverture ou des cristaux ne passent pas sous un mur", () => {
    const lattice = new Lattice(room("dorm"));
    let seen = 0;
    for (const dress of closed) {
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

  it("dans une grotte étroite, sans place contre un mur, une lampe au plafond", () => {
    const narrow = room("cave", {
      ...{ w: 2, d: 6 },
      walls: { n: "door", s: "door", e: "wall", w: "wall" },
    });
    for (const seed of [1, 2, 3]) {
      expect(lampsIn(filled(narrow, seed)).length).toBeGreaterThan(0);
    }
  });

  it("une passerelle entre deux toits reste nue : on y court", () => {
    const high = { ...{ w: 8, d: 2, level: 1 }, top: "open" } as const;
    for (const dress of ["slab", "deck"]) {
      for (const seed of [1, 2, 3]) {
        expect(filled(room(dress, high), seed)).toEqual([]);
        expect(filled(room(dress, { w: 8, d: 4 }), seed)).not.toEqual([]);
      }
    }
  });
});
