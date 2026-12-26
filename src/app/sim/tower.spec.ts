import { BODY, cramped } from "./collide";
import { findCover } from "./cover";
import { findHideouts } from "./hideouts";
import { Nav } from "./nav";
import { castRay } from "./ray";
import { Block, Spot } from "./room";
import { TOWER } from "./tower";
import { FITTED, FITTINGS } from "./tower-fittings";
import { FLOORS, HOLES, OPENINGS, SHELL } from "./tower-shell";
import { PlayerInput, WorldEvent, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
/** Des parties entières : laisser le temps à un ordinateur occupé (ms) */
const LONG = 60_000;
const AXES = [0, 1, 2] as const;
const [LOW, MID, TOP] = FLOORS;
const kits = TOWER.kits ?? [];
const panes = TOWER.panes ?? [];
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const nav = new Nav(TOWER.blocks, TOWER.leap);
type Place = Omit<Spot, "yaw">;
const at = (x: number, y: number, z: number): Place => ({ x, y, z });
const reach = (a: Place, b: Place, by = nav) => by.path(a, b, []);
const sees = (a: Spot, b: Spot) => {
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const far = Math.hypot(dx, dy, dz);
  const ray = {
    ...{ x: a.x, y: a.y + 1.5, z: a.z },
    ...{ dx: dx / far, dy: dy / far, dz: dz / far },
  };
  return !castRay(ray, TOWER.blocks, [], far);
};

/** Un point de chaque pièce */
const ROOMS = {
  toiletsWest: at(-17, LOW, -8),
  toiletsEast: at(-11.4, LOW, -10),
  meeting: at(2.8, LOW, -8.4),
  caterer: at(10.4, LOW, -12),
  hall: at(0, LOW, 9),
  party: at(13, LOW, 13),
  atrium: at(0, LOW, 0.4),
  kitchen: at(-13.6, MID, -7.8),
  servers: at(-4, MID, -10.9),
  copier: at(7, MID, -8.4),
  corner: at(17, MID, -9),
  glassWest: at(-16.4, MID, 13),
  glassEast: at(-12, MID, 12),
  openSpace: at(-1.4, MID, 7.6),
  secretary: at(-14, TOP, -8),
  lounge: at(-7, TOP, -8.4),
  boss: at(-12, TOP, 10.4),
  worksNorth: at(8, TOP, -11.4),
  worksSouth: at(7.4, TOP, 10.4),
} as const;

/** Ce qui arrête une balle entre deux points ; null si elle passe */
const shot = (a: Place, b: Place) => {
  const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const far = Math.hypot(dx, dy, dz);
  const ray = { ...a, dx: dx / far, dy: dy / far, dz: dz / far };
  return castRay(ray, TOWER.blocks, [], far);
};
/** Un point d'un meuble, vu de son centre : `side` à sa droite, `front` devant lui */
const beside = (
  { min, max, face }: (typeof FITTINGS)[number],
  side: number,
  up: number,
  front: number,
): Place => {
  const [x, z] = {
    ...{ S: [side, front], N: [-side, -front] },
    ...{ E: [front, -side], W: [-front, side] },
  }[face] as [number, number];
  return at((min[0] + max[0]) / 2 + x, min[1] + up, (min[2] + max[2]) / 2 + z);
};
/** Les meubles ouverts dessous : ce qu'une balle y traverse, et ce qui l'arrête */
type Line = readonly [side: number, up: number, front: number];
const HOLLOW: Record<
  string,
  { free: readonly [Line, Line][]; full: readonly [Line, Line][] }
> = {
  desk: {
    // Entre les pieds, sous le voile ; et depuis la chaise jusqu'au voile
    free: [
      [
        [0.2, 0.2, 0.45],
        [0.2, 0.2, -0.39],
      ],
      [
        [0.2, 0.6, 0.45],
        [0.2, 0.6, -0.3],
      ],
      [
        [0.2, 0.66, 0.45],
        [0.2, 0.66, -0.3],
      ],
    ],
    // Le caisson à tiroirs, le voile, le plateau
    full: [
      [
        [-0.6, 0.3, 0.45],
        [-0.6, 0.3, -0.45],
      ],
      [
        [0.2, 0.5, 0.45],
        [0.2, 0.5, -0.45],
      ],
      [
        [0.2, 0.9, 0.1],
        [0.2, 0.3, 0.1],
      ],
    ],
  },
  table: {
    free: [
      [
        [0.3, 0.3, 0.55],
        [0.3, 0.3, -0.55],
      ],
      [
        [0.55, 0.62, -0.2],
        [-0.55, 0.62, -0.2],
      ],
    ],
    full: [
      [
        [0.2, 0.9, 0.2],
        [0.2, 0.3, 0.2],
      ],
    ],
  },
  bigdesk: {
    // Depuis le fauteuil, on tire sous le plateau, jusqu'au panneau de devant
    free: [
      [
        [0.3, 0.5, -0.6],
        [0.3, 0.5, 0.35],
      ],
    ],
    full: [
      [
        [0.3, 0.5, -0.6],
        [0.3, 0.5, 0.6],
      ],
      [
        [1.2, 0.5, -0.6],
        [1.2, 0.5, 0.6],
      ],
    ],
  },
  meeting: {
    free: [
      [
        [0, 0.3, 0.85],
        [0, 0.3, -0.85],
      ],
      [
        [0, 0.7, 0.85],
        [0, 0.7, -0.85],
      ],
    ],
    // Ses deux gros pieds
    full: [
      [
        [1.56, 0.3, 0.85],
        [1.56, 0.3, -0.85],
      ],
      [
        [-1.56, 0.3, 0.85],
        [-1.56, 0.3, -0.85],
      ],
    ],
  },
  workbench: {
    free: [
      [
        [0.8, 0.5, 0.55],
        [0.8, 0.5, -0.55],
      ],
      [
        [0.8, 0.72, 0.55],
        [0.8, 0.72, -0.55],
      ],
    ],
    full: [
      [
        [-0.05, 0.35, 0.55],
        [-0.05, 0.35, -0.55],
      ],
    ],
  },
  cart: {
    free: [
      [
        [0, 0.1, 0.75],
        [0, 0.1, -0.75],
      ],
      [
        [0, 0.52, 0.75],
        [0, 0.52, -0.75],
      ],
    ],
    full: [
      [
        [0, 0.35, 0.75],
        [0, 0.35, -0.75],
      ],
    ],
  },
};
const hollow = FITTINGS.filter(({ kind }) => kind in HOLLOW);

describe("la tour", () => {
  it("n'a que des blocs pleins, qui ne se traversent pas", () => {
    const cut = (a: Block, b: Block) =>
      AXES.every(
        (k) => a.min[k] < b.max[k] - 1e-6 && b.min[k] < a.max[k] - 1e-6,
      );
    const bad: unknown[] = [];
    TOWER.blocks.forEach((a, i) => {
      if (!AXES.every((k) => a.max[k] > a.min[k])) {
        bad.push([a.min, a.max]);
      }
      for (const b of TOWER.blocks.slice(i + 1)) {
        if (!a.open && !b.open && cut(a, b)) {
          bad.push([a.min, a.max, b.min, b.max]);
        }
      }
    });
    expect(bad).toEqual([]);
  });

  it("pose douze départs, neuf armes et neuf kits sur un sol où l'on tient", () => {
    expect(TOWER.spawns.length).toBe(12);
    expect(TOWER.pickups.length).toBe(9);
    expect(kits.length).toBe(9);
    for (const { x, y, z } of [...TOWER.spawns, ...TOWER.pickups, ...kits]) {
      const height = nav.heightAt(x, z, y);
      expect([x, z, height]).toEqual([x, z, expect.closeTo(y, 1)]);
    }
  });

  it("relie tous les départs à toutes les armes et tous les kits, et retour", () => {
    for (const spawn of TOWER.spawns) {
      for (const goal of [...TOWER.pickups, ...kits]) {
        expect([spawn, goal, reach(spawn, goal)]).toEqual([spawn, goal, true]);
        expect([goal, spawn, reach(goal, spawn)]).toEqual([goal, spawn, true]);
      }
    }
  });

  it("relie toutes les pièces des trois étages, dans les deux sens", () => {
    for (const [name, room] of Object.entries(ROOMS)) {
      const height = nav.heightAt(room.x, room.z, room.y);
      expect([name, height]).toEqual([name, expect.closeTo(room.y, 1)]);
      expect([name, reach(ROOMS.hall, room)]).toEqual([name, true]);
      expect([name, reach(room, ROOMS.hall)]).toEqual([name, true]);
    }
  });

  it("garde un autre chemin quand un passage est bouché", () => {
    const cork = (x: number, y: number, z: number): Block => ({
      look: "crate",
      min: [x - 0.9, y, z - 0.9],
      max: [x + 0.9, y + 2.4, z + 0.9],
    });
    for (const [x, y, z, goal] of [
      // Les escaliers : l'atrium, puis les deux cages
      [2, LOW + 1, -3, ROOMS.openSpace],
      [-2, MID + 1, 3, ROOMS.boss],
      [-18.8, LOW + 1, 0, ROOMS.kitchen],
      [18.8, LOW + 1, 0, ROOMS.corner],
      [-16.8, MID + 1, 0, ROOMS.secretary],
      [16.8, MID + 1, 0, ROOMS.worksNorth],
      // Une porte de chaque pièce
      [-18.2, LOW, -6.7, ROOMS.toiletsWest],
      [-11.2, LOW, -6.7, ROOMS.toiletsEast],
      [3.2, LOW, -6.7, ROOMS.meeting],
      [7.2, LOW, -6.7, ROOMS.caterer],
      [-18.4, MID, -6.7, ROOMS.kitchen],
      [-0.4, MID, -6.7, ROOMS.servers],
      [-8.7, MID, -6.7, ROOMS.servers],
      [6.8, MID, -6.7, ROOMS.copier],
      [17.2, MID, -6.7, ROOMS.corner],
      [-18.4, MID, 6.7, ROOMS.glassWest],
      [-9.9, MID, 13, ROOMS.glassEast],
      [-11.4, TOP, -6.7, ROOMS.secretary],
      [-7, TOP, -6.7, ROOMS.lounge],
      [-11.1, TOP, 6.7, ROOMS.boss],
      [-5.1, TOP, 13.2, ROOMS.boss],
    ] as const) {
      const other = new Nav([...TOWER.blocks, cork(x, y, z)], TOWER.leap);
      const open = [
        reach(ROOMS.atrium, goal, other),
        reach(goal, ROOMS.atrium, other),
      ];
      expect([x, y, z, ...open]).toEqual([x, y, z, true, true]);
    }
  }, 20_000);

  it("ouvre deux portes de l'atrium à la salle des serveurs, une à chaque bout", () => {
    const plug = (min: Block["min"], max: Block["max"]): Block => ({
      ...{ look: "crate", min, max },
    });
    // (sa baie sur l'atrium, brisée, s'enjambe aussi)
    const bay = plug([-7.65, MID, -7.4], [-3.35, MID + 2.8, -6]);
    /** Ses quatre portes : les deux de l'atrium, la cuisine, les photocopies */
    const doors = {
      west: plug([-9.7, MID, -7.4], [-7.7, MID + 2.4, -5.6]),
      south: plug([-1.4, MID, -7.4], [0.6, MID + 2.4, -5.6]),
      kitchen: plug([-11.6, MID, -13.8], [-9.6, MID + 2.4, -11.8]),
      copies: plug([4, MID, -10.6], [5.8, MID + 2.4, -8.6]),
    };
    for (const only of ["west", "south"] as const) {
      const shut = Object.entries(doors)
        .filter(([name]) => name !== only)
        .map(([, block]) => block);
      const other = new Nav([...TOWER.blocks, bay, ...shut], TOWER.leap);
      expect([
        ...[only, reach(ROOMS.atrium, ROOMS.servers, other)],
        reach(ROOMS.servers, ROOMS.atrium, other),
      ]).toEqual([only, true, true]);
    }
    const sealed = [...TOWER.blocks, bay, ...Object.values(doors)];
    const none = new Nav(sealed, TOWER.leap);
    expect(reach(ROOMS.servers, ROOMS.atrium, none)).toBe(false);
  });

  it("laisse descendre par chaque trou du plancher, d'un étage à la fois", () => {
    for (const [x0, z0, x1, z1, y] of Object.values(HOLES)) {
      const world = createWorld(TOWER);
      const { body } = world.me;
      Object.assign(body, { x: (x0 + x1) / 2, y, z: (z0 + z1) / 2 });
      for (let t = 0; t < 1.5; t += DT) {
        stepWorld(world, still, DT, () => undefined);
      }
      expect(y - body.y).toBeGreaterThan(3);
      expect(y - body.y).toBeLessThan(3.7);
      expect(world.me.alive).toBe(true);
    }
  });

  it("ferme les cabines d'une vraie porte, que les bots savent ouvrir", () => {
    const doors = TOWER.doors ?? [];
    expect(doors).toHaveLength(4);
    for (const { x, y, z, wide } of doors) {
      const inside = at(x, y, z - 0.42);
      expect([x, reach(ROOMS.toiletsEast, inside)]).toEqual([x, true]);
      expect([x, nav.straight(x, y, z + 0.4, x, z - 0.2)]).toEqual([x, true]);
      // (le passage est plein de part et d'autre)
      for (const side of [-1, 1]) {
        const jamb = x + side * (wide / 2 + 0.06);
        const wall = shot(at(jamb, 1, z + 0.5), at(jamb, 1, z - 0.3));
        expect([x, side, wall !== null]).toEqual([x, side, true]);
      }
      // On s'y enferme, sans rester coincé ni pouvoir sortir
      const world = createWorld(TOWER);
      const { body } = world.me;
      Object.assign(body, { ...inside, yaw: Math.PI });
      const go = (input: Partial<PlayerInput>, times: number) => {
        for (let i = 0; i < times; i++) {
          const wish = { ...still, yaw: Math.PI, ...input };
          stepWorld(world, wish, DT, () => undefined);
        }
      };
      go({}, 5);
      go({ use: true }, 1);
      expect(world.doors.filter(({ open }) => !open)).toHaveLength(1);
      go({ moveY: 1 }, 40);
      expect([x, body.z < z - 0.39]).toEqual([x, true]);
      go({ use: true }, 1);
      go({ moveY: 1 }, 40);
      expect([x, body.z > z + 0.5]).toEqual([x, true]);
    }
  });

  it("ouvre les gaines à qui s'accroupit, et à personne d'autre", () => {
    for (const [x, y, z, dir, end] of [
      [-11, LOW, -13.7, 1, -4.6],
      [2.8, MID, -13.9, 1, 10],
      [-2, TOP + 1.4, 7.8, -1, -8.6],
    ] as const) {
      const run = (crouch: boolean) => {
        const world = createWorld(TOWER);
        const { body } = world.me;
        Object.assign(body, { x, y, z });
        const yaw = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
        for (let t = 0; t < 7; t += DT) {
          const input = { ...still, yaw, crouch, moveY: 1 };
          stepWorld(world, input, DT, () => undefined);
        }
        return { x: body.x, stuck: cramped(body, TOWER.blocks) };
      };
      const [low, high] = [run(true), run(false)];
      expect([x, (low.x - end) * dir > 0, low.stuck]).toEqual([x, true, false]);
      expect([x, (high.x - x) * dir < 2.2]).toEqual([x, true]);
    }
  }, 20_000);

  it("ne laisse grimper nulle part où la tête passerait dans le plafond", () => {
    // (debout, on touche le plafond à 1,45 m du sol, et l'on enjambe 40 cm de plus)
    const tops = FITTED.map(({ max }) => {
      const floor = [...FLOORS].reverse().find((y) => max[1] > y) ?? 0;
      return max[1] - floor;
    });
    expect(tops.filter((top) => top > 1.46 && top < 1.86)).toEqual([]);
  });

  it("laisse passer les balles sous un plateau, et les arrête où c'est plein", () => {
    expect(hollow.length).toBeGreaterThan(18);
    const line = (piece: (typeof FITTINGS)[number], [a, b]: [Line, Line]) =>
      shot(beside(piece, ...a), beside(piece, ...b)) !== null;
    for (const piece of hollow) {
      const { kind, min } = piece;
      const { free, full } = HOLLOW[kind]!;
      for (const way of free) {
        expect([kind, min, way, line(piece, way)]).toEqual([
          ...[kind, min, way, false],
        ]);
      }
      for (const way of full) {
        expect([kind, min, way, line(piece, way)]).toEqual([
          ...[kind, min, way, true],
        ]);
      }
    }
  });

  it("ne laisse personne passer sous une table, ni s'y coincer", () => {
    const world = createWorld(TOWER);
    for (const { kind, min, max } of hollow) {
      const [x, z] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
      const under = nav.heightAt(x, z, min[1]);
      expect([kind, min, Math.abs(under - min[1]) < 0.3]).toEqual([
        ...[kind, min, false],
      ]);
      // Poussé contre lui de chaque côté, accroupi, on reste dehors
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const { body } = world.me;
        const from = {
          x: x - dx * ((max[0] - min[0]) / 2 + 0.5),
          z: z - dz * ((max[2] - min[2]) / 2 + 0.5),
        };
        if (!(Math.abs(nav.heightAt(from.x, from.z, min[1]) - min[1]) < 0.1)) {
          continue;
        }
        Object.assign(body, { ...from, y: min[1], vx: 0, vy: 0, vz: 0 });
        const yaw = Math.atan2(-dx, -dz);
        const input = { ...still, yaw, crouch: true, moveY: 1 };
        for (let t = 0; t < 0.6; t += DT) {
          stepWorld(world, input, DT, () => undefined);
        }
        const gap = Math.hypot(
          Math.max(min[0] - body.x, 0, body.x - max[0]),
          Math.max(min[2] - body.z, 0, body.z - max[2]),
        );
        expect([kind, min, dx, dz, gap > BODY.radius - 0.01]).toEqual([
          ...[kind, min, dx, dz, true],
        ]);
      }
    }
  });

  it("n'abrite personne derrière une table ouverte, ni dans un meuble", () => {
    for (const { kind, min, max } of hollow) {
      // (le bureau du patron et le chariot cachent vraiment)
      if (kind === "bigdesk" || kind === "cart") {
        continue;
      }
      const own = TOWER.blocks.filter(
        (b) =>
          b.min.every((v, k) => v >= min[k]! - 0.01) &&
          b.max.every((v, k) => v <= max[k]! + 0.01),
      );
      expect(own.length).toBeGreaterThan(1);
      const [y, z] = [min[1], (min[2] + max[2]) / 2];
      for (let x = min[0]; x <= max[0]; x += 0.2) {
        for (const [side, yaw] of [
          [max[2] + 0.4, 0],
          [min[2] - 0.4, Math.PI],
        ] as const) {
          expect([kind, x, findCover({ x, y, z: side, yaw }, own)]).toEqual([
            ...[kind, x, null],
          ]);
        }
      }
      for (const [x, yaw] of [
        [max[0] + 0.4, Math.PI / 2],
        [min[0] - 0.4, -Math.PI / 2],
      ] as const) {
        expect([kind, x, findCover({ x, y, z, yaw }, own)]).toEqual([
          ...[kind, x, null],
        ]);
      }
    }
    for (const { y, cover } of findHideouts(nav, TOWER.blocks)) {
      const inside = hollow.filter(
        ({ min, max }) =>
          cover.x > min[0] + 0.05 &&
          cover.x < max[0] - 0.05 &&
          cover.z > min[2] + 0.05 &&
          cover.z < max[2] - 0.05 &&
          Math.abs(min[1] - y) < 0.5,
      );
      expect([cover, y, inside]).toEqual([cover, y, []]);
    }
  });

  it("retient derrière une baie intacte, et tue celui qui passe par une baie brisée", () => {
    const walk = (broken: boolean) => {
      const world = createWorld(TOWER);
      const { body } = world.me;
      Object.assign(body, { x: 2, y: LOW, z: 12.6 });
      world.panes.forEach((pane) => (pane.broken = broken));
      let fell = 0;
      const input = { ...still, yaw: Math.PI, moveY: 1 };
      for (let t = 0; t < 2.5; t += DT) {
        stepWorld(world, input, DT, (e) => (fell += +(e.type === "plunge")));
      }
      return { fell, z: body.z };
    };
    expect(walk(false)).toEqual({ fell: 0, z: expect.closeTo(14.5, 0) });
    expect(walk(true).fell).toBe(1);
  });

  it("ne vitre le vide qu'avec des baies solides, et le reste avec du verre fragile", () => {
    for (const { x, z, firm } of panes) {
      const outside = Math.abs(x) > 19.6 || Math.abs(z) > 14.6;
      expect([x, z, firm === true]).toEqual([x, z, outside]);
    }
    expect(panes.filter(({ firm }) => firm).length).toBeGreaterThan(60);
  });

  it("n'accroche aucun cadre devant une porte ou une vitre, ni dans le vide", () => {
    const frames = (TOWER.props ?? []).filter(({ kind }) => kind === "frame");
    expect(frames.length).toBeGreaterThan(8);
    const apart = (a: number, b: number, c: number, d: number) =>
      Math.min(b, d) - Math.max(a, c) < 0.01;
    for (const { x, y, z, size } of frames) {
      const way = size[2] < size[0] ? "x" : "z";
      const [u, deep, wide] = way === "x" ? [x, z, size[0]] : [z, x, size[2]];
      const [a, b] = [u - wide / 2, u + wide / 2];
      const [low, high] = [y - size[1] / 2, y + size[1] / 2];
      // (l'encadrement d'une porte ou d'une vitre déborde de 8 cm)
      const blocked = OPENINGS.filter(
        (o) =>
          o.way === way &&
          deep > o.deep[0] - 0.1 &&
          deep < o.deep[1] + 0.1 &&
          !apart(a, b, o.span[0] - 0.08, o.span[1] + 0.08) &&
          !apart(low, high, o.high[0], o.high[1]),
      );
      // Aux quatre coins, un mur plein juste derrière : devant ou derrière le cadre
      const wall = (side: number) =>
        [a, b].every((v) =>
          [low, high].every((h) => {
            const p = way === "x" ? [v, h, deep + side] : [deep + side, h, v];
            return SHELL.some(
              ({ min, max, open }) =>
                !open && AXES.every((k) => min[k] <= p[k]! && p[k]! <= max[k]),
            );
          }),
        );
      const held = wall(-0.06) || wall(0.06);
      expect({ x, y, z, blocked: blocked.length, held }).toEqual(
        ...[{ x, y, z, blocked: 0, held: true }],
      );
    }
  });

  it("n'envoie jamais un bot dehors ni sur un toit", () => {
    nav.eachCell((cell) => {
      expect(Math.abs(nav.x(cell))).toBeLessThan(20);
      expect(Math.abs(nav.z(cell))).toBeLessThan(15);
      expect(nav.height(cell)).toBeLessThan(TOP + 2.6);
      expect(nav.height(cell)).toBeGreaterThan(-0.1);
    });
  });

  it("fait partir les dix premiers joueurs hors de vue les uns des autres", () => {
    const first = TOWER.spawns.slice(0, 10);
    first.forEach((a, i) =>
      first.slice(i + 1).forEach((b) => {
        expect([i, b, sees(a, b)]).toEqual([i, b, false]);
      }),
    );
  });

  it(
    "fait vivre une partie sur les trois étages, toutes les baies brisées",
    () => {
      let [kills, picks, alone] = [0, 0, 0];
      const time = [0, 0, 0];
      const moves = { stairs: 0, holes: 0 };
      for (let seed = 1; seed <= 4; seed++) {
        const world = createWorld(TOWER, {
          bots: [
            ...(["cowboy", "rosa", "rascasse", "noel", "alba"] as const),
            ...(["juno", "cowboy", "rosa", "alba"] as const),
          ],
          seed,
        });
        world.me.safe = Infinity;
        world.panes.forEach((pane) => (pane.broken = true));
        const far = world.fighters.map(() => 0);
        const count = (e: WorldEvent) => {
          picks += +(e.type === "pick");
          alone += +(e.type === "plunge" && !e.by);
        };
        for (let s = 0; s < 60; s++) {
          const before = world.fighters.map(({ body }) => ({ ...body }));
          for (let i = 0; i < 60; i++) {
            const high = world.fighters.map(({ body }) => body.y);
            stepWorld(world, still, DT, count);
            world.fighters.forEach(({ body }, n) => {
              const passed = (y: number) => high[n]! >= y && body.y < y;
              const [through] = [MID, TOP].filter(
                (y) => passed(y - 1) && body.vy < -4,
              );
              moves.holes += +(through !== undefined);
            });
          }
          world.fighters.forEach(({ body, alive }, i) => {
            const { x, y, z } = before[i]!;
            far[i]! += Math.hypot(body.x - x, body.z - z);
            if (i > 0 && alive) {
              time[Math.max(0, Math.min(2, Math.round(body.y / 3.6)))]!++;
              moves.stairs += +(body.y - y > 1 && body.y - y < 4);
            }
          });
        }
        kills += world.fighters.reduce((sum, f) => sum + f.kills, 0);
        expect(Math.min(...far.slice(1))).toBeGreaterThan(15);
      }
      const all = time.reduce((a, b) => a + b);
      expect(kills).toBeGreaterThan(15);
      expect(picks).toBeGreaterThan(4);
      expect(Math.min(...time) / all).toBeGreaterThan(0.07);
      expect(moves.stairs).toBeGreaterThan(20);
      expect(moves.holes).toBeGreaterThan(3);
      // (seul un coup ou un souffle fait tomber un bot)
      expect(alone).toBeLessThan(3);
    },
    LONG,
  );

  it(
    "fait autant vivre le 60e que les autres étages, sans personne de coincé",
    () => {
      const time = [0, 0, 0];
      const stuck: unknown[] = [];
      for (let seed = 1; seed <= 8; seed++) {
        const world = createWorld(TOWER, {
          bots: [
            ...(["cowboy", "rosa", "rascasse", "noel", "alba"] as const),
            ...(["juno", "cowboy", "rosa", "alba"] as const),
          ],
          seed,
        });
        world.me.safe = Infinity;
        const idle = world.fighters.map(() => 0);
        for (let s = 0; s < 90; s++) {
          const before = world.fighters.map(({ body }) => ({ ...body }));
          for (let i = 0; i < 60; i++) {
            stepWorld(world, still, DT, () => undefined);
          }
          world.fighters.forEach(({ body, alive, brain }, i) => {
            if (!alive || !brain) {
              return;
            }
            time[Math.max(0, Math.min(2, Math.round(body.y / 3.6)))]!++;
            const { x, z } = before[i]!;
            const rooted = Math.hypot(body.x - x, body.z - z) < 0.05;
            const calm = !brain.hideout && !brain.visible;
            idle[i] = rooted && calm ? idle[i]! + 1 : 0;
            if (idle[i] === 6) {
              stuck.push([seed, body.x, body.y, body.z]);
            }
          });
        }
      }
      const all = time.reduce((a, b) => a + b);
      expect(stuck).toEqual([]);
      // (mesuré sur 64 parties de 2 min : 26, 35 et 39 % ; le 60e n'en avait que 13 %)
      expect(time[0]! / all).toBeGreaterThan(0.23);
      expect(Math.min(...time) / all).toBeGreaterThan(0.2);
    },
    LONG,
  );
});
