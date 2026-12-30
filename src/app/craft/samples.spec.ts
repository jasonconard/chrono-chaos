import { navIn } from "../sim/nav-in";
import type { Block } from "../sim/room";
import { createWorld, stepWorld } from "../sim/world";
import { Floor, lonelyIn } from "./auto";
import { type Blueprint, ERAS, STOREY } from "./blueprint";
import { buildRoom, shiftOf } from "./build-room";
import { inspect } from "./check";
import { Lattice } from "./lattice";
import { SAMPLES } from "./samples";
import { erasOf, layoutOf } from "./sheets";

const still = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
/** (sauf dans la terre d'un relief : un mur s'y enfonce, et un objet posé en pente aussi) */
const over = (a: Block, b: Block) =>
  a.soil === b.soil &&
  [0, 1, 2].every(
    (k) => a.min[k]! < b.max[k]! - 1e-6 && b.min[k]! < a.max[k]! - 1e-6,
  );

describe("les cartes d'essai", () => {
  const plans: [string, Blueprint][] = Object.entries(SAMPLES);
  for (const [id, plan] of plans) {
    const room = buildRoom(plan);

    it(`${id} : des blocs sans chevauchement`, () => {
      const solid = room.blocks.filter(({ open }) => !open);
      const clash = solid.flatMap((a, i) =>
        solid.slice(i + 1).filter((b) => over(a, b)),
      );
      expect(clash).toEqual([]);
    });

    it(`${id} : tout s'atteint à pied, aller et retour`, () => {
      const nav = navIn(room);
      const [first, ...rest] = [
        ...room.spawns,
        ...room.pickups,
        ...(room.kits ?? []),
      ];
      const lost = rest.filter(
        (spot) => !nav.path(first!, spot, []) || !nav.path(spot, first!, []),
      );
      expect(lost).toEqual([]);
    });
  }

  it("epoques : trois siècles empilés, chacun avec ses armes, dans une seule image", () => {
    const { halls, spawns, arms } = SAMPLES.epoques;
    expect(spawns.length).toBe(8);
    expect(new Set(arms.map(({ level = 0 }) => level)).size).toBeGreaterThan(2);
    const ages = halls.map(({ dress }) => dress.split("/")[0]);
    expect(ages).toEqual(expect.arrayContaining(["castle", "tower", "saloon"]));
    const { wide, high } = layoutOf(erasOf(SAMPLES.epoques));
    expect(Math.max(wide, high)).toBeLessThanOrEqual(4096);
  });

  it("chateau : une place forte pour huit, des cachots au chemin de ronde", () => {
    const plan: Blueprint | undefined = plans.find(
      ([id]) => id === "chateau",
    )?.[1];
    expect(plan?.spawns.length).toBe(8);
    expect(new Set(plan?.arms.map(({ level = 0 }) => level))).toEqual(
      new Set([-1, 0, 1]),
    );
    expect(plan?.gadgets?.some(({ kind }) => kind === "gate")).toBe(true);
    expect(new Set(plan?.kits?.map(({ gives }) => gives))).toEqual(
      new Set(["health", "armor"]),
    );
  });

  it("chateau : le tunnel du prisonnier va des cachots au cellier sans remonter", () => {
    const nav = navIn(buildRoom(SAMPLES.chateau));
    const path: number[] = [];
    const [cell, cellar] = [
      { x: -7.5, y: -3.8, z: 2.3 },
      { x: 10.25, y: -3.8, z: -8.75 },
    ];
    expect(nav.path(cell, cellar, path)).toBe(true);
    expect(Math.max(...path.map((at) => nav.height(at)))).toBeLessThan(-3);
  });

  it("villa : un manoir pour huit, du labo aux chambres, avec ses trois pièges", () => {
    const plan: Blueprint = SAMPLES.villa;
    expect(plan.spawns.length).toBe(8);
    expect(new Set(plan.arms.map(({ level = 0 }) => level))).toEqual(
      new Set([-1, 0, 1]),
    );
    expect(new Set(plan.arms.map(({ slot }) => slot)).size).toBe(4);
    expect(plan.areas).toHaveLength(3);
    expect(plan.bases).toHaveLength(2);
    const kinds = plan.gadgets?.map(({ kind }) => kind);
    expect(kinds).toEqual(
      expect.arrayContaining(["secret", "ceiling", "lustre"]),
    );
    expect(inspect(plan).faults).toEqual([]);
  });

  it("villa : il suffit d'un escalier pour monter, et d'un pour descendre", () => {
    const { flights = [], ...plan }: Blueprint = SAMPLES.villa;
    const lonely = (...gone: readonly number[]) =>
      lonelyIn(
        new Floor({
          ...{ ...plan, gadgets: [] },
          flights: flights.filter((_, k) => !gone.includes(k)),
        }),
      ).map((k) => plan.halls[k]!.dress);
    // (deux dans le hall et un dehors ; puis le labo, la cuisine et le cimetière)
    for (const gone of [[0, 1], [2], [3, 4], [3, 5], [4, 5]]) {
      expect(lonely(...gone), `sans ${gone.join(" ni ")}`).toEqual([]);
    }
    // (sans aucun de ceux de la cave, on n'y descend plus)
    const cellars = plan.halls.filter(({ level }) => level === -1);
    expect(lonely(3, 4, 5)).toEqual(cellars.map(({ dress }) => dress));
  });

  it("villa : le labo rejoint la crypte par la galerie, sans remonter", () => {
    const nav = navIn(buildRoom(SAMPLES.villa));
    const [dx, dz] = shiftOf(new Lattice(SAMPLES.villa));
    const path: number[] = [];
    const [lab, crypt] = [
      { x: 12 + dx, y: -STOREY, z: 13.5 + dz },
      { x: 38 + dx, y: -STOREY, z: 36 + dz },
    ];
    expect(nav.path(lab, crypt, path)).toBe(true);
    expect(Math.max(...path.map((at) => nav.height(at)))).toBeLessThan(-3);
  });

  it("ruelle : un quartier pour huit, de la cave aux toits, avec son bar caché", () => {
    const plan: Blueprint = SAMPLES.ruelle;
    expect(plan.spawns.length).toBe(8);
    expect(new Set(plan.arms.map(({ level = 0 }) => level))).toEqual(
      new Set([-1, 0, 1, 2]),
    );
    expect(new Set(plan.arms.map(({ slot }) => slot)).size).toBe(4);
    expect(plan.areas).toHaveLength(3);
    expect(plan.bases).toHaveLength(2);
    expect(plan.gadgets?.map(({ kind }) => kind)).toContain("secret");
    expect(inspect(plan).faults).toEqual([]);
  });

  it("ruelle : il suffit d'un escalier pour aller partout, et le coffre a deux entrées", () => {
    const { flights = [], halls, ...plan }: Blueprint = SAMPLES.ruelle;
    const lonely = (...gone: readonly number[]) =>
      lonelyIn(
        new Floor({
          ...{ ...plan, halls, gadgets: [] },
          flights: flights.filter((_, k) => !gone.includes(k)),
        }),
      ).map((k) => halls[k]!.dress);
    flights.forEach((_, k) => {
      expect(lonely(k), `sans l'escalier ${k}`).toEqual([]);
    });
    // Les toits du haut et la planche qui les relie : sans leurs deux escaliers, personne
    const [first, second] = flights.flatMap(({ level }, k) =>
      level === 1 ? [k] : [],
    );
    expect(lonely(first!, second!)).toContain("alley/roof");
    expect(flights.filter(({ level }) => level === -1)).toHaveLength(2);
  });

  it("ruelle : du bar au coffre par le tunnel, et du garage au toit de l'hôtel par une planche", () => {
    const plan: Blueprint = SAMPLES.ruelle;
    const nav = navIn(buildRoom(plan));
    const [dx, dz] = shiftOf(new Lattice(plan));
    const heights = (
      [x, z, level]: readonly [number, number, number],
      [i, j, up]: readonly [number, number, number],
    ) => {
      const path: number[] = [];
      const [from, to] = [
        { x: x + dx, y: level * STOREY, z: z + dz },
        { x: i + dx, y: up * STOREY, z: j + dz },
      ];
      expect(nav.path(from, to, path)).toBe(true);
      return path.map((at) => nav.height(at));
    };
    expect(Math.max(...heights([23, 16, -1], [19, 38, -1]))).toBeLessThan(-3);
    // (sans redescendre : d'un toit à l'autre)
    const roofs = heights([5, 14, 1], [27, 15, 2]);
    expect(Math.min(...roofs)).toBeGreaterThan(3);
    const south = heights([10, 35, 1], [25, 34, 1]);
    expect(Math.min(...south)).toBeGreaterThan(3);
  });

  it("karaoke : toute une rue, un étage de sommeil, et deux chemins pour y monter", () => {
    const plan: Blueprint = SAMPLES.karaoke;
    expect(plan.spawns.length).toBeGreaterThanOrEqual(8);
    expect(new Set(plan.arms.map(({ slot }) => slot)).size).toBe(4);
    expect(inspect(plan).faults).toEqual([]);
    expect(inspect(plan).modes.length).toBe(11);
    // Sans l'un des escaliers, on va encore partout, sauf sur le toit de la réserve
    const { flights = [], halls } = plan;
    const rear = flights.length - 1;
    const without = (gone: number) =>
      lonelyIn(
        new Floor({ ...plan, flights: flights.filter((_, k) => k !== gone) }),
      ).map((k) => halls[k]!.dress);
    expect(without(rear)).toEqual([]);
    const bar = flights.findIndex(({ x, z }) => x === 22 && z === 11);
    expect(bar).toBeGreaterThanOrEqual(0);
    expect(without(bar)).toEqual([]);
    // Neuf des quatorze habillages, au moins
    expect(new Set(halls.map(({ dress }) => dress)).size).toBeGreaterThan(9);
  });

  it("ruelle : le pavé d'à côté n'efface aucun mur, et n'en dresse aucun", () => {
    const lattice = new Lattice(SAMPLES.ruelle);
    const along = (axis: "x" | "z", line: number, from: number, to: number) =>
      Array.from({ length: to - from }, (_, k) =>
        axis === "z"
          ? lattice.edge(0, "z", line, from + k).kind
          : lattice.edge(0, "x", from + k, line).kind,
      );
    // La laverie, le coffre, puis l'arrière de la banque et du passage
    expect(along("z", 13, 31, 38)).toEqual([
      ...["wall", "window", "window", "wall", "wall", "wall", "wall"],
    ]);
    expect(along("z", 17, 33, 42)).toEqual(Array(9).fill("wall"));
    expect(along("z", 17, 31, 33)).toEqual(["none", "none"]);
    expect(along("x", 38, 13, 17)).toEqual(Array(4).fill("none"));
    expect(along("x", 41, 32, 36)).toEqual(Array(4).fill("none"));
  });

  it("planete : un bunker et un vaisseau pour huit, de la grotte aux toits, avec sa tourelle", () => {
    const plan: Blueprint = SAMPLES.planete;
    expect(plan.spawns.length).toBe(8);
    expect(new Set(plan.arms.map(({ level = 0 }) => level))).toEqual(
      new Set([-1, 0, 1]),
    );
    expect(new Set(plan.arms.map(({ slot }) => slot)).size).toBe(4);
    expect(plan.areas).toHaveLength(3);
    expect(plan.bases).toHaveLength(2);
    expect(plan.gadgets?.map(({ kind }) => kind)).toEqual(["turret"]);
    expect(erasOf(plan)).toContain("planet");
    expect(inspect(plan).faults).toEqual([]);
  });

  it("planete : il suffit d'un escalier pour aller partout, et la grotte en a trois", () => {
    const { flights = [], halls, ...plan }: Blueprint = SAMPLES.planete;
    const lonely = (...gone: readonly number[]) =>
      lonelyIn(
        new Floor({
          ...{ ...plan, halls },
          flights: flights.filter((_, k) => !gone.includes(k)),
        }),
      ).map((k) => halls[k]!.dress);
    // (le palier du dehors s'en va avec son escalier)
    flights.forEach((_, k) => {
      expect(lonely(k), `sans l'escalier ${k}`).toEqual(
        k === 1 ? ["planet/slab"] : [],
      );
    });
    const low = flights.flatMap(({ level }, k) => (level === -1 ? [k] : []));
    expect(low).toHaveLength(3);
    // (un seul des trois suffit encore pour toute la cave)
    for (const kept of low) {
      expect(lonely(...low.filter((k) => k !== kept))).toEqual([]);
    }
    expect(lonely(...low)).toContain("planet/cave");
  });

  it("planete : du bunker au vaisseau par la tranchée, ou par-dessous sans remonter", () => {
    const plan: Blueprint = SAMPLES.planete;
    const nav = navIn(buildRoom(plan));
    const [dx, dz] = shiftOf(new Lattice(plan));
    const path: number[] = [];
    const spot = (x: number, z: number, level = 0) => ({
      ...{ x: x + dx, y: level * STOREY, z: z + dz },
    });
    expect(nav.path(spot(8, 24.6, -1), spot(40, 21, -1), path)).toBe(true);
    expect(Math.max(...path.map((at) => nav.height(at)))).toBeLessThan(-3);
    // (tout droit : du sas au trou de la coque, à deux coudes près)
    expect(nav.path(spot(15.5, 23), spot(36, 20.4), path)).toBe(true);
    const long = path
      .slice(1)
      .reduce(
        (sum, at, k) =>
          sum +
          Math.hypot(nav.x(at) - nav.x(path[k]!), nav.z(at) - nav.z(path[k]!)),
        0,
      );
    expect(long).toBeLessThan(27);
  });

  it("univers : les sept univers, chacun chez soi, dans une seule image de 4 096 px", () => {
    const plan: Blueprint = SAMPLES.univers;
    const eras = erasOf(plan);
    expect([...eras].sort()).toEqual([...ERAS].sort());
    const { wide, high } = layoutOf(eras);
    expect(wide).toBeLessThanOrEqual(4096);
    expect(high).toBeLessThanOrEqual(4096);
    const homes = plan.halls.map(({ dress }) =>
      dress.includes("/") ? dress.split("/")[0] : "town",
    );
    expect(new Set(homes)).toEqual(new Set(ERAS));
    expect(new Set(plan.halls.map(({ level = 0 }) => level))).toEqual(
      new Set([-1, 0, 1]),
    );
    expect(inspect(plan).faults).toEqual([]);
  });

  it("les bots vont partout dans la moyenne, sans rester coincés", () => {
    const room = buildRoom(SAMPLES.moyenne);
    const nav = navIn(room);
    // Des carreaux de 2 m, étage par étage
    const key = (x: number, y: number, z: number) =>
      `${Math.floor(x / 2)},${Math.round(y / 1.9)},${Math.floor(z / 2)}`;
    const all = new Set<string>();
    nav.eachCell((cell) =>
      all.add(key(nav.x(cell), nav.height(cell), nav.z(cell))),
    );
    const seen = new Set<string>();
    const stuck: number[][] = [];
    for (let seed = 1; seed <= 3; seed++) {
      const world = createWorld(room, {
        bots: [
          ...(["cowboy", "rosa", "rascasse", "noel"] as const),
          ...(["alba", "juno", "cowboy", "rosa"] as const),
        ],
        seed,
      });
      world.me.safe = Infinity;
      const idle = world.fighters.map(() => 0);
      for (let s = 0; s < 120; s++) {
        const before = world.fighters.map(({ body }) => ({ ...body }));
        for (let i = 0; i < 60; i++) {
          stepWorld(world, still, 1 / 60, () => undefined);
          for (const { body, alive, brain } of world.fighters) {
            if (alive && brain && i % 10 === 0) {
              seen.add(key(body.x, body.y, body.z));
            }
          }
        }
        world.fighters.forEach(({ body, alive, brain }, i) => {
          const { x, z } = before[i]!;
          const rooted = Math.hypot(body.x - x, body.z - z) < 0.05;
          const calm = alive && brain && !brain.hideout && !brain.visible;
          idle[i] = rooted && calm ? idle[i]! + 1 : 0;
          if (idle[i] === 6) {
            stuck.push([seed, body.x, body.y, body.z]);
          }
        });
      }
    }
    expect(stuck).toEqual([]);
    const been = [...all].filter((spot) => seen.has(spot));
    expect(been.length / all.size).toBeGreaterThan(0.6);
  }, 60_000);
});
