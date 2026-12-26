import { FIGHT } from "./fighter";
import { LEVELS, MANOR } from "./manor";
import { Nav } from "./nav";
import { castRay } from "./ray";
import type { Block, Spot } from "./room";
import { PlayerInput, WorldEvent, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
/** Des parties entières : laisser le temps à un ordinateur occupé (ms) */
const LONG = 60_000;
const AXES = [0, 1, 2] as const;
const { lab: L, high: U } = LEVELS;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const nav = new Nav(MANOR.blocks, MANOR.leap);
type Point = readonly [x: number, y: number, z: number];
type Place = Omit<Spot, "yaw">;
const reach = (a: Place, b: Place, by = nav) => by.path(a, b, []);
const kits = MANOR.kits ?? [];
const areas = MANOR.areas ?? [];
/** Le grand hall, où tout se croise */
const CENTER = areas[0]!;
const sees = (a: Spot, b: Spot) => {
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const far = Math.hypot(dx, dy, dz);
  const ray = {
    ...{ x: a.x, y: a.y + 1.5, z: a.z },
    ...{ dx: dx / far, dy: dy / far, dz: dz / far },
  };
  return !castRay(ray, MANOR.blocks, [], far);
};

const hit = (a: Point, b: Point) => {
  const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const far = Math.hypot(dx, dy, dz);
  const ray = {
    ...{ x: a[0], y: a[1], z: a[2] },
    ...{ dx: dx / far, dy: dy / far, dz: dz / far },
  };
  return castRay(ray, MANOR.blocks, [], far) !== null;
};

/** Chaque lieu, et le sol où l'on s'y tient */
const PLACES = {
  "le grand hall": [0, 0, 2],
  "la galerie du hall": [0, U, -9],
  "la salle du fusil": [-3, 0, -15],
  "le couloir du nord": [0, 0, -20.2],
  "la salle à manger": [-23, 0, 1],
  "la cuisine": [-23, 0, -12.4],
  "le salon de musique": [-9, 0, -17],
  "la bibliothèque": [12, 0, -2],
  "le bureau": [24, 0, -20],
  "la salle aux horloges": [0, U, -17],
  "la chambre du sud-ouest": [-20, U, 0],
  "la chambre du sud-est": [20, U, 0],
  "le balcon de l'ouest": [-12, U, 5],
  "le balcon de l'est": [12, U, 5],
  "la cave": [-20, L, -9],
  "la niche du nord, dans le tunnel": [-9.4, L, -12.5],
  "la niche du sud, dans le tunnel": [1, L, -8.2],
  "le labo": [22, L, -8],
  "la salle des cuves": [7, L, -15],
  "la galerie de la crypte": [20.5, L, 5],
  "la crypte": [24, 0, 21.5],
  "la serre": [-22, 0, 15],
  "le cimetière": [15, 0, 16.6],
  "le jardin du nord": [0, 0, -24.6],
} as const satisfies Record<string, Point>;

describe("la Villa Sépulcre", () => {
  it("n'a que des blocs pleins, qui ne se traversent pas", () => {
    const cut = (a: Block, b: Block) =>
      AXES.every(
        (k) => a.min[k] < b.max[k] - 1e-6 && b.min[k] < a.max[k] - 1e-6,
      );
    const bad: unknown[] = [];
    MANOR.blocks.forEach((a, i) => {
      if (AXES.some((k) => a.max[k] <= a.min[k])) {
        bad.push([a.min, a.max]);
      }
      // (des barreaux ou des pieds, eux, ne dessinent rien)
      for (const b of MANOR.blocks.slice(i + 1)) {
        if (!a.open && !b.open && cut(a, b)) {
          bad.push([a.min, a.max, b.min, b.max]);
        }
      }
    });
    expect(bad).toEqual([]);
  });

  it("pose les départs, les armes et les kits sur un sol où l'on tient", () => {
    for (const { x, y, z } of [
      ...[...MANOR.spawns, ...MANOR.pickups],
      ...[...kits, ...areas],
    ]) {
      expect([x, z, nav.heightAt(x, z, y)]).toEqual([
        ...[x, z],
        expect.closeTo(y, 1),
      ]);
    }
  });

  it("relie tous les départs à toutes les armes et tous les kits, et retour", () => {
    // (tout passe par le hall : inutile d'essayer chaque paire)
    for (const { x, y, z } of [
      ...[...MANOR.spawns, ...MANOR.pickups],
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
      // La grande porte, puis les deux escaliers du hall
      [[[0, 0, 3.8]], ["la serre", "le cimetière", "le jardin du nord"]],
      [
        [
          [-5.8, 0.5, 0],
          [5.8, 0.5, 0],
        ],
        ["la galerie du hall", "le balcon de l'ouest", "la salle aux horloges"],
      ],
      // Deux des trois descentes au labo, tour à tour
      [
        [
          [-24.5, L, -14],
          [24.5, L, -4],
        ],
        ["le labo", "la cave"],
      ],
      [
        [
          [20.5, L, 12],
          [24.5, L, -4],
        ],
        ["le labo", "la galerie de la crypte"],
      ],
      // Les deux portes de la salle du fusil : il reste la cheminée
      [
        [
          [0, 0, -11.6],
          [0, 0, -20.2],
        ],
        ["la salle du fusil"],
      ],
    ];
    for (const [corks, open] of cases) {
      const blocked = corks.map(([x, y, z]): Block => ({
        ...{ look: "crate", min: [x - 1.7, y, z - 1.7] },
        max: [x + 1.7, y + 2.4, z + 1.7],
      }));
      const other = new Nav([...MANOR.blocks, ...blocked], MANOR.leap);
      for (const name of open) {
        const [x, y, z] = PLACES[name];
        const there = reach(CENTER, { x, y, z }, other);
        expect([corks, name, there]).toEqual([corks, name, true]);
      }
    }
  });

  it("creuse deux niches dans le tunnel : on s'y tient hors de vue des deux bouts", () => {
    // Où l'on se tient, et de quel côté du tunnel
    const niches: [x: number, z: number, side: 1 | -1][] = [
      [-9.4, -12.55, -1],
      [1, -8.05, 1],
    ];
    for (const [x, z, side] of niches) {
      expect([x, nav.heightAt(x, z, L)]).toEqual([x, expect.closeTo(L, 1)]);
      expect([x, reach({ x, y: L, z }, { x, y: L, z: -10.3 })]).toEqual([
        ...[x, true],
      ]);
      // On y entre et on s'y tourne sans se cogner
      expect(hit([x - 0.95, L + 1, z], [x + 0.95, L + 1, z])).toBe(false);
      expect(hit([x, L + 0.1, z], [x, L + 2.4, z])).toBe(false);
      expect(hit([x, L + 1, z], [x, L + 1, -10.3])).toBe(false);
      // Tout le corps est caché de qui tire d'un bout, au ras de l'autre mur
      const across = side > 0 ? -11.3 : -9.3;
      for (const from of [-13.8, 5.4]) {
        for (const [dx, high] of [
          [0, 1.6],
          [-0.35, 1],
          [0.35, 1],
        ] as const) {
          expect([
            ...[x, from, dx],
            hit([from, L + 1.5, across], [x + dx, L + high, z]),
          ]).toEqual([x, from, dx, true]);
        }
      }
    }
    // Un abri à main gauche ou à main droite, tous les cinq mètres au plus
    const covers = [
      -14,
      -9.4,
      ...MANOR.blocks
        .filter(
          ({ look, min, max }) =>
            look === "plank" &&
            min[1] === L &&
            max[1] > L + 0.9 &&
            min[0] > -14 &&
            max[0] < 5.6 &&
            min[2] > -11.7 &&
            max[2] < -8.9,
        )
        .map(({ min, max }) => (min[0] + max[0]) / 2),
      ...[1, 5.6],
    ].sort((a, b) => a - b);
    covers.slice(1).forEach((x, i) => {
      expect(x - covers[i]!).toBeLessThan(5);
    });
  });

  it("donne de quoi descendre au labo : un soin, et l'arme rare du set", () => {
    const world = createWorld(MANOR, {
      set: ["revolver", "pump", "crossbow", "axe", "molotov"],
    });
    const rare = world.pickups.filter(
      ({ gives, loot }) => !loot && gives.id === "molotov",
    );
    // (près des cuves ; l'autre est à la serre)
    expect(rare.map(({ x, y }) => [y, x > 5.6])).toEqual([
      ...[
        [L, true],
        [0, false],
      ],
    ]);
    // Le fusil piégé reste celui du mur
    expect(world.pickups[MANOR.trap!.pickup]).toMatchObject({
      ...{ x: 6.2, z: -16 },
      gives: { id: "pump" },
    });
    // Un soin dans le labo même, en plus de celui de l'entrée des cuves
    const cures = kits.filter(({ y, gives }) => y === L && gives === "health");
    expect(cures.map(({ x }) => x > 15.8).sort()).toEqual([false, true]);
  });

  it("n'envoie jamais un bot hors du domaine ni sur le toit", () => {
    nav.eachCell((cell) => {
      expect(Math.abs(nav.x(cell))).toBeLessThan(30);
      expect(Math.abs(nav.z(cell) + 1)).toBeLessThan(26);
      expect(nav.height(cell)).toBeLessThan(U + 1);
    });
  });

  it("fait partir les combattants hors de vue les uns des autres", () => {
    const seen = MANOR.spawns.flatMap((a, i) =>
      MANOR.spawns
        .slice(i + 1)
        .filter((b) => sees(a, b))
        .map((b) => [a.x, a.z, b.x, b.z]),
    );
    expect(seen).toEqual([]);
  });

  it("met autant de départs de chaque côté, et de la place autour des zones", () => {
    expect(MANOR.spawns).toHaveLength(12);
    expect(MANOR.spawns.filter(({ x }) => x < 0)).toHaveLength(6);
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

  it("ne pose rien devant une vitre, et garde la vue libre des deux côtés", () => {
    const panes = MANOR.panes ?? [];
    for (const { x, y, z, along, wide, high } of panes) {
      const [u, deep] = along === "x" ? [x, z] : [z, x];
      const [side, across] =
        along === "x" ? ([0, 2] as const) : ([2, 0] as const);
      // (l'appui dépasse de 12 cm de chaque côté, et de 11 cm dessous)
      const blocking = MANOR.blocks.filter(
        ({ look, min, max }) =>
          // (le mur qui la porte ne compte pas)
          look !== "stone" &&
          min[across] < deep + 0.6 &&
          max[across] > deep - 0.6 &&
          min[side] < u + wide / 2 + 0.12 &&
          max[side] > u - wide / 2 - 0.12 &&
          max[1] > y - high / 2 - 0.11 &&
          min[1] < y + high / 2,
      );
      expect([x, y, z, blocking.map(({ min }) => min)]).toEqual([x, y, z, []]);
    }
  });
  it("laisse passer les balles autour de ce qui est élancé", () => {
    const free: Record<string, readonly [Point, Point]> = {
      "sous une chaise du public": [
        [-8.7, 0.25, -11],
        [-8.7, 0.25, -13],
      ],
      "entre deux chaises": [
        [-8.34, 0.8, -11],
        [-8.34, 0.8, -13],
      ],
      "à côté du heaume d'une armure": [
        [2.52, 1.8, -12],
        [2.52, 1.8, -12.98],
      ],
      "à côté de la tête d'un buste": [
        [3.45, 1.6, -18.82],
        [3.45, 1.6, -20.5],
      ],
      "au ras de l'arrondi d'une tombe": [
        [13.45, 1.1, 12],
        [13.45, 1.1, 14],
      ],
      "le long du fût d'un réverbère": [
        [4.95, 1.5, 6.5],
        [4.95, 1.5, 8.2],
      ],
      "au ras d'un tronc": [
        [9.74, 1.6, 16],
        [9.74, 1.6, 18.5],
      ],
    };
    for (const [name, [a, b]] of Object.entries(free)) {
      expect([name, hit(a, b)]).toEqual([name, false]);
    }
    const full: Record<string, readonly [Point, Point]> = {
      "le dossier d'une chaise": [
        [-8.7, 0.8, -11],
        [-8.7, 0.8, -13],
      ],
      "le torse d'une armure": [
        [2.25, 1.2, -12],
        [2.25, 1.2, -12.98],
      ],
      "la colonne d'un buste": [
        [3.65, 0.7, -18.82],
        [3.65, 0.7, -20.5],
      ],
      "une tombe": [
        [14, 0.6, 12],
        [14, 0.6, 14],
      ],
      "un réverbère": [
        [5.1, 1.5, 6.5],
        [5.1, 1.5, 8.2],
      ],
      "un tronc": [
        [10, 1.6, 16],
        [10, 1.6, 18.5],
      ],
    };
    for (const [name, [a, b]] of Object.entries(full)) {
      expect([name, hit(a, b)]).toEqual([name, true]);
    }
  });

  it("arrête les corps devant les pots de la serre et les cinq tombes", () => {
    // (plus haut que ce qu'on enjambe)
    const stops = (x: number, z: number) =>
      MANOR.blocks.some(
        ({ min, max }) =>
          x > min[0] &&
          x < max[0] &&
          z > min[2] &&
          z < max[2] &&
          min[1] < 0.4 &&
          max[1] > 1,
      );
    for (const [x, z] of [
      ...([
        [-27.7, 13.6],
        [-27.7, 17.5],
        [-17.7, 12.9],
      ] as const),
      ...([
        [-20.4, 10.1],
        [14, 13],
        [16.4, 15.4],
      ] as const),
      ...([
        [13.6, 18],
        [16.2, 21],
        [28, 10],
      ] as const),
    ]) {
      expect([x, z, stops(x, z)]).toEqual([x, z, true]);
    }
  });

  it("pose les objets cassables hors des murs", () => {
    for (const { x, y, z, size } of MANOR.props ?? []) {
      const inside = MANOR.blocks.filter(
        ({ min, max }) =>
          x > min[0] &&
          x < max[0] &&
          z > min[2] &&
          z < max[2] &&
          y > min[1] &&
          y < max[1],
      );
      expect([x, y, z, inside.length]).toEqual([x, y, z, 0]);
      // (et rien ne flotte : un mur derrière, ou quelque chose dessous)
      const held = MANOR.blocks.some(
        ({ min, max }) =>
          x > min[0] - 0.12 &&
          x < max[0] + 0.12 &&
          z > min[2] - 0.12 &&
          z < max[2] + 0.12 &&
          y - size[1] / 2 < max[1] + 0.06 &&
          y > min[1],
      );
      expect([x, y, z, held]).toEqual([x, y, z, true]);
    }
  });
  it("cache deux passages, que les bots savent emprunter", () => {
    const secrets = (MANOR.doors ?? []).filter(({ secret }) => secret);
    expect(secrets.map(({ secret }) => secret).sort()).toEqual([
      ...["hearth", "shelf"],
    ]);
    for (const { x, z, along } of secrets) {
      expect(along).toBe("z");
      const world = createWorld(MANOR, { bots: ["rosa"], seed: 2 });
      const bot = world.fighters[1]!;
      Object.assign(world.me.body, { x: -29, y: 0, z: 23 });
      world.me.safe = Infinity;
      Object.assign(bot.body, { x: x - 1.6, y: 0, z });
      const brain = bot.brain!;
      nav.path(bot.body, { x: x + 1.4, y: 0, z }, brain.path);
      brain.at = 1;
      for (let i = 0; i < 180 && bot.body.x < x + 0.6; i++) {
        stepWorld(world, still, DT, () => undefined);
      }
      expect([x, bot.body.x > x + 0.5]).toEqual([x, true]);
    }
  });

  it(
    "fait vivre une partie du labo aux chambres",
    () => {
      let kills = 0;
      let picks = 0;
      const time = { lab: 0, ground: 0, high: 0 };
      for (let seed = 1; seed <= 6; seed++) {
        const world = createWorld(MANOR, {
          bots: [
            ...["monica", "anselme", "margot", "ophelia", "gontran", "rosa"],
            ...["lucienne", "marlow", "otto"],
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
            expect(body.y).toBeGreaterThan(L - 0.1);
            const level =
              body.y > 3 ? "high" : body.y < -1.5 ? "lab" : "ground";
            time[level] += i > 0 ? 1 : 0;
          });
        }
        kills += world.fighters.reduce((sum, f) => sum + f.kills, 0);
        expect(Math.min(...far.slice(1))).toBeGreaterThan(15);
        expect(world.fighters[1]!.health).toBeLessThanOrEqual(FIGHT.health);
      }
      const all = time.lab + time.ground + time.high;
      expect(kills).toBeGreaterThan(20);
      expect(picks).toBeGreaterThan(4);
      expect(time.lab / all).toBeGreaterThan(0.05);
      expect(time.high / all).toBeGreaterThan(0.15);
      expect(time.ground / all).toBeGreaterThan(0.3);
    },
    LONG,
  );
});
