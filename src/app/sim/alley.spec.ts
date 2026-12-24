import { ALLEY, FLOORS } from "./alley";
import { FIGHT } from "./fighter";
import { Nav } from "./nav";
import { castRay } from "./ray";
import type { Block, Spot } from "./room";
import { PlayerInput, WorldEvent, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
/** Des parties entières : laisser le temps à un ordinateur occupé (ms) */
const LONG = 60_000;
const AXES = [0, 1, 2] as const;
const { road: D, high: U, roof: T } = FLOORS;
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const nav = new Nav(ALLEY.blocks);
type Point = readonly [x: number, y: number, z: number];
type Place = Omit<Spot, "yaw">;
const reach = (a: Place, b: Place, by = nav) => by.path(a, b, []);
const kits = ALLEY.kits ?? [];
const CROSSING: Place = { x: 2, y: D, z: 2.4 };
const sees = (a: Spot, b: Spot) => {
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const far = Math.hypot(dx, dy, dz);
  const ray = {
    ...{ x: a.x, y: a.y + 1.5, z: a.z },
    ...{ dx: dx / far, dy: dy / far, dz: dz / far },
  };
  return !castRay(ray, ALLEY.blocks, [], far);
};

/** Chaque lieu, et le sol où l'on s'y tient */
const PLACES = {
  "le hall de la banque": [-7.5, 0, -10],
  "la salle des coffres": [-10, 0, -16],
  "le service de la banque": [-3, 0, -16.4],
  "la galerie du directeur": [-4, U, -15.4],
  "la cour": [-28, 0, -20.4],
  "le toit de l'épicerie": [-26, U, -8],
  "la réception": [-8, 0, 8],
  "le salon": [-8, 0, 13.8],
  "la cuisine": [-3, 0, 13.6],
  "la chambre 11": [-8, U, 9],
  "la chambre 12": [-3, U, 9],
  "la chambre 13": [-9, U, 16],
  "la chambre 14": [-2, U, 16],
  "le toit de l'hôtel": [-8, T, 11],
  "la blanchisserie": [-26, 0, 7.4],
  "le toit de la blanchisserie": [-28, T, 9],
  "le garage": [15, 0, -13],
  "la fosse": [11.25, -1.5, -13],
  "la mezzanine": [18, U, -16.4],
  "les pompes funèbres": [12, 0, 7.6],
  "la réserve": [21, 0, 8],
  "le bar": [15.4, 0, 14.2],
  "le toit du bar": [13, U, 9],
} as const satisfies Record<string, readonly [number, number, number]>;

describe("Bourbon Alley", () => {
  it("n'a que des blocs pleins, qui ne se traversent pas", () => {
    const cut = (a: Block, b: Block) =>
      AXES.every(
        (k) => a.min[k] < b.max[k] - 1e-6 && b.min[k] < a.max[k] - 1e-6,
      );
    const bad: unknown[] = [];
    ALLEY.blocks.forEach((a, i) => {
      if (AXES.some((k) => a.max[k] <= a.min[k])) {
        bad.push([a.min, a.max]);
      }
      // (des barreaux ou des pieds, eux, ne dessinent rien)
      for (const b of ALLEY.blocks.slice(i + 1)) {
        if (!a.open && !b.open && cut(a, b)) {
          bad.push([a.min, a.max, b.min, b.max]);
        }
      }
    });
    expect(bad).toEqual([]);
  });

  it("pose les départs, les armes et les kits sur un sol où l'on tient", () => {
    for (const { x, y, z } of [...ALLEY.spawns, ...ALLEY.pickups, ...kits]) {
      expect([x, z, nav.heightAt(x, z, y)]).toEqual([
        ...[x, z],
        expect.closeTo(y, 1),
      ]);
    }
  });

  it("relie tous les départs à toutes les armes et tous les kits, et retour", () => {
    // (tout passe par le carrefour : inutile d'essayer chaque paire)
    for (const { x, y, z } of [...ALLEY.spawns, ...ALLEY.pickups, ...kits]) {
      expect([x, z, reach(CROSSING, { x, y, z })]).toEqual([x, z, true]);
      expect([x, z, reach({ x, y, z }, CROSSING)]).toEqual([x, z, true]);
    }
  });

  it("mène partout, et en ramène", () => {
    for (const [name, [x, y, z]] of Object.entries(PLACES)) {
      expect([name, nav.heightAt(x, z, y)]).toEqual([
        name,
        expect.closeTo(y, 1),
      ]);
      expect([name, reach(CROSSING, { x, y, z })]).toEqual([name, true]);
      expect([name, reach({ x, y, z }, CROSSING)]).toEqual([name, true]);
    }
  });

  it("garde un autre chemin quand un passage est bouché", () => {
    /** Des passages bouchés ensemble, et les lieux qui doivent rester ouverts */
    const cases: [corks: Point[], open: (keyof typeof PLACES)[]][] = [
      // Porte ronde, escaliers de la banque, de l'hôtel et du garage, cercueil, toits
      [
        [
          ...([
            [-11.4, 0, -14.2],
            [-13.8, 1.9, -11.4],
            [-12.8, 1.9, 9.5],
            [21.8, 1.9, -12.8],
            [11.25, -0.8, -10],
            [14.4, 0, 10.8],
            [24.8, 1.9, 16],
          ] as const),
        ],
        [
          ...(["la salle des coffres", "la galerie du directeur"] as const),
          ...(["la chambre 13", "la mezzanine", "la fosse"] as const),
          ...(["le bar", "le toit du bar"] as const),
        ],
      ],
      // Le trou des dynamiteurs, la planche, les escaliers de fer, l'autre bout
      [
        [
          ...([
            [-14.8, 0, -18],
            [-17, U, -15.4],
            [-14.8, 1.9, 16.8],
            [23.8, 1.9, -14],
            [11.25, -0.8, -16.6],
            [23.8, 0, 12.6],
            [17.2, 1.9, 19.8],
            [-27.6, 5.7, 16.8],
          ] as const),
        ],
        [
          ...(["la salle des coffres", "la galerie du directeur"] as const),
          ...(["le toit de l'épicerie", "la chambre 13"] as const),
          ...(["la mezzanine", "la fosse", "le bar"] as const),
          ...(["le toit du bar", "le toit de la blanchisserie"] as const),
        ],
      ],
      // La cour, et la dernière volée vers le toit de l'hôtel
      [
        [
          [-24, 1.9, -17.8],
          [-14.8, 5.7, 9],
        ],
        ["le toit de l'épicerie", "le toit de l'hôtel"],
      ],
      // La planche des toits
      [[[-16, T, 12.9]], ["le toit de l'hôtel", "le toit de la blanchisserie"]],
    ];
    for (const [corks, open] of cases) {
      const blocked = corks.map(([x, y, z]): Block => ({
        ...{ look: "crate", min: [x - 0.9, y, z - 0.9] },
        max: [x + 0.9, y + 2.4, z + 0.9],
      }));
      const other = new Nav([...ALLEY.blocks, ...blocked]);
      for (const name of open) {
        const [x, y, z] = PLACES[name];
        const there = reach(CROSSING, { x, y, z }, other);
        expect([corks, name, there]).toEqual([corks, name, true]);
      }
    }
  });

  it("ne se laisse traverser ni par la contrebasse, ni par la batterie, ni par le micro", () => {
    const world = createWorld(ALLEY);
    const { body } = world.me;
    /** Le modèle (x0, z0, x1, z1), et la hauteur du sol à son pied */
    const things = {
      contrebasse: [8.5, 12, 9.06, 12.6, 0.35],
      batterie: [8.64, 13.12, 8.98, 14.68, 0.35],
      micro: [11.19, 13.14, 11.31, 13.26, 0.35],
      "buis de gauche": [8.25, 4.5, 8.65, 4.9, 0],
      "buis de droite": [15.65, 4.5, 16.05, 4.9, 0],
      "croisillons sud du château d'eau": [-5.9, 16.98, -3.5, 17.08, T],
      "croisillons nord du château d'eau": [-5.9, 13.92, -3.5, 14.02, T],
      "lampe du toit du bar": [20.9, 9.25, 21.3, 9.65, U],
      "lampe du toit de la blanchisserie": [-22, 8.85, -21.6, 9.25, T],
      "lampe du toit de l'épicerie": [-22.7, -9.2, -22.4, -8.8, U],
    } as const;
    for (const [name, [x0, z0, x1, z1, y]] of Object.entries(things)) {
      const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
      let tried = 0;
      for (let turn = 0; turn < 8; turn++) {
        const [dx, dz] = [Math.sin, Math.cos].map((f) =>
          f((turn * Math.PI) / 4),
        );
        const out = Math.max(x1 - x0, z1 - z0) / 2 + 0.8;
        const from = { x: cx + dx! * out, z: cz + dz! * out };
        if (!(Math.abs(nav.heightAt(from.x, from.z, y) - y) < 0.1)) {
          continue;
        }
        tried++;
        Object.assign(body, { ...from, y, vx: 0, vy: 0, vz: 0 });
        const input = { ...still, yaw: (turn * Math.PI) / 4, moveY: 1 };
        for (let t = 0; t < 1.5; t += DT) {
          stepWorld(world, input, DT, () => undefined);
          const gap = Math.hypot(
            Math.max(x0 - body.x, 0, body.x - x1),
            Math.max(z0 - body.z, 0, body.z - z1),
          );
          expect([name, turn, gap > 0.25]).toEqual([name, turn, true]);
        }
      }
      expect([name, tried > 0]).toEqual([name, true]);
    }
  });

  it("laisse passer les balles où les instruments sont ajourés", () => {
    const hit = (a: Point, b: Point) => {
      const [dx, dy, dz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const far = Math.hypot(dx, dy, dz);
      const ray = {
        ...{ x: a[0], y: a[1], z: a[2] },
        ...{ dx: dx / far, dy: dy / far, dz: dz / far },
      };
      return castRay(ray, ALLEY.blocks, [], far) !== null;
    };
    // Le micro ; le manche de la contrebasse ; sous un tom ; sous la cymbale ; un buis
    expect(hit([12, 1.5, 13.2], [10.5, 1.5, 13.2])).toBe(false);
    expect(hit([10, 1.8, 12.3], [8.45, 1.8, 12.3])).toBe(false);
    expect(hit([10, 0.7, 13.28], [8.45, 0.7, 13.28])).toBe(false);
    expect(hit([10, 1.3, 14.75], [8.45, 1.3, 14.75])).toBe(false);
    expect(hit([15.85, 1.1, 3], [15.85, 1.1, 4.95])).toBe(false);
    expect(hit([-4.7, T + 1.2, 18], [-4.7, T + 1.2, 16])).toBe(false);
    // La caisse de la contrebasse, la grosse caisse, un tom, le pot du buis
    expect(hit([10, 0.8, 12.3], [8.45, 0.8, 12.3])).toBe(true);
    expect(hit([10, 1.3, 12.3], [8.45, 1.3, 12.3])).toBe(true);
    expect(hit([10, 0.8, 13.9], [8.45, 0.8, 13.9])).toBe(true);
    expect(hit([10, 1.1, 13.28], [8.45, 1.1, 13.28])).toBe(true);
    expect(hit([15.85, 0.3, 3], [15.85, 0.3, 4.95])).toBe(true);
  });

  it("ne pose rien devant une vitre, et garde la vue libre des deux côtés", () => {
    const panes = ALLEY.panes ?? [];
    for (const { x, y, z, along, wide, high } of panes) {
      const [u, deep] = along === "x" ? [x, z] : [z, x];
      const [side, across] =
        along === "x" ? ([0, 2] as const) : ([2, 0] as const);
      // (l'appui dépasse de 12 cm de chaque côté, et de 11 cm dessous)
      const blocking = ALLEY.blocks.filter(
        ({ look, min, max }) =>
          look === "crate" &&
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

  it("montre la vraie pièce par les fenêtres voisines d'une vraie vitre", () => {
    // La réception, la blanchisserie et le garage : on voit et on tire à travers
    const through = [
      [
        [-12.3, 1.7, 4],
        [-12.3, 1.7, 6.6],
      ],
      [
        [-17, 1.7, 10.9],
        [-20, 1.7, 10.9],
      ],
      [
        [7, 1.8, -10.1],
        [9.8, 1.8, -10.1],
      ],
    ] as const;
    for (const [a, b] of through) {
      const [dx, dy, dz] = AXES.map((k) => b[k] - a[k]) as [
        ...[number, number, number],
      ];
      const far = Math.hypot(dx, dy, dz);
      const ray = {
        ...{ x: a[0], y: a[1], z: a[2] },
        ...{ dx: dx / far, dy: dy / far, dz: dz / far },
      };
      expect([a, castRay(ray, ALLEY.blocks, [], far)]).toEqual([a, null]);
    }
  });

  it("n'envoie jamais un bot dehors ni sur les toits fermés", () => {
    nav.eachCell((cell) => {
      expect(Math.abs(nav.x(cell))).toBeLessThan(32);
      expect(Math.abs(nav.z(cell))).toBeLessThan(23);
      expect(nav.height(cell)).toBeLessThan(T + 0.1);
    });
  });

  it("fait partir les combattants hors de vue les uns des autres", () => {
    const seen = ALLEY.spawns.flatMap((a, i) =>
      ALLEY.spawns
        .slice(i + 1)
        .filter((b) => sees(a, b))
        .map((b) => [a.x, a.z, b.x, b.z]),
    );
    expect(seen).toEqual([]);
  });

  it("pose les objets cassables hors des murs", () => {
    for (const { x, y, z, size } of ALLEY.props ?? []) {
      const inside = ALLEY.blocks.filter(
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
      const held = ALLEY.blocks.some(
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

  it(
    "fait vivre une partie de la rue aux toits",
    () => {
      let kills = 0;
      let picks = 0;
      const time = { street: 0, high: 0, roof: 0 };
      const been = { up: new Set<string>(), down: new Set<string>() };
      for (let seed = 1; seed <= 6; seed++) {
        const world = createWorld(ALLEY, {
          bots: [
            ...["cowboy", "rosa", "rascasse", "noel", "alba", "juno"],
            ...["vinnie", "monica", "ophelia"],
          ] as never,
          seed,
        });
        world.me.safe = Infinity;
        const far = world.fighters.map(() => 0);
        const roofed = world.fighters.map(() => false);
        const count = (e: WorldEvent) => (picks += e.type === "pick" ? 1 : 0);
        for (let s = 0; s < 60; s++) {
          const before = world.fighters.map(({ body }) => ({ ...body }));
          for (let i = 0; i < 60; i++) {
            stepWorld(world, still, DT, count);
          }
          world.fighters.forEach(({ body, alive }, i) => {
            const { x, z } = before[i]!;
            far[i]! += Math.hypot(body.x - x, body.z - z);
            expect(body.y).toBeGreaterThan(-1.6);
            const level = body.y > 7 ? "roof" : body.y > 3 ? "high" : "street";
            time[level] += i > 0 ? 1 : 0;
            if (level === "roof") {
              been.up.add(`${seed}-${i}`);
              roofed[i] = true;
            } else if (roofed[i] && alive && level === "street") {
              been.down.add(`${seed}-${i}`);
            }
          });
        }
        kills += world.fighters.reduce((sum, f) => sum + f.kills, 0);
        expect(Math.min(...far.slice(1))).toBeGreaterThan(15);
        expect(world.fighters[1]!.health).toBeLessThanOrEqual(FIGHT.health);
      }
      const all = time.street + time.high + time.roof;
      expect(kills).toBeGreaterThan(20);
      expect(picks).toBeGreaterThan(4);
      expect(time.high / all).toBeGreaterThan(0.08);
      expect(time.roof / all).toBeGreaterThan(0.02);
      expect(time.street / all).toBeGreaterThan(0.4);
      // Ils montent sur les toits hauts, et n'y restent pas
      expect(been.up.size).toBeGreaterThan(3);
      expect(been.down.size).toBeGreaterThan(2);
    },
    LONG,
  );
});
