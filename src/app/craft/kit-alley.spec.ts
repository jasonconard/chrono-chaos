import type { Blueprint, Hall } from "./blueprint";
import { ARCH_TOP, HALF, OPENINGS, PARAPET, STOREY } from "./blueprint";
import { DRESSES } from "./dresses";
import { type Kit, readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { Lattice } from "./lattice";
import { OBJECTS } from "./objects";
import { placePieces } from "./place-pieces";
import { partsOf, shapeOf } from "./rim-pieces";

type Vec = readonly [number, number, number];
type Triangle = readonly [Vec, Vec, Vec];

const kit: Kit = readKit(kitOnDisk());
const trianglesOf = (piece: string): Triangle[] =>
  partsOf(kit, piece)!.flatMap(({ places, index }) =>
    Array.from(
      { length: index.length / 3 },
      (_, t) =>
        [0, 1, 2].map((k) => {
          const p = 3 * index[3 * t + k]!;
          return [places[p]!, places[p + 1]!, places[p + 2]!];
        }) as unknown as Triangle,
    ),
  );
const pointsOf = (piece: string): Vec[] => trianglesOf(piece).flat();
const box = (piece: string) =>
  [Math.min, Math.max].flatMap((far) =>
    [0, 1, 2].map((k) => far(...pointsOf(piece).map((p) => p[k]!))),
  );

const minus = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Ce que rencontre d'abord un regard : l'endroit d'une face, son envers, ou rien */
function seen(all: readonly Triangle[], from: Vec, to: Vec) {
  const way = minus(to, from);
  let [far, front] = [Infinity, null as boolean | null];
  for (const [a, b, c] of all) {
    const [u, v] = [minus(b, a), minus(c, a)];
    const n = cross(way, v);
    const det = dot(u, n);
    if (Math.abs(det) < 1e-9) {
      continue;
    }
    const s = minus(from, a);
    const x = dot(s, n) / det;
    const q = cross(s, u);
    const y = dot(way, q) / det;
    const at = dot(v, q) / det;
    if (x > -1e-6 && y > -1e-6 && x + y < 1 + 1e-6 && at > 0 && at < far) {
      [far, front] = [at, det > 0];
    }
  }
  return front;
}

/** Un raccord, et ce qu'il laisse libre (m) */
const OPEN = [
  ...([
    ["porte", OPENINGS.door],
    ["fenetre", OPENINGS.window],
    ["vitre", OPENINGS.glass],
    ["baie", OPENINGS.curtain],
    ["arche", { low: 0, high: ARCH_TOP }],
  ] as const),
];
const INSIDE = ["mur", ...OPEN.map(([name]) => `mur-${name}`)];
const FRONT = ["facade", ...OPEN.map(([name]) => `facade-${name}`)];
const PIECES = [
  ...[...INSIDE, ...FRONT, "angle", "angle-facade", "bande"],
  ...["corniche-toit", "corniche-toit-angle", "corniche-toit-bout"],
  ...["parapet", "parapet-angle", "chaperon", "chaperon-angle"],
  ...["balustrade", "potelet", "poteau", "frise", "battant"],
  ...["escalier", "rampe-o", "rampe-e", "panneau", "chaine"],
];
/** Au garage, à l'entrepôt et à la cave : un mur nu, sans lambris ni moulure */
const BARE = [...INSIDE, "angle", "bande"].map((name) => `brut/${name}`);
/** À l'étage, une façade n'a plus son soubassement */
const HIGH = FRONT.map((name) => `haut/${name}`);
/** Dehors, un escalier de secours */
const IRON = ["escalier", "rampe-o", "rampe-e"].map((name) => `fer/${name}`);
const ALL = [...PIECES, ...BARE, ...HIGH, ...IRON, "nu/mur"].map(
  (name) => `alley/${name}`,
);
const WALLS = ALL.filter((one) => /\/(mur|facade)/.test(one));
const plain = (piece: string) => piece.replace(/^alley\/((\w+)\/)?/, "");
const arch = (x: number) =>
  2.45 + 0.4 * Math.sin((Math.PI * (x - HALF)) / (2 - 2 * HALF));

describe("le kit de Bourbon Alley", () => {
  it("a ses pièces à elle, à la place de celles du western", () => {
    expect(ALL.filter((one) => !kit.has(one))).toEqual([]);
  });

  it("aucun objet ne porte le nom d'une pièce : l'un effacerait l'autre", () => {
    const objects = OBJECTS.filter(({ era }) => era === "alley");
    expect(objects.length).toBeGreaterThan(100);
    for (const { id } of objects) {
      const slots = new Set(partsOf(kit, id)!.map(({ slot }) => slot));
      expect([id, [...slots]]).toEqual([id, ["planche"]]);
      expect(ALL).not.toContain(id);
    }
  });

  it("ne déborde jamais d'une matière, qui fait deux mètres de côté", () => {
    const over = new Set<string>();
    for (const piece of ALL) {
      for (const { slot, uvs } of kit.get(piece)!) {
        if (uvs.some((v) => v < -0.001 || v > 2.001)) {
          over.add(`${piece} ${slot}`);
        }
      }
    }
    expect([...over]).toEqual([]);
  });

  it("ferme ses murs à la même place et à la même hauteur", () => {
    for (const piece of WALLS) {
      const [mine, theirs] = [box(piece), box(plain(piece))];
      for (const k of [0, 1, 3, 4]) {
        expect([piece, k, mine[k]]).toEqual([
          ...[piece, k, expect.closeTo(theirs[k]!, 2)],
        ]);
      }
      // (rien derrière le milieu du mur : l'autre moitié est à la salle voisine)
      expect(mine[2]).toBeGreaterThanOrEqual(-1e-6);
    }
  });

  it("là où l'on passe, rien ne dépasse d'un mur de plus de huit centimètres", () => {
    const corners = ["angle", "brut/angle", "angle-facade"];
    for (const piece of [...WALLS, ...corners.map((one) => `alley/${one}`)]) {
      const out = Math.max(...pointsOf(piece).map((p) => p[2])) - HALF;
      expect([piece, out <= 0.08]).toEqual([piece, true]);
    }
  });

  it("sa corniche est au-dessus des têtes, et ferme le bord du toit", () => {
    const [x0, y0, z0, x1, y1, z1] = box("alley/corniche-toit");
    expect([x0, x1]).toEqual([expect.closeTo(0), expect.closeTo(1)]);
    expect(y0).toBeGreaterThan(3.3);
    expect(y1).toBeCloseTo(STOREY);
    expect(z1! - HALF).toBeLessThanOrEqual(0.171);
    // (du bord du plancher, sur la ligne, jusque devant le mur)
    expect(z0).toBeCloseTo(0);
    // (entre deux voisines : de biais, c'est l'une d'elles qui ferme)
    const own = trianglesOf("alley/corniche-toit");
    const all = [-1, 0, 1].flatMap((by) =>
      own.map(
        (three) =>
          three.map(([x, y, z]) => [x + by, y, z]) as unknown as Triangle,
      ),
    );
    for (let x = 0.03; x < 1; x += 0.071) {
      for (let z = 0.01; z < z1! - 0.005; z += 0.03) {
        expect([x, z, seen(all, [x, 9, z], [x, 3, z])]).toEqual([x, z, true]);
      }
      // D'en bas, de face et de biais, on n'en voit jamais l'envers
      for (let y = y0! + 0.005; y < y1!; y += 0.017) {
        for (const eye of [
          [x, y, 3],
          [x + 1.5, 1.6, 2.5],
          [x - 1.5, 1.6, 2.5],
        ] as const) {
          expect([x, y, seen(all, eye, [x, y, HALF])]).toEqual([x, y, true]);
        }
      }
    }
    const turn = box("alley/corniche-toit-angle");
    expect(turn[3]).toBeCloseTo(z1!);
    expect(turn[5]).toBeCloseTo(z1!);
    expect(turn[4]).toBeCloseTo(STOREY);
  });

  it("ses ouvertures laissent libre tout ce qui laisse passer corps et balles", () => {
    // (le cadre d'une devanture colle au mur et au sol, comme celui du western ; ailleurs, un seuil)
    const edge = { baie: 0.075 } as Readonly<Record<string, number>>;
    for (const [name, { low, high }] of OPEN) {
      const thin = edge[name] ?? 0.005;
      const inside = ([x, y]: Vec) =>
        x > HALF + thin &&
        x < 2 - HALF - thin &&
        y > low + (low ? 0.001 : Math.max(0.035, thin)) &&
        y < (name === "arche" ? arch(x) : high) - Math.max(0.012, thin);
      for (const piece of [
        ...[`mur-${name}`, `facade-${name}`],
        ...[`brut/mur-${name}`, `haut/facade-${name}`],
      ]) {
        const own = trianglesOf(`alley/${piece}`);
        expect([piece, own.flat().filter(inside)]).toEqual([piece, []]);
        // (ni face en travers, même sans sommet au milieu)
        for (const x of [0.4, 0.75, 1, 1.25, 1.6]) {
          for (const y of [low + 0.1, (low + high) / 2, 2.3]) {
            const through = seen(own, [x, y, 3], [x, y, -1]);
            expect([piece, x, y, through]).toEqual([piece, x, y, null]);
          }
        }
      }
    }
  });

  it("n'ont ni trou ni face à l'envers, vus de face, de côté, d'en haut et d'en bas", () => {
    const holes = new Set<string>();
    for (const piece of WALLS) {
      const [, , , wide, top] = box(piece);
      const all = trianglesOf(piece);
      const hole = OPEN.find(([name]) => piece.endsWith(`-${name}`));
      const free = (x: number, y: number) => {
        const [name, { low, high }] = hole ?? ["", { low: 9, high: 9 }];
        const roof = name === "arche" ? arch(x) : high;
        return x > HALF - 0.01 && x < 2 - HALF + 0.01 && y > low && y < roof;
      };
      for (let x = 0.031; x < wide!; x += 0.083) {
        for (let y = 0.017; y < top!; y += 0.0713) {
          if (free(x, y)) {
            continue;
          }
          for (const eye of [
            [x, y, 3],
            [x, 1.6, 2],
            [x, 6, 2.5],
          ] as const) {
            if (seen(all, eye, [x, y, HALF - 0.001]) === false) {
              holes.add(piece);
            }
          }
          if (seen(all, [x, y, 3], [x, y, 0]) !== true) {
            holes.add(`${piece} ${x.toFixed(2)} ${y.toFixed(2)}`);
          }
        }
      }
    }
    expect([...holes]).toEqual([]);
  });

  it("un parapet ferme, des deux côtés, à la hauteur de ce qui arrête les balles", () => {
    const all = trianglesOf("alley/parapet");
    for (let x = 0.02; x < 1; x += 0.047) {
      for (let y = 0.02; y < 0.88; y += 0.04) {
        expect([x, y, seen(all, [x, y, 1], [x, y, 0])]).toEqual([x, y, true]);
        expect([x, y, seen(all, [x, y, -1], [x, y, 0])]).toEqual([x, y, true]);
      }
    }
    expect(box("alley/parapet")[4]).toBeCloseTo(PARAPET, 1);
  });

  it("un départ d'escalier tient dans ce qui arrête un corps", () => {
    for (const form of ["", "fer/"]) {
      for (const [name, side] of [
        ["rampe-o", 0],
        ["rampe-e", 1],
      ] as const) {
        const piece = `alley/${form}${name}`;
        const [x0, , z0, x1, , z1] = box(piece) as [
          ...[number, number, number, number, number, number],
        ];
        const [from, to] = side ? [1.88, 2] : [0, 0.12];
        expect([piece, x0 >= from - 0.03, x1 <= to + 0.03]).toEqual([
          ...[piece, true, true],
        ]);
        expect([piece, z0 >= -0.02, z1 <= 6.02]).toEqual([piece, true, true]);
      }
    }
  });

  it("ses escaliers sont pleins, comme pour les balles : d'où qu'on regarde, un endroit", () => {
    for (const form of ["", "fer/"]) {
      const piece = `alley/${form}escalier`;
      const all = trianglesOf(piece);
      for (let z = 0.13; z < 5.9; z += 0.37) {
        const slope = ((6 - z) * STOREY) / 6;
        for (let y = 0.04; y < slope - 0.1; y += 0.17) {
          for (const [from, to] of [
            [
              [-3, y, z],
              [1, y, z],
            ],
            [
              [5, y, z],
              [1, y, z],
            ],
            // (d'un œil au sol, d'un côté, plus bas que les marches)
            [
              [-2, 0.4, z + 1.5],
              [1, y, z],
            ],
            [
              [1, y, 9],
              [1, y, z],
            ],
            [
              [1, y, -3],
              [1, y, z],
            ],
          ] as const) {
            expect([piece, from, z, seen(all, from, to)]).toEqual([
              ...[piece, from, z, true],
            ]);
          }
        }
        for (const x of [0.2, 1, 1.8]) {
          const down = seen(all, [x, 8, z], [x, 0, z]);
          expect([piece, x, z, down]).toEqual([piece, x, z, true]);
        }
      }
      // Les marches suivent la pente que montent les corps
      const [, , , , top] = box(piece);
      expect(top).toBeGreaterThanOrEqual(STOREY - 1e-3);
      expect(top).toBeLessThan(STOREY + 0.12);
    }
  });

  it("sa dernière marche est au ras de l'étage : la vue de haut ne la coupe pas, et le bandeau de la façade passe dessous", () => {
    for (const form of ["", "fer/"]) {
      // (le limon, lui, monte plus haut : elle le coupe)
      const { places } = kit
        .get(`alley/${form}escalier`)!
        .find(({ slot }) => slot === "step")!;
      const top = Math.max(...places.filter((_, k) => k % 3 === 1));
      expect(top).toBeCloseTo(STOREY, 5);
    }
    for (const piece of FRONT.flatMap((one) => [one, `haut/${one}`])) {
      const lip = pointsOf(`alley/${piece}`).filter(
        ([, , z]) => z > HALF + 0.001,
      );
      const top = Math.max(...lip.map(([, y]) => y));
      expect([piece, top < STOREY - 0.002]).toEqual([piece, true]);
    }
  });

  it("la couvertine d'un mur bas finit dans la chaîne d'angle de la maison qu'il touche, sans montrer son bout", () => {
    const coping = pointsOf("alley/chaperon");
    const out = Math.max(...coping.map(([, , z]) => z));
    const low = Math.min(...coping.map(([, y]) => y));
    const top = Math.max(...coping.map(([, y]) => y));
    // Vue de chaque façade du coin : une seule pierre la couvre, de la ligne du mur au nu du coin
    for (const [along, deep] of [
      [0, 2],
      [2, 0],
    ] as const) {
      const over = trianglesOf("alley/angle-facade")
        .filter((three) => three.every((at) => at[deep]! > out + 0.002))
        .filter((three) => {
          const high = three.map(([, y]) => y);
          return Math.min(...high) < low && Math.max(...high) > top;
        });
      expect(Math.min(...over.flat().map((at) => at[along]!))).toBeLessThan(0);
      expect(Math.max(...over.flat().map((at) => at[along]!))).toBeGreaterThan(
        out,
      );
    }
  });

  it("dehors, un escalier de secours ; dedans, un escalier de bois", () => {
    for (const piece of ["escalier", "rampe-o", "rampe-e"]) {
      for (const dress of ["alley/street", "alley/lane", "alley/roof"]) {
        expect(shapeOf(kit, { piece, dress: DRESSES[dress]! })).toBe(
          kit.get(`alley/fer/${piece}`),
        );
      }
      for (const dress of ["alley/hotel", "alley/garage"]) {
        expect(shapeOf(kit, { piece, dress: DRESSES[dress]! })).toBe(
          kit.get(`alley/${piece}`),
        );
      }
    }
  });

  it("un lambris est en relief ; des carreaux, non ; au garage, ni lui ni moulure", () => {
    const partsIn = (piece: string, dress: string) =>
      shapeOf(kit, { piece, dress: DRESSES[dress]! })!;
    /** Ce qui avance, entre la plinthe et la cimaise d'un mur */
    const relief = (dress: string) => {
      const low = partsIn("mur", dress).find(({ slot }) => slot === "low")!;
      return Math.max(...low.places.filter((_, i) => i % 3 === 2)) - HALF;
    };
    for (const dress of ["alley/flat", "alley/hotel", "alley/bank"]) {
      expect([dress, relief(dress)]).toEqual([dress, expect.closeTo(0.018)]);
    }
    for (const dress of [
      ...["alley/kitchen", "alley/laundry", "alley/garage"],
      ...["alley/store", "alley/cellar"],
    ]) {
      expect([dress, relief(dress)]).toEqual([dress, expect.closeTo(0)]);
    }
    const slots = (piece: string, dress: string) =>
      partsIn(piece, dress).map(({ slot }) => slot);
    for (const piece of ["mur", "mur-porte", "mur-fenetre", "angle"]) {
      expect(slots(piece, "alley/flat")).toEqual(
        expect.arrayContaining(["dado", "crown"]),
      );
      expect(slots(piece, "alley/cellar")).not.toContain("dado");
      expect(slots(piece, "alley/cellar")).not.toContain("crown");
    }
    expect(slots("mur", "alley/kitchen")).toContain("dado");
  });

  it("à l'étage, une façade commence par un bandeau, sans soubassement", () => {
    const dress = DRESSES["alley/flat"]!;
    for (const piece of FRONT) {
      expect(shapeOf(kit, { piece, dress })).toBe(kit.get(`alley/${piece}`));
      expect(shapeOf(kit, { piece, dress, raised: true })).toBe(
        kit.get(`alley/haut/${piece}`),
      );
    }
    const foot = (piece: string) => {
      const base = kit.get(piece)!.find(({ slot }) => slot === "base")!;
      return Math.max(...base.places.filter((_, i) => i % 3 === 1));
    };
    expect(foot("alley/facade")).toBeGreaterThan(0.4);
    expect(foot("alley/haut/facade")).toBeLessThan(0.16);
    // (les autres univers ne changent pas)
    const [hall, piece] = [DRESSES["manor/hall"]!, "facade"];
    expect(shapeOf(kit, { piece, dress: hall, raised: true })).toBe(
      kit.get("manor/facade"),
    );
  });

  it("sa porte a une vitre en haut, sur ses deux faces", () => {
    const glass = kit
      .get("alley/battant")!
      .find(({ slot }) => slot === "glass")!;
    const ys = glass.places.filter((_, i) => i % 3 === 1);
    expect(Math.min(...ys)).toBeGreaterThan(1);
    expect(Math.max(...ys)).toBeLessThan(2.4);
    const all = trianglesOf("alley/battant");
    for (let x = 0.03; x < 0.8; x += 0.05) {
      for (let y = 0.05; y < 2.44; y += 0.07) {
        expect([x, y, seen(all, [x, y, 2], [x, y, 0])]).toEqual([x, y, true]);
        expect([x, y, seen(all, [x, y, -2], [x, y, 0])]).toEqual([x, y, true]);
      }
    }
  });

  it("reste légère : un mur, une ouverture, une salle", () => {
    const weigh = (piece: string) => trianglesOf(piece).length;
    for (const piece of WALLS) {
      const [, , , wide] = box(piece);
      const most = wide! > 1.5 ? 250 : 60;
      expect([piece, weigh(piece) <= most]).toEqual([piece, true]);
    }
    expect(weigh("alley/corniche-toit")).toBeLessThanOrEqual(60);
    const room = (dress: string, more: Partial<Hall>) => {
      const hall: Hall = {
        ...{ x: 6, z: 6, w: 10, d: 8, dress },
        walls: {
          s: [{ at: 4, kind: "door" }],
          n: [{ at: 4, kind: "window" }],
        },
        ...more,
      };
      const plan: Blueprint = {
        ...{ version: 1, name: "essai", spawns: [], arms: [], halls: [hall] },
        ground: { x: 0, z: 0, w: 24, d: 24 },
      };
      return placePieces(new Lattice(plan)).reduce(
        (sum, one) =>
          sum +
          shapeOf(kit, one)!.reduce((all, { index }) => all + index.length, 0) /
            3,
        0,
      );
    };
    for (const more of [
      ...([{ top: "gable" }, { top: "terrace", rim: "rail" }] as const),
      ...([{ top: "terrace" }, { top: "terrace", tall: 2 }] as const),
    ]) {
      const [mine, theirs] = [room("alley/flat", more), room("saloon", more)];
      expect(mine / theirs).toBeLessThan(1.35);
    }
  });
});
