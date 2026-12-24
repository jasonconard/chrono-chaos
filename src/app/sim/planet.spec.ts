import { FIGHT } from "./fighter";
import { Nav } from "./nav";
import { LEVELS, PLANET } from "./planet";
import { castRay } from "./ray";
import type { Block, Spot } from "./room";
import { PlayerInput, WorldEvent, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
/** Des parties entières : laisser le temps à un ordinateur occupé (ms) */
const LONG = 60_000;
const AXES = [0, 1, 2] as const;
const { ravine: R, mesa: P, roof: B, deck: S, arch: A } = LEVELS;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const nav = new Nav(PLANET.blocks, PLANET.leap);
type Point = readonly [x: number, y: number, z: number];
type Place = Omit<Spot, "yaw">;
const reach = (a: Place, b: Place, by = nav) => by.path(a, b, []);
const kits = PLANET.kits ?? [];
const areas = PLANET.areas ?? [];
/** Sous l'arche, où tout se croise */
const CENTER = areas[0]!;
const sees = (a: Spot, b: Spot) => {
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const far = Math.hypot(dx, dy, dz);
  const ray = {
    ...{ x: a.x, y: a.y + 1.5, z: a.z },
    ...{ dx: dx / far, dy: dy / far, dz: dz / far },
  };
  return !castRay(ray, PLANET.blocks, [], far);
};

/** Chaque lieu, et le sol où l'on s'y tient */
const PLACES = {
  "le désert, à l'ouest": [-16, 0, -1],
  "le désert, à l'est": [16, 0, -1],
  "le ravin, à l'ouest": [-26, R, 17.5],
  "le ravin, au milieu": [0, R, 20],
  "le ravin, à l'est": [24, R, 16.5],
  "le plateau, à l'ouest": [-24, P, -22],
  "le plateau, à l'est": [23, P, -20],
  "le haut de l'arche": [0, A, 3],
  "la soute": [-39.5, 0, 0],
  "le poste de pilotage": [-32, 0, -7],
  "la salle des machines": [-32, 0, 3],
  "le pont du vaisseau": [-32, S, 5],
  "la salle de garde": [32, 0, -5],
  "le dortoir": [39, 0, -7],
  "le sous-sol": [33, R, 3],
  "le toit du bunker": [34, B, -8],
} as const satisfies Record<string, Point>;

describe("la Planète K", () => {
  it("n'a que des blocs pleins, qui ne se traversent pas", () => {
    const cut = (a: Block, b: Block) =>
      AXES.every(
        (k) => a.min[k] < b.max[k] - 1e-6 && b.min[k] < a.max[k] - 1e-6,
      );
    const bad: unknown[] = [];
    PLANET.blocks.forEach((a, i) => {
      if (AXES.some((k) => a.max[k] <= a.min[k])) {
        bad.push([a.min, a.max]);
      }
      for (const b of PLANET.blocks.slice(i + 1)) {
        if (cut(a, b)) {
          bad.push([a.min, a.max, b.min, b.max]);
        }
      }
    });
    expect(bad).toEqual([]);
  });

  const hit = (a: Point, b: Point) => {
    const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const far = Math.hypot(dx, dy, dz);
    const ray = {
      ...{ x: a[0], y: a[1], z: a[2] },
      ...{ dx: dx / far, dy: dy / far, dz: dz / far },
    };
    return castRay(ray, PLANET.blocks, [], far) !== null;
  };

  it("laisse passer les balles entre deux couchettes et deux étagères", () => {
    // Entre les matelas, au-dessus du lit du haut, sous celui du bas
    for (const y of [0.9, 1.6, 0.2]) {
      expect([y, hit([43, y, -7.2], [43, y, -4.4])]).toEqual([y, false]);
    }
    // Au-dessus des boîtes du râtelier, et de celles des deux étagères
    expect(hit([34.5, 1.4, -2], [34.5, 1.4, 2])).toBe(false);
    expect(hit([29, 1.1, -10.2], [33.5, 1.1, -10.2])).toBe(false);
    expect(hit([33, R + 1.1, -0.6], [35.5, R + 1.1, -0.6])).toBe(false);
    // Les matelas et les planches, eux, arrêtent tout
    expect(hit([43, 0.46, -7.2], [43, 0.46, -4.4])).toBe(true);
    expect(hit([43, 1.3, -7.2], [43, 1.3, -4.4])).toBe(true);
    expect(hit([29, 0.75, -10.2], [33.5, 0.75, -10.2])).toBe(true);
  });

  it("rend solides les cairns et les poteaux indicateurs", () => {
    const cairns = PLANET.blocks.filter(
      ({ max, min }) =>
        Math.abs(max[0] - min[0] - 0.5) < 1e-6 && max[1] === 0.9,
    );
    expect(cairns).toHaveLength(14);
    expect(hit([-39.5, 0.5, 20.4], [-37, 0.5, 20.4])).toBe(true);
    // Un poteau arrête une balle, pas le vide entre les deux
    expect(hit([5.91, 1.2, 10.6], [5.91, 1.2, 12.4])).toBe(true);
    expect(hit([5.4, 1.2, 10.6], [5.4, 1.2, 12.4])).toBe(false);
  });

  it("pose les départs, les armes et les kits sur un sol où l'on tient", () => {
    for (const { x, y, z } of [
      ...[...PLANET.spawns, ...PLANET.pickups],
      ...[...kits, ...areas],
    ]) {
      expect([x, z, nav.heightAt(x, z, y)]).toEqual([
        ...[x, z],
        expect.closeTo(y, 1),
      ]);
    }
  });

  it("relie tous les départs à toutes les armes et tous les kits, et retour", () => {
    // (tout passe sous l'arche : inutile d'essayer chaque paire)
    for (const { x, y, z } of [
      ...[...PLANET.spawns, ...PLANET.pickups],
      ...[...kits, ...areas],
    ]) {
      expect([x, z, reach(CENTER, { x, y, z })]).toEqual([x, z, true]);
      expect([x, z, reach({ x, y, z }, CENTER)]).toEqual([x, z, true]);
    }
  });

  it("mène partout, et en ramène", () => {
    for (const [name, [x, y, z]] of Object.entries(PLACES)) {
      expect([name, nav.heightAt(x, z, y)]).toEqual([
        name,
        expect.closeTo(y, 1),
      ]);
      expect([name, reach(CENTER, { x, y, z })]).toEqual([name, true]);
      expect([name, reach({ x, y, z }, CENTER)]).toEqual([name, true]);
    }
  });

  it("garde un autre chemin quand un passage est bouché", () => {
    /** Des passages bouchés ensemble, et les lieux qui doivent rester ouverts */
    const cases: [corks: Point[], open: (keyof typeof PLACES)[]][] = [
      // La brèche du vaisseau, l'entrée du bunker, les rampes du milieu
      [
        [
          ...([
            [-28.2, 0, -4],
            [28.2, 0, -0.8],
            [-10.2, 1.3, -13.2],
            [-0.5, -1.5, 14],
          ] as const),
        ],
        [
          ...([
            "la soute",
            "le poste de pilotage",
            "le pont du vaisseau",
          ] as const),
          ...([
            "la salle de garde",
            "le dortoir",
            "le toit du bunker",
          ] as const),
          ...(["le plateau, à l'est", "le ravin, au milieu"] as const),
        ],
      ],
      // L'échelle de la soute, l'escalier du dortoir, celui du sous-sol
      [
        [
          [-42.6, 1.9, 0],
          [42.6, 1.8, 6],
          [38, -1.5, 0.2],
        ],
        ["le pont du vaisseau", "le toit du bunker", "le sous-sol"],
      ],
    ];
    for (const [corks, open] of cases) {
      const blocked = corks.map(([x, y, z]): Block => ({
        ...{ look: "crate", min: [x - 1.7, y, z - 1.7] },
        max: [x + 1.7, y + 2.4, z + 1.7],
      }));
      const other = new Nav([...PLANET.blocks, ...blocked], PLANET.leap);
      for (const name of open) {
        const [x, y, z] = PLACES[name];
        const there = reach(CENTER, { x, y, z }, other);
        expect([corks, name, there]).toEqual([corks, name, true]);
      }
    }
  });

  it("n'envoie jamais un bot hors du canyon ni sur la falaise", () => {
    nav.eachCell((cell) => {
      expect(Math.abs(nav.x(cell))).toBeLessThan(45);
      expect(Math.abs(nav.z(cell))).toBeLessThan(27.5);
      expect(nav.height(cell)).toBeLessThan(A + 0.1);
    });
  });

  it("fait partir les combattants hors de vue les uns des autres", () => {
    const seen = PLANET.spawns.flatMap((a, i) =>
      PLANET.spawns
        .slice(i + 1)
        .filter((b) => sees(a, b))
        .map((b) => [a.x, a.z, b.x, b.z]),
    );
    expect(seen).toEqual([]);
  });

  it("met autant de départs de chaque côté, et de la place autour des zones", () => {
    expect(PLANET.spawns).toHaveLength(12);
    expect(PLANET.spawns.filter(({ x }) => x < 0)).toHaveLength(6);
    for (const { x, y, z } of areas) {
      let [free, all] = [0, 0];
      for (let i = -3; i <= 3; i += 0.5) {
        for (let j = -3; j <= 3; j += 0.5) {
          if (Math.hypot(i, j) <= 3) {
            all++;
            free += Math.abs(nav.heightAt(x + i, z + j, y) - y) < 0.3 ? 1 : 0;
          }
        }
      }
      expect(free / all).toBeGreaterThan(0.9);
    }
  });

  it(
    "fait vivre une partie du ravin jusqu'à l'arche",
    () => {
      let kills = 0;
      let picks = 0;
      const time = { ravine: 0, ground: 0, high: 0 };
      for (let seed = 1; seed <= 6; seed++) {
        const world = createWorld(PLANET, {
          bots: [
            ...["xzirr", "comete", "rouille", "brutus", "nyx", "juno"],
            ...["kevin", "vinnie", "ada"],
          ] as never,
          seed,
        });
        world.me.safe = Infinity;
        const far = world.fighters.map(() => 0);
        const count = (e: WorldEvent) => (picks += e.type === "pick" ? 1 : 0);
        for (let s = 0; s < 60; s++) {
          const before = world.fighters.map(({ body }) => ({ ...body }));
          for (let i = 0; i < 60; i++) {
            stepWorld(world, still, DT, count);
          }
          world.fighters.forEach(({ body }, i) => {
            const { x, z } = before[i]!;
            far[i]! += Math.hypot(body.x - x, body.z - z);
            expect(body.y).toBeGreaterThan(R - 0.1);
            const level =
              body.y > 2 ? "high" : body.y < -1.5 ? "ravine" : "ground";
            time[level] += i > 0 ? 1 : 0;
          });
        }
        kills += world.fighters.reduce((sum, f) => sum + f.kills, 0);
        expect(Math.min(...far.slice(1))).toBeGreaterThan(15);
        expect(world.fighters[1]!.health).toBeLessThanOrEqual(FIGHT.health);
      }
      const all = time.ravine + time.ground + time.high;
      expect(kills).toBeGreaterThan(20);
      expect(picks).toBeGreaterThan(4);
      expect(time.ravine / all).toBeGreaterThan(0.05);
      expect(time.high / all).toBeGreaterThan(0.15);
      expect(time.ground / all).toBeGreaterThan(0.3);
    },
    LONG,
  );
});
