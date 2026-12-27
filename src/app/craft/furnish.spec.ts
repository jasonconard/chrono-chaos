import { Nav } from "../sim/nav";
import { type Blueprint, type Hall, STOREY, type Thing } from "./blueprint";
import { breaks } from "./breakables";
import { buildRoom, shiftOf } from "./build-room";
import { inspect } from "./check";
import { homeOf } from "./contents";
import { DRESSES } from "./dresses";
import { furnish } from "./furnish";
import { LAMPS } from "./lamps";
import { Lattice } from "./lattice";
import { hangs } from "./lots";
import { MODULES, passagesOf } from "./modules";
import { objectOf } from "./objects";
import { blockedBy, inWall } from "./obstacles";
import { CONCESSION } from "./sample-large";
import { RELAIS } from "./sample-medium";
import { GUSTAVE } from "./sample-small";
import { type Box, SHAPES } from "./shapes";
import { overlaps, placed, solidsOf } from "./thing-box";
import { ridersOf } from "./things";

const PLENTY = 200_000;
const bare = (plan: Blueprint): Blueprint => ({
  ...plan,
  ...{ things: [], props: [], signs: [] },
});
const modules = MODULES.filter(({ stamp }) => stamp.halls.length > 0).map(
  ({ id, stamp }): readonly [string, Blueprint] => {
    const { w, d, halls, flights } = stamp;
    const shift = <T extends { x: number; z: number }>(one: T): T => ({
      ...{ ...one, x: one.x + 4, z: one.z + 4 },
    });
    return [
      id,
      {
        ...{ version: 1, name: id, spawns: [], arms: [] },
        ground: { x: 0, z: 0, w: w + 8, d: d + 8 },
        halls: halls.map(shift),
        flights: flights?.map(shift),
      },
    ];
  },
);
const samples = [
  ["petite", bare(GUSTAVE)],
  ["moyenne", bare(RELAIS)],
  ["grande", bare(CONCESSION)],
] as const;
const every = [...modules, ...samples];
const whole = (plan: Blueprint, seed: number, budget = PLENTY): Blueprint =>
  plan.halls.reduce(
    (made, _, at) => furnish(made, at, seed + at, budget),
    plan,
  );
const weigh = ({ things = [] }: Blueprint) =>
  things.reduce((sum, { piece }) => sum + objectOf(piece)!.triangles, 0);

/** Une salle nue, une porte au milieu de deux côtés */
const room = (more: Partial<Hall> = {}, plan: Partial<Blueprint> = {}) =>
  ({
    ...{ version: 1, name: "essai", spawns: [], arms: [] },
    ground: { x: 0, z: 0, w: 20, d: 20 },
    halls: [
      {
        ...{ x: 4, z: 4, w: 10, d: 8, dress: "saloon" },
        walls: { s: "door", n: "wall", e: "door", w: "wall" },
        ...more,
      },
    ],
    ...plan,
  }) as Blueprint;

/** Les passages de la carte, un point de chaque côté, dans le monde */
function doors(plan: Blueprint) {
  const lattice = new Lattice(plan);
  const [dx, dz] = shiftOf(lattice);
  return plan.halls.flatMap((_, at) =>
    passagesOf(plan, at, lattice).flatMap(({ level, axis, i, j }) =>
      [-0.8, 0.8].flatMap((off) => {
        const [x, z] = axis === "x" ? [i + 1, j + off] : [i + off, j + 1];
        const floor = lattice.cell(level, Math.floor(x), Math.floor(z))?.floor;
        return floor ? [{ x: x + dx, y: level * STOREY, z: z + dz }] : [];
      }),
    ),
  );
}
/** Ceux qu'on ne peut pas rejoindre depuis le premier */
function cut(plan: Blueprint): number[] {
  const { blocks, leap, home } = buildRoom(plan);
  const nav = new Nav(blocks, leap, home);
  const [first, ...others] = doors(plan);
  return others.flatMap((one, k) =>
    nav.path(first!, one, []) && nav.path(one, first!, []) ? [] : [k],
  );
}

/** Un rond de 1,5 m va-t-il d'un point à l'autre, sans toucher ni mur ni meuble ? */
function rolls(plan: Blueprint, [from, to]: readonly (readonly number[])[]) {
  const { x, z, w, d } = plan.halls[0]!;
  const solids = (plan.things ?? []).flatMap(solidsOf);
  const [step, wide] = [0.125, 0.75];
  const free = ([i, j]: readonly number[]) =>
    [i! - x, x + w - i!, j! - z, z + d - j!].every((v) => v >= wide + 0.175) &&
    solids.every(
      ([x0, , z0, x1, , z1]) =>
        Math.hypot(
          Math.max(x0 - i!, 0, i! - x1),
          Math.max(z0 - j!, 0, j! - z1),
        ) >
        wide - 0.1,
    );
  const seen = new Set<string>();
  const open = [from!];
  for (let at = open.pop(); at; at = open.pop()) {
    if (Math.hypot(at[0]! - to![0]!, at[1]! - to![1]!) < 0.3) {
      return true;
    }
    for (const [a, b] of [
      ...([[step, 0] as const, [-step, 0] as const] as const),
      ...([[0, step] as const, [0, -step] as const] as const),
    ]) {
      const next = [at[0]! + a, at[1]! + b];
      if (!seen.has(next.join()) && free(next)) {
        seen.add(next.join());
        open.push(next);
      }
    }
  }
  return false;
}

describe("meubler", () => {
  it.each(every)(
    "%s : rien ne se chevauche, et l'on passe partout",
    (_, plan) => {
      const full = whole(plan, 7);
      const lattice = new Lattice(full);
      const things = full.things ?? [];
      expect(things.length).toBeGreaterThanOrEqual(plan.halls.length);
      things.forEach((thing, at) => {
        if (SHAPES[thing.piece]) {
          const below = things.findIndex((_, k) =>
            ridersOf(full, k).includes(at),
          );
          const own = new Set([at, below, ...ridersOf(full, at)]);
          expect(blockedBy(lattice, thing, own), thing.piece).toBeNull();
        }
      });
      expect(cut(full)).toEqual(cut(plan));

      // De la lumière dans chaque salle couverte, et rien d'inconnu dehors
      plan.halls.forEach((hall, at) => {
        const { x, z, w, d, level = 0 } = hall;
        const mine = things.filter(
          (one) => homeOf(lattice, { ...one, level: one.level ?? 0 }) === at,
        );
        const roofed = lattice.roofed(level, x + (w >> 1), z + (d >> 1));
        if (roofed || (hall.tall ?? 1) > 1) {
          const lamps = mine.filter(({ piece }) => LAMPS[piece]);
          expect(lamps.length, `${hall.dress} ${at}`).toBeGreaterThan(0);
        }
        expect(mine.length, `${hall.dress} ${at}`).toBeGreaterThan(0);
      });
    },
    30_000,
  );

  it("ne laisse qu'une lampe entre les serveurs : les allées sont sombres", () => {
    for (const seed of [1, 2, 3]) {
      const big = room({ w: 12, d: 10, dress: "tower/servers" });
      const { things = [] } = furnish(big, 0, seed, PLENTY);
      const lamps = things.filter(({ piece }) => LAMPS[piece]);
      expect(lamps).toHaveLength(1);
    }
  });

  it("un bureau posé seul a son ordinateur, derrière le clavier", () => {
    let desks = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const big = room({ w: 12, d: 10, dress: "tower/office" });
      const { things = [] } = furnish(big, 0, seed, PLENTY);
      const every = things.filter(
        ({ piece }) => piece === "tower/bureau-poste",
      );
      desks += every.length;
      for (const desk of every) {
        const screens = things.filter(
          ({ piece, x, z, turn = 0 }) =>
            piece.startsWith("tower/ordinateur") &&
            turn === (desk.turn ?? 0) &&
            Math.hypot(x - desk.x, z - desk.z) < 0.3,
        );
        expect(screens, JSON.stringify(desk)).toHaveLength(1);
      }
    }
    expect(desks).toBeGreaterThan(6);
  });

  it("au château, des torches au mur dans une petite salle, face à face et à pas égaux", () => {
    // (rien que des murs au nord et au sud)
    const long = room({
      ...{ w: 15, d: 4, dress: "castle/kitchen" },
      walls: { n: "wall", s: "wall", e: "door", w: "door" },
    });
    for (const seed of [1, 2, 3]) {
      const { things = [] } = furnish(long, 0, seed, PLENTY);
      const torches = things.filter(({ piece }) => piece === "castle/torche");
      const [north, south] = [0, 180].map((side) =>
        torches
          .filter(({ turn = 0 }) => turn === side)
          .map(({ x }) => x)
          .sort((a, b) => a - b),
      );
      expect(north).toHaveLength(3);
      expect(south).toEqual(north);
      expect(north![1]! - north![0]!).toBeCloseTo(north![2]! - north![1]!, 1);
      expect(things.some(({ piece }) => piece === "castle/lustre")).toBe(false);
    }
  });

  it("au château, des lustres de fer dans une grande salle", () => {
    const { things = [] } = furnish(
      ...([room({ w: 14, d: 8, dress: "castle/hall" }), 0, 1, PLENTY] as const),
    );
    const count = (piece: string) =>
      things.filter((one) => one.piece === piece).length;
    expect(count("castle/lustre")).toBe(2);
    expect(count("castle/torche")).toBe(0);
  });

  it("les cachots et le cellier restent sombres : une torche tous les six mètres", () => {
    for (const dress of ["castle/jail", "castle/cellar"]) {
      const dark = room({ w: 12, d: 8, dress });
      const { things = [] } = furnish(dark, 0, 2, PLENTY);
      const lamps = things.filter(({ piece }) => piece === "castle/torche");
      expect(lamps).toHaveLength(2);
      // (d'un mur à l'autre)
      expect(new Set(lamps.map(({ turn = 0 }) => turn))).toEqual(
        new Set([0, 180]),
      );
    }
  });

  it("une torche évite les portes et les fenêtres ; sans un seul mur, un lustre", () => {
    const pierced = room({
      ...{ w: 4, d: 4, dress: "castle/keep" },
      walls: { n: "window", s: "door", e: "door", w: "window" },
    });
    const torch = furnish(pierced, 0, 1, PLENTY).things!.find(
      ({ piece }) => piece === "castle/torche",
    )!;
    expect(hangs(new Lattice(pierced), torch)).toBe(true);
    const open = room({
      ...{ w: 6, d: 4, dress: "castle/keep" },
      walls: { n: "none", s: "none", e: "none", w: "none" },
    });
    const { things = [] } = furnish(open, 0, 1, PLENTY);
    expect(things.some(({ piece }) => piece === "castle/lustre")).toBe(true);
  });

  it("mêmes entrées, même résultat ; une autre graine, un autre", () => {
    const plan = room();
    expect(furnish(plan, 0, 3, PLENTY)).toEqual(furnish(plan, 0, 3, PLENTY));
    const made = [1, 2, 3, 4].map((seed) =>
      JSON.stringify(furnish(plan, 0, seed, PLENTY).things),
    );
    expect(new Set(made).size).toBe(4);
  });

  it("sans budget, la carte ne change pas ; avec peu, il s'y tient", () => {
    const plan = room();
    expect(furnish(plan, 0, 1, 0)).toBe(plan);
    for (const budget of [150, 700, 1500, 3000]) {
      for (const seed of [1, 2, 3]) {
        const made = furnish(plan, 0, seed, budget);
        expect(weigh(made)).toBeLessThanOrEqual(budget);
        expect(weigh(made)).toBeGreaterThan(0);
      }
    }
  });

  it.each(Object.keys(DRESSES))("%s : ses meubles, dans ses murs", (dress) => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const outdoors = !!DRESSES[dress]!.outside;
      const plan = room({ dress, ...(dress === "yard" && { top: "open" }) });
      const { things = [] } = furnish(plan, 0, seed, PLENTY);
      expect(things.length).toBeGreaterThan(4);
      const families = things.map(({ piece }) => objectOf(piece)!.family);
      expect(families.includes("outside") || !outdoors).toBe(true);
      expect(
        things.filter(({ x, z }) => x < 4 || x > 14 || z < 4 || z > 12),
      ).toEqual([]);
    }
  });

  it("un tapis ne passe jamais sous un mur, dans aucun univers", () => {
    const through: string[] = [];
    for (const dress of Object.keys(DRESSES)) {
      for (let seed = 1; seed <= 12; seed++) {
        const plan = furnish(room({ dress }), 0, seed, PLENTY);
        const lattice = new Lattice(plan);
        for (const thing of plan.things!) {
          const { hold, box } = objectOf(thing.piece)!;
          const flat = hold === "floor" && !SHAPES[thing.piece];
          const [x0, y0, z0, x1, y1, z1] = placed(box, thing);
          // (un sac adossé peut toucher le mur)
          const core = [x0 + 0.03, y0, z0 + 0.03, x1 - 0.03, y1, z1 - 0.03];
          if (flat && inWall(lattice, core as unknown as Box, 0)) {
            through.push(`${dress} ${seed} ${thing.piece}`);
          }
        }
      }
    }
    expect(through).toEqual([]);
  });

  it("des bureaux ont de quoi casser, posé sur un meuble ou au mur", () => {
    for (const dress of ["office", "open", "boss", "meeting", "servers"]) {
      const made = Array.from({ length: 12 }, (_, seed) =>
        furnish(room({ dress: `tower/${dress}` }), 0, seed, PLENTY),
      );
      const own = made.flatMap((plan) =>
        (plan.things ?? []).flatMap((thing, k) =>
          breaks(thing) ? [{ plan, thing, k }] : [],
        ),
      );
      expect(own.length, dress).toBeGreaterThan(3);
      const loose = own.filter(
        ({ plan, thing, k }) =>
          objectOf(thing.piece)!.hold === "top" &&
          !plan.things!.some((_, at) => ridersOf(plan, at).includes(k)),
      );
      expect(loose, dress).toEqual([]);
    }
  });

  it("garde ce qui est là, et le chemin d'une porte à l'autre", () => {
    const things: Thing[] = [
      { piece: "piano", x: 5, z: 8 },
      { piece: "lanterne", x: 9, z: 8, y: 2.6, circuit: 1 },
    ];
    const spawns = [
      { x: 8.2, z: 6.3, yaw: 0 },
      { x: 12, z: 5, yaw: 0 },
    ];
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const made = furnish(room({}, { things, spawns }), 0, seed, PLENTY);
      expect(made.things!.slice(0, 2)).toEqual(things);
      expect(made.spawns).toBe(spawns);
      // Elle a déjà sa lampe
      const hung = made.things!.slice(2).filter(({ piece }) => {
        return LAMPS[piece]?.hung !== undefined;
      });
      expect(hung).toEqual([]);
      // Personne n'apparaît dans un meuble
      const body = spawns.map(({ x, z }) => [
        ...([x - 0.45, 0, z - 0.45, x + 0.45, 1.8, z + 0.45] as const),
      ]);
      const solids = made.things!.flatMap(solidsOf);
      expect(
        solids.filter((solid) =>
          body.some((one) => overlaps(one as never, solid)),
        ),
      ).toEqual([]);
    }
  });

  it("laisse 1,5 m libres d'une porte à l'autre", () => {
    // (la porte du sud au milieu, celle de l'est aussi)
    const [south, east] = [
      [9, 11],
      [13, 8],
    ];
    for (const dress of ["saloon", "barn", "cellar", "house"]) {
      for (let seed = 1; seed <= 12; seed++) {
        const made = furnish(room({ dress }), 0, seed, PLENTY);
        expect(rolls(made, [south!, east!]), `${dress} ${seed}`).toBe(true);
      }
    }
  });

  it("ne met pas deux crachoirs dans la même salle", () => {
    for (const dress of ["parlor", "kitchen", "house", "barn"]) {
      for (let seed = 1; seed <= 8; seed++) {
        const { things = [] } = furnish(room({ dress }), 0, seed, PLENTY);
        const many = ["crachoir", "toilette", "balai", "porte-chapeaux"].filter(
          (piece) => things.filter((one) => one.piece === piece).length > 1,
        );
        expect(many, `${dress} ${seed}`).toEqual([]);
      }
    }
  });

  it("un seul comptoir par salle, et pas toujours la même pièce", () => {
    const mains = new Set<string>();
    for (const dress of ["store", "lobby", "house", "adobe"]) {
      for (let seed = 1; seed <= 12; seed++) {
        const { things = [] } = furnish(room({ dress }), 0, seed, PLENTY);
        const count = (piece: string) =>
          things.filter((one) => one.piece === piece).length;
        expect(count("comptoir"), `${dress} ${seed}`).toBeLessThan(2);
        if (dress === "adobe") {
          mains.add(count("autel") > 0 ? "chapelle" : "maison");
        }
      }
    }
    expect(mains.size).toBe(2);
  });

  it("une salle déjà pleine ne reçoit plus rien", () => {
    let plan = room();
    for (let k = 0; k < 6; k++) {
      plan = furnish(plan, 0, k, PLENTY);
    }
    expect(plan.things!.length).toBeLessThan(90);
    const again = furnish(plan, 0, 99, PLENTY);
    expect(again.things!.length - plan.things!.length).toBeLessThan(4);
  });

  // (la plus grande salle de la grande carte)
  it("ne se fait pas attendre", { timeout: 1000 }, () => {
    const plan = bare(CONCESSION);
    const sizes = plan.halls.map(({ w, d }) => w * d);
    const made = furnish(plan, sizes.indexOf(Math.max(...sizes)), 1, PLENTY);
    expect(made.things!.length).toBeGreaterThan(5);
  });

  it("ne se met ni devant un bouton, ni sur une dalle ou une plateforme", () => {
    const plan = room(
      { dress: "castle/armory" },
      {
        gadgets: [
          { id: 1, kind: "door", x: 9, z: 12, to: "s" },
          { id: 2, kind: "button", x: 7.5, z: 11.825, to: "n" },
          { id: 3, kind: "button", x: 4.175, z: 8, to: "e" },
          { id: 4, kind: "plate", x: 6.5, z: 6.5 },
          { id: 5, kind: "target", x: 9, z: 4.175, to: "s" },
          {
            ...{ id: 6, kind: "platform", x: 12, z: 6 },
            end: { x: 12, z: 6, level: 1 },
          },
        ],
        wires: [2, 3, 4, 5].map((from) => ({ from, to: 1 })),
      },
    );
    const kinds = (one: Blueprint) => inspect(one).faults.map((f) => f.kind);
    const before = kinds(plan).filter((one) => one === "blocked").length;
    for (let seed = 1; seed <= 25; seed++) {
      const after = kinds(furnish(plan, 0, seed, PLENTY));
      expect(after, `graine ${seed}`).not.toContain("broken");
      expect(after.filter((one) => one === "blocked").length).toBe(before);
    }
  });
});
