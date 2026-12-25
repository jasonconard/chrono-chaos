import { type Body, moveBody } from "../sim/collide";
import { Nav } from "../sim/nav";
import { castRay } from "../sim/ray";
import type { Block, Room } from "../sim/room";
import { createWorld, stepWorld } from "../sim/world";
import {
  type Blueprint,
  RIMS,
  type Rim,
  SIDES,
  STOREY,
  type Side,
} from "./blueprint";
import { buildRoom } from "./build-room";
import { Lattice } from "./lattice";
import { placePieces } from "./place-pieces";
import { ROCKS, rimOf, voidsOf } from "./rims";

type Edges = NonNullable<Blueprint["edges"]>;

/** Un terrain de 20 × 16, avec une petite maison et sa cave */
const plan = (edges?: Edges, more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "Bords" },
  ground: { x: 0, z: 0, w: 20, d: 16 },
  halls: [
    { x: 7, z: 5, w: 6, d: 6, dress: "saloon", walls: { s: "door" } },
    { x: 7, z: 5, w: 6, d: 6, dress: "cellar", level: -1 },
  ],
  spawns: [{ x: 4, z: 8 }],
  arms: [],
  ...(edges ? { edges } : {}),
  ...more,
});
/** Tous les côtés pareils */
const all = (rim: Rim): Edges => ({ n: rim, s: rim, w: rim, e: rim });
/** La demi-taille du terrain, dans le repère du monde */
const [WIDE, DEEP] = [10, 8];
/** Vers le dehors, et la distance du milieu au bord */
const OUT: Readonly<
  Record<Side, readonly [x: number, z: number, far: number]>
> = {
  ...{ n: [0, -1, DEEP], s: [0, 1, DEEP] },
  ...{ w: [-1, 0, WIDE], e: [1, 0, WIDE] },
};

const over = (a: Block, b: Block) =>
  [0, 1, 2].every(
    (k) => a.min[k]! < b.max[k]! - 1e-6 && b.min[k]! < a.max[k]! - 1e-6,
  );

/** Court tout droit depuis ce point, et dit où l'on arrive */
function run(
  { blocks }: Room,
  from: readonly [number, number, number],
  [dx, dz]: readonly [number, number],
  seconds = 3,
  float = false,
): Body {
  const [x, y, z] = from;
  const body: Body = {
    ...{ x, y, z, vx: 0, vy: 0, vz: 0 },
    grounded: false,
  };
  for (let i = 0; i < seconds * 60; i++) {
    Object.assign(body, { vx: dx * 8, vz: dz * 8 });
    body.vy = float || body.grounded ? 0 : body.vy - 20 / 60;
    moveBody(body, blocks, 1 / 60);
  }
  return body;
}

/** Un point au milieu d'un côté, ou près de ses bouts, à deux mètres du bord */
const spots = (side: Side): readonly (readonly [number, number])[] => {
  const [dx, dz, far] = OUT[side];
  const long = dx ? DEEP : WIDE;
  return [-long + 0.6, -long / 2, 0, 1.3, long - 0.6].map((k) => [
    ...([dx * (far - 2) + dz * k, dz * (far - 2) + dx * k] as const),
  ]);
};

describe("ce qui ferme un terrain", () => {
  it("est une clôture, sans réglage", () => {
    expect(SIDES.map((side) => rimOf(plan(), side))).toEqual(
      SIDES.map(() => "fence"),
    );
    expect(rimOf(plan({ e: "rocks" }), "e")).toBe("rocks");
    expect(voidsOf(plan({ e: "void", n: "wall" }))).toEqual(["e"]);
    // (sans terrain, un réglage oublié ne compte pas)
    expect(voidsOf(plan(all("void"), { ground: undefined }))).toEqual([]);
  });

  it("ne change rien à une carte sans réglage", () => {
    const { blocks, abyss } = buildRoom(plan());
    expect(abyss).toBeUndefined();
    const [a, b, c, e] = [-10.5, -8.5, 10.5, 8.5];
    const bottom = -STOREY - 0.6;
    const sand = (
      edge: Block["edge"],
      min: Block["min"],
      max: Block["max"],
    ): Block => ({ look: "sand", hidden: true, min, max, edge });
    const [n, s, w, east] = [-8.175, 8.175, -10.175, 10.175];
    expect(blocks.filter(({ edge }) => edge)).toEqual([
      sand("fence", [a, 0, b], [c, 24, -8]),
      sand("fence", [a, 0, 8], [c, 24, e]),
      sand("fence", [a, 0, -8], [-10, 24, 8]),
      sand("fence", [10, 0, -8], [c, 24, 8]),
      sand("beyond", [a - 60, bottom, b - 60], [c + 60, 0, n]),
      sand("beyond", [a - 60, bottom, s], [c + 60, 0, e + 60]),
      sand("beyond", [a - 60, bottom, n], [w, 0, s]),
      sand("beyond", [east, bottom, n], [c + 60, 0, s]),
    ]);
    // Choisir partout la clôture ne change rien non plus
    const chosen = plan(all("fence"));
    expect(buildRoom(chosen).blocks).toEqual(blocks);
    expect(placePieces(new Lattice(chosen))).toEqual(
      placePieces(new Lattice(plan())),
    );
  });

  it("ne pose jamais deux blocs au même endroit, quels que soient les quatre bords", () => {
    // (une salle dans un coin du terrain, une autre contre le côté d'en face)
    const corner: Partial<Blueprint> = {
      halls: [
        { x: 0, z: 0, w: 5, d: 5, dress: "saloon", walls: { s: "door" } },
        { x: 14, z: 6, w: 6, d: 10, dress: "saloon", walls: { w: "door" } },
      ],
    };
    for (const n of RIMS) {
      for (const s of RIMS) {
        for (const w of RIMS) {
          for (const e of RIMS) {
            const { blocks } = buildRoom(plan({ n, s, w, e }, corner));
            const edge = blocks.filter(
              ({ min, max }) =>
                min[0] < -9.9 || max[0] > 9.9 || min[2] < -7.9 || max[2] > 7.9,
            );
            const clash = edge.flatMap((one, i) =>
              // (une clôture a toujours traversé le mur d'une salle posée au bord)
              edge
                .slice(i + 1)
                .filter(
                  (two) =>
                    over(one, two) &&
                    (one.edge === "fence") === (two.edge === "fence"),
                ),
            );
            expect(clash, [n, s, w, e].join()).toEqual([]);
          }
        }
      }
    }
  });

  it.each(["fence", "wall", "rocks"] as const)(
    "%s : on n'en sort par aucun côté, même de haut",
    (rim) => {
      const room = buildRoom(plan(all(rim)));
      for (const side of SIDES) {
        const [dx, dz] = OUT[side];
        for (const [x, z] of spots(side)) {
          // (au sol, du haut d'un meuble, d'un toit, et en biais dans les coins)
          for (const y of [0, 1.2, 2.6, 3.1, 4.2, 6, 11]) {
            for (const [ax, az] of [
              ...[[dx, dz] as const],
              ...([
                [dx + dz * 0.7, dz + dx * 0.7],
                [dx - dz * 0.7, dz - dx * 0.7],
              ] as const),
            ]) {
              const body = run(room, [x, y, z], [ax, az], 2, y > 0);
              expect(Math.abs(body.x)).toBeLessThan(WIDE);
              expect(Math.abs(body.z)).toBeLessThan(DEEP);
            }
          }
        }
      }
    },
  );

  it("laisse passer les balles par-dessus et entre les barreaux, pas à travers", () => {
    const seen = (rim: Rim, side: Side, y: number, along = 1.3) => {
      const [dx, dz, far] = OUT[side];
      const { blocks } = buildRoom(plan(all(rim)));
      const [x, z] = [dx * (far - 1) + dz * along, dz * (far - 1) + dx * along];
      const hit = castRay({ x, y, z, dx, dy: 0, dz }, blocks, [], 40);
      return hit ? hit.t : null;
    };
    for (const side of SIDES) {
      expect(seen("fence", side, 1.2)).toBeNull();
      expect(seen("void", side, 1.2)).toBeNull();
      expect(seen("wall", side, 1.2)).toBeCloseTo(1.175);
      expect(seen("wall", side, 2.9)).toBeCloseTo(1.175);
      expect(seen("wall", side, 3.05)).toBeNull();
      for (const along of [-6, -2.2, 0, 3.1, 5.7]) {
        expect(seen("rocks", side, 2.2, along)).toBeCloseTo(1.175);
        expect(seen("rocks", side, ROCKS.high[1] + 0.05, along)).toBeNull();
      }
    }
  });

  it("ferme le coin de deux bords différents", () => {
    const pairs = (["fence", "wall", "rocks"] as const).flatMap((one) =>
      (["fence", "wall", "rocks"] as const).map((two) => [one, two] as const),
    );
    for (const [one, two] of pairs) {
      const room = buildRoom(plan({ n: one, s: one, w: two, e: two }));
      for (const [sx, sz] of [
        ...([
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ] as const),
      ]) {
        for (const y of [0, 3.1, 5]) {
          const from = [sx * 8, y, sz * 6] as const;
          for (const [ax, az] of [
            ...([
              [1, 1],
              [1, 0.4],
              [0.4, 1],
            ] as const),
          ]) {
            const body = run(room, from, [sx * ax, sz * az], 3, y > 0);
            expect(Math.abs(body.x), `${one} ${two}`).toBeLessThan(WIDE);
            expect(Math.abs(body.z), `${one} ${two}`).toBeLessThan(DEEP);
          }
        }
      }
    }
  });
});

const still = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
/** Le regard vers ce côté (0 : vers -z) */
const YAWS: Readonly<Record<Side, number>> = {
  ...{ n: 0, w: Math.PI / 2, s: Math.PI, e: -Math.PI / 2 },
};

describe("le vide au bord d'un terrain", () => {
  /** Court vers ce côté, en sautant ou non, et dit si l'on est tombé */
  const falls = (room: Room, side: Side, along: number, jump = false) => {
    const world = createWorld(room, { bots: [], seed: 1 });
    const [dx, dz, far] = OUT[side];
    const { body } = world.me;
    Object.assign(body, {
      ...{ x: dx * (far - 3) + dz * along, z: dz * (far - 3) + dx * along },
      ...{ y: 0, yaw: YAWS[side] },
    });
    let fell = false;
    for (let i = 0; i < 60 * 4 && !fell; i++) {
      stepWorld(
        world,
        { ...still, moveY: 1, yaw: YAWS[side], jump: jump && i % 20 === 0 },
        1 / 60,
        ({ type }) => (fell ||= type === "plunge"),
      );
    }
    return fell;
  };

  it.each(SIDES)("%s : on y tombe, et nulle part ailleurs", (side) => {
    const room = buildRoom(plan({ ...all("wall"), [side]: "void" }));
    expect(room.abyss).toBeDefined();
    for (const one of SIDES) {
      for (const along of [-6, 0, 6]) {
        expect(falls(room, one, along), one).toBe(one === side);
        expect(falls(room, one, along, true), one).toBe(one === side);
      }
    }
  });

  it("ne tue pas dans la cave", () => {
    const room = buildRoom(plan(all("void")));
    const world = createWorld(room, { bots: [], seed: 1 });
    Object.assign(world.me.body, { x: 0, y: -STOREY, z: 0 });
    let fell = false;
    for (let i = 0; i < 60; i++) {
      stepWorld(world, still, 1 / 60, ({ type }) => {
        fell ||= type === "plunge";
      });
    }
    expect(fell).toBe(false);
    expect(world.me.body.y).toBeCloseTo(-STOREY);
  });

  it("n'offre aucun chemin aux bots le long du bord", () => {
    const { blocks, home, leap } = buildRoom(plan({ e: "void" }));
    const nav = new Nav(blocks, leap, home);
    expect(nav.walkable(8.7, 5, 0)).toBe(true);
    expect(nav.walkable(9.4, 5, 0)).toBe(false);
    expect(nav.walkable(-9.4, 5, 0)).toBe(true);
  });

  it.each([
    ["en terrain nu", {}],
    [
      "avec un porche et une salle tout au bord",
      {
        halls: [
          {
            ...{
              x: 6,
              z: 11,
              w: 8,
              d: 5,
              dress: "porch",
              top: "flat" as const,
            },
            walls: { n: "none", s: "none", w: "none", e: "none" } as const,
          },
          {
            ...{ x: 14, z: 5, w: 6, d: 6, dress: "saloon" },
            walls: { w: "door", n: "arch", s: "arch" } as const,
          },
        ],
      },
    ],
  ])(
    "n'attrape aucun bot en deux minutes de combat, %s",
    (_, halls) => {
      const room = buildRoom(
        plan(all("void"), {
          ...halls,
          spawns: [
            ...[
              { x: 2, z: 2 },
              { x: 18, z: 14 },
            ],
            ...[
              { x: 2, z: 14 },
              { x: 18, z: 2 },
            ],
            ...[
              { x: 10, z: 13 },
              { x: 10, z: 2 },
            ],
          ],
          arms: [
            { x: 5, z: 13, slot: 2 },
            { x: 15, z: 3, slot: 3 },
          ],
        }),
      );
      for (const seed of [1, 2, 3]) {
        const world = createWorld(room, {
          bots: ["cowboy", "rosa", "rascasse", "noel", "alba"],
          seed,
        });
        world.me.safe = Infinity;
        const lost: string[] = [];
        let hits = 0;
        for (let i = 0; i < 120 * 60; i++) {
          stepWorld(world, still, 1 / 60, (event) => {
            hits += event.type === "shot" ? 1 : 0;
            if (event.type === "plunge") {
              lost.push(`${seed} : ${event.who.id} à ${Math.round(i / 60)} s`);
            }
          });
        }
        expect(hits).toBeGreaterThan(50);
        expect(lost).toEqual([]);
      }
    },
    60_000,
  );
});
