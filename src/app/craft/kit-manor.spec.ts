import type { Blueprint, Hall } from "./blueprint";
import { ARCH_TOP, HALF, OPENINGS } from "./blueprint";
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
const both = (name: string) => [`mur-${name}`, `facade-${name}`];
const PIECES = [
  ...["mur", "facade", "angle", "angle-facade", "bande", "parapet"],
  ...OPEN.flatMap(([name]) => both(name)),
  ...["parapet-angle", "chaperon", "chaperon-angle", "poteau"],
  ...["balustrade", "potelet", "frise", "battant", "escalier", "rampe-o"],
  ...["rampe-e", "toit-bas", "toit-cote-o", "toit-cote-e", "toit-coin-o"],
  ...["toit-coin-e", "faitage", "panneau", "chaine"],
];
/** Au laboratoire, d'autres murs et une autre porte */
const LAB = [
  ...["mur", "angle", "battant", ...OPEN.map(([name]) => `mur-${name}`)],
].map((name) => `labo/${name}`);
/** Et un mur sans panneaux, pour les carreaux et les pierres */
const ALL = [...PIECES, ...LAB, "nu/mur"].map((name) => `manor/${name}`);
const WALLS = ALL.filter((one) => /\/(mur|facade)/.test(one));
const plain = (piece: string) => piece.replace(/^manor\/((labo|nu)\/)?/, "");
const arch = (x: number) =>
  2.45 + 0.4 * Math.sin((Math.PI * (x - HALF)) / (2 - 2 * HALF));

describe("le kit de la villa", () => {
  it("a ses pièces à elle, à la place de celles du western", () => {
    expect(ALL.filter((one) => !kit.has(one))).toEqual([]);
    expect(PIECES.filter((one) => !partsOf(kit, one))).toEqual([]);
  });

  it("aucun objet ne porte le nom d'une pièce : l'un effacerait l'autre", () => {
    const objects = OBJECTS.filter(({ era }) => era === "manor");
    expect(objects.length).toBeGreaterThan(80);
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
    for (const piece of [...WALLS, "manor/angle", "manor/angle-facade"]) {
      const out = Math.max(...pointsOf(piece).map((p) => p[2])) - HALF;
      expect([piece, out <= 0.08]).toEqual([piece, true]);
    }
  });

  it("ses ouvertures laissent libre tout ce qui laisse passer corps et balles", () => {
    // (un cadre de verrière colle au mur et au sol, comme celui du western ; ailleurs, un seuil)
    const edge = { baie: 0.075 } as Readonly<Record<string, number>>;
    for (const [name, { low, high }] of OPEN) {
      const thin = edge[name] ?? 0.005;
      const inside = ([x, y]: Vec) =>
        x > HALF + thin &&
        x < 2 - HALF - thin &&
        y > low + (low ? 0.001 : Math.max(0.035, thin)) &&
        y < (name === "arche" ? arch(x) : high) - Math.max(0.012, thin);
      for (const piece of [...both(name), `labo/mur-${name}`]) {
        const own = trianglesOf(`manor/${piece}`);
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

  it("le lambris montre un panneau entier, moulures d'en haut et d'en bas", () => {
    const { places, uvs } = kit
      .get("manor/mur")!
      .find(({ slot }) => slot === "low")!;
    const v = Array.from(uvs).filter((_, i) => i % 2 === 1);
    // (les moulures peintes sont à 0,19 m du haut et 0,25 m du bas de la matière)
    expect(Math.min(...v)).toBeLessThan(0.18);
    expect(Math.max(...v)).toBeGreaterThan(1.79);
    const high = Array.from(places).filter((_, i) => i % 3 === 1);
    expect(Math.max(...high)).toBeLessThan(1.05);
  });

  it("sa verrière et ses balustres ferment : on ne voit pas à travers un parapet", () => {
    const all = trianglesOf("manor/parapet");
    for (let x = 0.02; x < 1; x += 0.047) {
      for (let y = 0.02; y < 0.88; y += 0.04) {
        expect([x, y, seen(all, [x, y, 1], [x, y, 0])]).toEqual([x, y, true]);
        expect([x, y, seen(all, [x, y, -1], [x, y, 0])]).toEqual([x, y, true]);
      }
    }
  });

  it("un départ d'escalier tient dans ce qui arrête un corps", () => {
    for (const [piece, side] of [
      ["manor/rampe-o", 0],
      ["manor/rampe-e", 1],
    ] as const) {
      const [x0, , z0, x1, , z1] = box(piece) as [
        ...[number, number, number, number, number, number],
      ];
      const [from, to] = side ? [1.88, 2] : [0, 0.12];
      expect([piece, x0 >= from - 0.03, x1 <= to + 0.03]).toEqual([
        ...[piece, true, true],
      ]);
      expect([piece, z0 >= -0.02, z1 <= 6.02]).toEqual([piece, true, true]);
    }
  });

  it("le laboratoire a sa forme : une porte à hublot, des tuyaux, pas de lambris", () => {
    const lab = DRESSES["manor/lab"]!;
    const hall = DRESSES["manor/hall"]!;
    for (const piece of ["mur", "mur-porte", "battant"]) {
      expect(shapeOf(kit, { piece, dress: lab })).toBe(
        kit.get(`manor/labo/${piece}`),
      );
      expect(shapeOf(kit, { piece, dress: hall })).toBe(
        kit.get(`manor/${piece}`),
      );
    }
    // (dehors et sous les toits, il garde celle de la villa)
    expect(shapeOf(kit, { piece: "facade", dress: lab })).toBe(
      kit.get("manor/facade"),
    );
    const slots = (piece: string) => kit.get(piece)!.map(({ slot }) => slot);
    expect(slots("manor/mur")).toContain("dado");
    expect(slots("manor/labo/mur")).not.toContain("dado");
    expect(slots("manor/labo/mur")).toContain("rail");
  });

  it("un lambris est en relief, sauf là où l'on pose des carreaux ou des pierres", () => {
    /** Ce qui avance, entre la plinthe et la cimaise d'un mur */
    const relief = (dress: string) => {
      const parts = shapeOf(kit, { piece: "mur", dress: DRESSES[dress]! })!;
      const low = parts.find(({ slot }) => slot === "low")!;
      return Math.max(...low.places.filter((_, i) => i % 3 === 2)) - HALF;
    };
    for (const dress of ["manor/hall", "manor/bedroom", "manor/sixties"]) {
      expect([dress, relief(dress)]).toEqual([dress, expect.closeTo(0.018)]);
    }
    for (const dress of ["manor/kitchen", "manor/bath", "manor/crypt"]) {
      expect([dress, relief(dress)]).toEqual([dress, expect.closeTo(0)]);
    }
    const kitchen = DRESSES["manor/kitchen"]!;
    expect(shapeOf(kit, { piece: "battant", dress: kitchen })).toBe(
      kit.get("manor/battant"),
    );
  });

  it("reste légère : un mur, une ouverture, une salle", () => {
    const weigh = (piece: string) => trianglesOf(piece).length;
    for (const piece of WALLS) {
      const [, , , wide] = box(piece);
      const most = wide! > 1.5 ? 250 : 60;
      expect([piece, weigh(piece) <= most]).toEqual([piece, true]);
    }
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
      ...([{ top: "gable", tall: 2 }] as const),
    ]) {
      const [mine, theirs] = [room("manor/hall", more), room("saloon", more)];
      expect(mine / theirs).toBeLessThan(1.35);
    }
  });
});
