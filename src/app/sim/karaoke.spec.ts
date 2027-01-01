import { BOARDS, KARAOKE, THINGS } from "./karaoke";
import { FLOORS } from "./karaoke-shell";
import { Nav } from "./nav";
import { castRay } from "./ray";
import type { Block, Spot } from "./room";
import { PlayerInput, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
/** Des parties entières : laisser le temps à un ordinateur occupé (ms) */
const LONG = 60_000;
const AXES = [0, 1, 2] as const;
const { road: D, one: U, two: V, roof: R } = FLOORS;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const nav = new Nav(KARAOKE.blocks);
type Point = readonly [x: number, y: number, z: number];
type Place = Omit<Spot, "yaw">;
const reach = (a: Place, b: Place, by = nav) => by.path(a, b, []);
const STREET: Place = { x: 0.3, y: D, z: 0.3 };
const { kits = [], areas = [], bases = [] } = KARAOKE;

/** Chaque lieu, et le sol où l'on s'y tient */
const PLACES = {
  "la ruelle des lanternes": [-10, 0, -21],
  "la ruelle de service": [10, 0, 21],
  "la cour des distributeurs": [21, 0, -18],
  "la cour des poubelles": [-21, 0, 18],
  "les pinces à peluches": [-14.4, 0, -12],
  "les bornes d'arcade": [-15.9, U, -11.6],
  "le jeu de danse": [-14, V, -8],
  "le balcon de la salle de jeux": [-11, V, -4.3],
  "le toit de la salle de jeux": [-14, R, -11],
  "le comptoir à ramen": [8, 0, -7.4],
  "la cuisine": [6, 0, -14.4],
  "les sushis": [4.2, U, -8],
  "le bar minuscule": [7, V, -11],
  "le balcon du bar": [8.6, V, -4.3],
  "le toit du monstre": [6, R, -13.6],
  "la supérette": [-8, 0, 7],
  "la réserve": [-6, 0, 15],
  "la première salle de karaoké": [-10.4, U, 7.4],
  "la salle du milieu": [-10.4, U, 11.8],
  "la salle du fond": [-10.4, U, 16.4],
  "la grande salle": [-6, V, 13],
  "le toit du karaoké": [-6, R, 12],
  "l'accueil de l'hôtel": [14, 0, 7.4],
  "les bains": [10.2, 0, 14.6],
  "les cabines du premier": [14, U, 11.3],
  "le salon du patron": [14, V, 6.3],
  "le bureau du patron": [14, V, 14],
  "le toit de l'hôtel": [14, R, 12],
} as const satisfies Record<string, Point>;

const sees = (a: Spot, b: Spot) => {
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const far = Math.hypot(dx, dy, dz);
  const ray = {
    ...{ x: a.x, y: a.y + 1.5, z: a.z },
    ...{ dx: dx / far, dy: dy / far, dz: dz / far },
  };
  return !castRay(ray, KARAOKE.blocks, [], far);
};

/** La carte, avec ces endroits bouchés */
const corked = (corks: readonly Point[]) =>
  new Nav([
    ...KARAOKE.blocks,
    ...corks.map(([x, y, z]): Block => ({
      ...{ look: "crate", min: [x - 0.9, y, z - 0.9] },
      max: [x + 0.9, y + 2.4, z + 0.9],
    })),
  ]);

describe("Karaoké-chō", () => {
  it("n'a que des blocs pleins, qui ne se traversent pas", () => {
    const bad: unknown[] = [];
    KARAOKE.blocks.forEach((a, i) => {
      if (AXES.some((k) => a.max[k] <= a.min[k])) {
        bad.push([a.min, a.max]);
      }
      for (const b of KARAOKE.blocks.slice(i + 1)) {
        const cut = AXES.every(
          (k) => a.min[k] < b.max[k] - 1e-6 && b.min[k] < a.max[k] - 1e-6,
        );
        if (cut && !a.open && !b.open) {
          bad.push([a.min, a.max, b.min, b.max]);
        }
      }
    });
    expect(bad).toEqual([]);
  });

  it("pose les départs, les armes, les kits et les lieux à tenir sur un sol relié à la rue", () => {
    const spots = [
      ...[...KARAOKE.spawns, ...KARAOKE.pickups, ...kits, ...areas, ...bases],
    ];
    const bad = spots.filter(
      ({ x, y, z }) =>
        !(Math.abs(nav.heightAt(x, z, y + 0.1) - y) < 0.05) ||
        !reach(STREET, { x, y, z }) ||
        !reach({ x, y, z }, STREET),
    );
    expect(bad.map(({ x, y, z }) => [x, y, z])).toEqual([]);
  });

  it("mène partout, et en ramène", () => {
    const bad = Object.entries(PLACES).filter(
      ([, [x, y, z]]) =>
        !(Math.abs(nav.heightAt(x, z, y + 0.1) - y) < 0.05) ||
        !reach(STREET, { x, y, z }) ||
        !reach({ x, y, z }, STREET),
    );
    expect(bad).toEqual([]);
  });

  it("garde un autre chemin vers chaque étage quand un escalier est bouché", () => {
    /** Le milieu des trois volées, dedans et dehors, côté nord ; le sud est retourné */
    const north = {
      jeux: {
        inside: [-5.2, -7.2, -5.2].map((x) => [x, -12.7]),
        outside: [-9.3, -15.9].map((x) => [x, -19.3]).concat([[-21.3, -16.2]]),
      },
      restos: {
        inside: [0.2, 2.2, 0.2].map((x) => [x, -12.7]),
        outside: [0.8, 7.4].map((x) => [x, -19.3]).concat([[12.8, -16.2]]),
      },
    };
    const bridges: Point[] = [
      [-2.5, R, -16.8],
      [2.5, R, 16.8],
      [-8.4, R, 0],
    ];
    const floors = [U, V, R] as const;
    const homes = {
      jeux: [-14, -16.6],
      restos: [6, -11.4],
    } as const;
    for (const [name, sides] of Object.entries(north)) {
      for (const turn of [1, -1]) {
        for (const flights of Object.values(sides)) {
          const corks = flights.map(([x, z], i): Point => [
            x! * turn,
            i * U + 1.2,
            z! * turn,
          ]);
          const other = corked([...corks, ...bridges]);
          for (const y of floors) {
            const [x, z] = homes[name as keyof typeof homes];
            const there = { x: x * turn, y, z: z * turn };
            expect([name, turn, corks[0], y, reach(STREET, there, other)]) //
              .toEqual([name, turn, corks[0], y, true]);
          }
        }
      }
    }
  });

  it("relie les toits par des passerelles", () => {
    // (les escaliers du haut bouchés d'un côté, on arrive par le toit voisin)
    const hall = corked([
      [-5.2, V + 1.2, -12.7],
      [-21.3, V + 1.2, -16.2],
      [-8.4, R, 0],
    ]);
    expect(reach(STREET, { x: -14, y: R, z: -11 }, hall)).toBe(true);
    // (et par-dessus l'avenue, quand tout le côté nord l'est)
    const north = corked([
      ...([
        [-5.2, V + 1.2, -12.7],
        [-21.3, V + 1.2, -16.2],
        [0.2, V + 1.2, -12.7],
        [12.8, V + 1.2, -16.2],
      ] as const),
    ]);
    expect(reach(STREET, { x: -14, y: R, z: -11 }, north)).toBe(true);
  });

  it("n'envoie jamais un bot hors du quartier", () => {
    nav.eachCell((cell) => {
      expect(Math.abs(nav.x(cell))).toBeLessThan(28);
      expect(Math.abs(nav.z(cell))).toBeLessThan(22);
      expect(nav.height(cell)).toBeLessThan(R + 0.7);
    });
  });

  it("adosse ses distributeurs et son kiosque à un mur, face dégagée", () => {
    const wall = (x: number, y: number, z: number) =>
      KARAOKE.blocks.some(
        ({ look, min, max }) =>
          look === "rock" &&
          [x, y, z].every((v, k) => v > min[k]! && v < max[k]!),
      );
    const stood = THINGS.filter(({ kind }) =>
      ["distributeurs", "kiosque"].includes(kind),
    );
    expect(stood.length).toBeGreaterThan(6);
    for (const { kind, min, max } of stood) {
      const [x, z] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
      // (le modèle tourne le dos au bord de la carte de son côté)
      const back = z > 0 ? max[2] + 0.15 : min[2] - 0.15;
      const front = z > 0 ? min[2] - 1 : max[2] + 1;
      const at = `${kind} en ${x}, ${z}`;
      expect(wall(min[0] + 0.1, 1, back), at).toBe(true);
      expect(wall(max[0] - 0.1, 1, back), at).toBe(true);
      expect(wall(x, 1, front), at).toBe(false);
    }
  });

  it("pose le portique sur ses deux pieds, un à chaque bout", () => {
    const beam = BOARDS.find(({ kind }) => kind === "portique")!;
    const feet = THINGS.filter(({ kind }) => kind === "pilier");
    expect(feet).toHaveLength(2);
    for (const { min, max } of feet) {
      expect(max[1]).toBe(beam.min[1]);
      expect((min[0] + max[0]) / 2).toBeCloseTo(
        (beam.min[0] + beam.max[0]) / 2,
      );
    }
    const ends = feet.map(({ min, max }) => (min[2] + max[2]) / 2);
    expect(Math.min(...ends)).toBeCloseTo(-3.8);
    expect(Math.max(...ends)).toBeCloseTo(3.8);
  });

  it("fait partir les combattants hors de vue les uns des autres", () => {
    const seen = KARAOKE.spawns.flatMap((a, i) =>
      KARAOKE.spawns
        .slice(i + 1)
        .filter((b) => sees(a, b))
        .map((b) => [a.x, a.y, a.z, b.x, b.y, b.z]),
    );
    expect(seen).toEqual([]);
  });

  it("laisse passer un joueur accroupi à travers les cabines, pas debout", () => {
    const world = createWorld(KARAOKE);
    const { body } = world.me;
    for (const crouch of [true, false]) {
      Object.assign(body, { x: 11.4, y: U, z: 11.2, vx: 0, vy: 0, vz: 0 });
      const go = { ...still, crouch, moveY: 1, yaw: 0 };
      for (let t = 0; t < 3; t += DT) {
        stepWorld(world, go, DT, () => undefined);
      }
      expect([crouch, body.z < 7.4]).toEqual([crouch, crouch]);
    }
  });

  it(
    "fait vivre une partie de la rue aux toits",
    () => {
      let kills = 0;
      const time = { street: 0, one: 0, two: 0, roof: 0 };
      for (let seed = 1; seed <= 4; seed++) {
        const world = createWorld(KARAOKE, {
          bots: [
            ...["goro", "nyx", "toner", "kevin", "lenny", "frisson"],
            ...["johnny", "roxy", "katya"],
          ] as never,
          seed,
        });
        world.me.safe = Infinity;
        const far = world.fighters.map(() => 0);
        for (let s = 0; s < 60; s++) {
          const before = world.fighters.map(({ body }) => ({ ...body }));
          for (let i = 0; i < 60; i++) {
            stepWorld(world, still, DT, () => undefined);
          }
          world.fighters.forEach(({ body }, i) => {
            const { x, z } = before[i]!;
            far[i]! += Math.hypot(body.x - x, body.z - z);
            expect(body.y).toBeGreaterThan(-0.7);
            const level =
              body.y > R - 0.5
                ? "roof"
                : body.y > V - 0.5
                  ? "two"
                  : body.y > U - 0.5
                    ? "one"
                    : "street";
            time[level] += i > 0 ? 1 : 0;
          });
        }
        kills += world.fighters.reduce((sum, f) => sum + f.kills, 0);
        expect(Math.min(...far.slice(1))).toBeGreaterThan(15);
      }
      const all = time.street + time.one + time.two + time.roof;
      expect(kills).toBeGreaterThan(14);
      expect(time.street / all).toBeGreaterThan(0.25);
      // (sur seize parties : 6 à 7 % ; quatre suffisent à s'en écarter un peu)
      expect(time.one / all).toBeGreaterThan(0.04);
      expect(time.two / all).toBeGreaterThan(0.03);
      expect(time.roof / all).toBeGreaterThan(0.03);
    },
    LONG,
  );
});
