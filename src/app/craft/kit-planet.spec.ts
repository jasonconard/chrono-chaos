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
/** Un regard qui va d'un point à l'autre rencontre l'endroit d'une face */
const hits = (all: readonly Triangle[], from: Vec, to: Vec) => {
  const way = minus(to, from);
  const near = all.filter((three) => seen([three], from, to) === true);
  return near.some(([a, b, c]) => {
    const n = cross(minus(b, a), minus(c, a));
    return dot(minus(a, from), n) / dot(way, n) <= 1;
  });
};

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
const OPENED = ["porte", "fenetre", "vitre", "baie", "arche"];
const wallsOf = (one: string) => [
  ...[one, ...OPENED.map((name) => `${one}-${name}`)],
];
const FLIGHTS = ["escalier", "rampe-o", "rampe-e"];
const ROOFS = [
  ...["toit", "toit-bas", "toit-cote-o", "toit-cote-e"],
  ...["toit-coin-o", "toit-coin-e", "faitage"],
];
/** Ce que le bunker et le vaisseau ont chacun à eux */
const BOTH = [
  ...[...wallsOf("mur"), ...wallsOf("facade"), ...wallsOf("haut/facade")],
  ...["angle", "angle-facade", "bande", "parapet", "parapet-angle"],
  ...["corniche-toit", "corniche-toit-angle", "corniche-toit-bout"],
  ...["balustrade", "potelet", "poteau", "frise", "poutre", "battant"],
  ...[...FLIGHTS, ...ROOFS],
];
const SHIP = BOTH.map((name) => `vaisseau/${name}`);
/** À la soute et dans la grotte : un pied et deux matières, sans bande ni gorge */
const BARE = [...wallsOf("mur"), "angle", "bande"].map((name) => `nu/${name}`);
const ALL = [
  ...[...BOTH, "chaperon", "chaperon-angle", "chaine"],
  ...[...SHIP, ...BARE],
].map((name) => `planet/${name}`);
const WALLS = ALL.filter((one) => /\/(mur|facade)/.test(one));
/** Une façade du rez-de-chaussée : elle ne repose que sur le terrain */
const onGround = (piece: string) => /(planet|vaisseau)\/facade/.test(piece);
const plain = (piece: string) => piece.replace(/^planet\/((\w+)\/)*/, "");
/** Dans la forme de l'univers, et dans celle du vaisseau */
const FORMS = ["planet/", "planet/vaisseau/"];
const arch = (x: number) =>
  2.45 + 0.4 * Math.sin((Math.PI * (x - HALF)) / (2 - 2 * HALF));

describe("le kit de la Planète K", () => {
  it("a ses pièces à elle, au bunker et au vaisseau", () => {
    expect(ALL.filter((one) => !kit.has(one))).toEqual([]);
  });

  it("aucun objet ne porte le nom d'une pièce : l'un effacerait l'autre", () => {
    const objects = OBJECTS.filter(({ era }) => era === "planet");
    expect(objects.length).toBeGreaterThan(50);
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
    const corners = ["", "nu/", "vaisseau/"].map(
      (form) => `planet/${form}angle`,
    );
    const outer = FORMS.map((form) => `${form}angle-facade`);
    for (const piece of [...WALLS, ...corners, ...outer]) {
      const out = Math.max(...pointsOf(piece).map((p) => p[2])) - HALF;
      expect([piece, out <= 0.0801]).toEqual([piece, true]);
    }
  });

  it("à l'étage, le pied d'un mur tient sur le bord du plancher", () => {
    // (PROUD, place-pieces.ts : il avance de 3,5 cm sous un mur)
    for (const piece of WALLS.filter(
      // (un cadre de porte, comme dans les autres univers, avance un peu plus)
      (one) => !onGround(one) && !/porte|baie|arche/.test(one),
    )) {
      const low = pointsOf(piece).filter(([, y]) => y < 0.004);
      const out = Math.max(...low.map((p) => p[2])) - HALF;
      expect([piece, out <= (/facade/.test(piece) ? 0.0381 : 0.0351)]).toEqual([
        ...[piece, true],
      ]);
    }
  });

  it("d'un étage à l'autre, une façade ne laisse aucun jour : l'une finit où l'autre commence", () => {
    for (const form of FORMS) {
      for (const [below, above] of [
        [`${form}facade`, `${form}haut/facade`],
        [`${form}haut/facade`, `${form}haut/facade`],
      ] as const) {
        const both = [
          ...trianglesOf(below),
          ...trianglesOf(above).map(
            (three) =>
              three.map(([x, y, z]) => [x, y + STOREY, z]) as never as Triangle,
          ),
        ];
        for (let mm = -20; mm <= 40; mm++) {
          const y = STOREY + mm / 1000;
          for (const dy of [-1.5, -0.4, 0, 1]) {
            const front = seen(both, [0.4, y + dy, 2], [0.4, y, HALF]);
            expect([below, mm, dy, front]).toEqual([below, mm, dy, true]);
          }
        }
      }
    }
  });

  it("ferme ses moulures aux deux bouts : le voisin peut être d'un autre univers", () => {
    const holes = new Set<string>();
    for (const piece of WALLS) {
      const all = trianglesOf(piece);
      const wide = box(piece)[3]!;
      for (let y = 0.013; y < 3.79; y += 0.0217) {
        for (let z = HALF + 0.004; z < HALF + 0.08; z += 0.0093) {
          for (const [from, to] of [
            [-1, wide / 2],
            [wide + 1, wide / 2],
          ] as const) {
            if (seen(all, [from, y, z], [to, y, z]) === false) {
              holes.add(`${piece} ${y.toFixed(1)}`);
            }
          }
        }
      }
    }
    expect([...holes]).toEqual([]);
  });

  it("sa corniche est au-dessus des têtes, et ferme le bord du toit", () => {
    for (const form of FORMS) {
      const crown = `${form}corniche-toit`;
      const [x0, y0, z0, x1, y1, z1] = box(crown);
      expect([x0, x1]).toEqual([expect.closeTo(0), expect.closeTo(1)]);
      expect(y0).toBeGreaterThan(3.3);
      expect(y1).toBeCloseTo(STOREY);
      expect(z1! - HALF).toBeLessThanOrEqual(0.171);
      // (du bord du plancher, sur la ligne, jusque devant le mur)
      expect(z0).toBeCloseTo(0);
      // (entre deux voisines : de biais, c'est l'une d'elles qui ferme)
      const own = trianglesOf(crown);
      const all = [-1, 0, 1].flatMap((by) =>
        own.map(
          (three) =>
            three.map(([x, y, z]) => [x + by, y, z]) as unknown as Triangle,
        ),
      );
      for (let x = 0.03; x < 1; x += 0.071) {
        for (let z = 0.01; z < z1! - 0.03; z += 0.03) {
          expect([x, z, seen(all, [x, 9, z], [x, 3, z])]).toEqual([x, z, true]);
        }
        // D'en bas, de face et de biais, on n'en voit jamais l'envers
        for (let y = y0! + 0.005; y < y1!; y += 0.017) {
          for (const eye of [
            [x, y, 3],
            [x + 1.5, 1.6, 2.5],
            [x - 1.5, 1.6, 2.5],
          ] as const) {
            expect([form, x, y, seen(all, eye, [x, y, HALF])]).toEqual([
              ...[form, x, y, true],
            ]);
          }
        }
      }
      const turn = box(`${crown}-angle`);
      expect(turn[3]).toBeCloseTo(z1!);
      expect(turn[5]).toBeCloseTo(z1!);
      expect(turn[4]).toBeCloseTo(STOREY);
    }
  });

  it("ses ouvertures laissent libre tout ce qui laisse passer corps et balles", () => {
    // (le cadre d'une verrière colle au mur et au sol, comme celui du western ; ailleurs, un seuil)
    const edge = { baie: 0.075 } as Readonly<Record<string, number>>;
    for (const [name, { low, high }] of OPEN) {
      const thin = edge[name] ?? 0.005;
      const inside = ([x, y]: Vec) =>
        x > HALF + thin &&
        x < 2 - HALF - thin &&
        y > low + (low ? 0.001 : Math.max(0.035, thin)) &&
        y < (name === "arche" ? arch(x) : high) - Math.max(0.012, thin);
      for (const piece of WALLS.filter((one) => one.endsWith(`-${name}`))) {
        const own = trianglesOf(piece);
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
            [x + 2, 1.6, 1],
            [x - 2, 1.6, 1],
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

  it("au sol, un peu de sable contre le socle : ni marche, ni piège, et ni à l'étage, ni au vaisseau", () => {
    const sandIn = (piece: string) =>
      kit.get(piece)!.find(({ slot }) => slot === "drift");
    for (const piece of [...["facade", "facade-fenetre", "facade-vitre"]]) {
      const { places } = sandIn(`planet/${piece}`)!;
      const of = (k: number) => places.filter((_, i) => i % 3 === k);
      expect([piece, Math.min(...of(1))]).toEqual([piece, 0]);
      expect([piece, Math.max(...of(1)) < 0.4]).toEqual([piece, true]);
      expect([piece, Math.max(...of(2)) <= HALF + 0.0801]).toEqual([
        ...[piece, true],
      ]);
      // (d'un mètre au suivant, il est à la même hauteur)
      const edge = (at: number) =>
        Math.max(...of(1).filter((_, i) => Math.abs(of(0)[i]! - at) < 1e-4));
      const wide = box(`planet/${piece}`)[3]!;
      expect([piece, edge(0), edge(wide)]).toEqual([
        ...[piece, expect.closeTo(0.16), expect.closeTo(0.16)],
      ]);
    }
    for (const piece of WALLS.filter((one) => !/^planet\/facade/.test(one))) {
      expect([piece, sandIn(piece)]).toEqual([piece, undefined]);
    }
  });

  it("un parapet ferme, des deux côtés, à la hauteur de ce qui arrête les balles", () => {
    for (const form of FORMS) {
      const all = trianglesOf(`${form}parapet`);
      for (let x = 0.02; x < 1; x += 0.047) {
        for (let y = 0.02; y < 0.88; y += 0.04) {
          for (const side of [1, -1]) {
            const front = seen(all, [x, y, side], [x, y, 0]);
            expect([form, x, y, front]).toEqual([form, x, y, true]);
          }
        }
        expect(seen(all, [x, 3, 0.02], [x, 0, 0.02])).toBe(true);
      }
      expect(box(`${form}parapet`)[4]).toBeCloseTo(PARAPET, 1);
    }
  });

  it("le faîtage se ferme là où une rive le coupe, et une poutre à ses deux bouts", () => {
    const ends = (piece: string, at: number, way: number) =>
      trianglesOf(piece).filter(([a, b, c]) => {
        const n = cross(minus(b, a), minus(c, a));
        const flat = [a, b, c].every((p) => Math.abs(p[0] - at) < 2e-3);
        return flat && n[0] * way > 0;
      }).length;
    for (const form of FORMS) {
      // (place-pieces.ts : il commence à 58 cm d'un bout, et finit à 42 cm de l'autre)
      expect([form, ends(`${form}faitage`, 0.581, -1) > 0]).toEqual([
        ...[form, true],
      ]);
      expect([form, ends(`${form}faitage`, 0.419, 1) > 0]).toEqual([
        ...[form, true],
      ]);
      // (et contre le faîte d'un autre toit, plus bas que lui)
      for (const piece of ["faitage", "poutre"]) {
        for (const [at, way] of [
          [0, -1],
          [1, 1],
        ] as const) {
          const shut = ends(`${form}${piece}`, at, way) > 0;
          expect([form, piece, at, shut]).toEqual([form, piece, at, true]);
        }
      }
    }
  });

  it("une rive coupe l'échine du vaisseau entre deux épines, jamais dedans", () => {
    const spine = trianglesOf("planet/vaisseau/faitage");
    const top = Math.max(...spine.flat().map(([, y]) => y));
    const thorn = spine.filter((three) => three.some(([, y]) => y === top));
    const at = thorn.flat().map(([x]) => x);
    for (const cut of [0.42, 0.58]) {
      const whole = Math.min(...at) >= cut || Math.max(...at) <= cut;
      expect([cut, whole]).toEqual([cut, true]);
    }
  });

  it("un départ d'escalier tient dans ce qui arrête un corps", () => {
    for (const form of FORMS) {
      for (const [name, side] of [
        ["rampe-o", 0],
        ["rampe-e", 1],
      ] as const) {
        const piece = `${form}${name}`;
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
    for (const form of FORMS) {
      const piece = `${form}escalier`;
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

  it("sa dernière marche est au ras de l'étage, et le haut de la façade passe dessous", () => {
    for (const [form, slot] of [
      ["planet/", "step"],
      ["planet/vaisseau/", "step"],
    ] as const) {
      // (le limon, lui, monte plus haut : la vue de haut le coupe)
      const { places } = kit
        .get(`${form}escalier`)!
        .find((part) => part.slot === slot)!;
      const top = Math.max(...places.filter((_, k) => k % 3 === 1));
      expect([form, top]).toEqual([form, expect.closeTo(STOREY, 5)]);
    }
    for (const piece of WALLS.filter((one) => /facade/.test(one))) {
      const lip = pointsOf(piece).filter(([, , z]) => z > HALF + 0.001);
      const top = Math.max(...lip.map(([, y]) => y));
      expect([piece, top < STOREY - 0.002]).toEqual([piece, true]);
    }
  });

  it("la couvertine d'un mur bas finit dans le contrefort de la maison qu'il touche, sans montrer son bout", () => {
    const coping = pointsOf("planet/chaperon");
    const out = Math.max(...coping.map(([, , z]) => z));
    const low = Math.min(...coping.map(([, y]) => y));
    const top = Math.max(...coping.map(([, y]) => y));
    for (const form of FORMS) {
      const all = trianglesOf(`${form}angle-facade`);
      for (let y = low + 0.01; y < top; y += 0.02) {
        for (let q = 0.01; q < out; q += 0.03) {
          // Vue de chaque façade du coin : il la couvre, de la ligne du mur au nu du coin
          for (const [from, to] of [
            [
              [q, y, 3],
              [q, y, out],
            ],
            [
              [3, y, q],
              [out, y, q],
            ],
          ] as const) {
            const near = minus(to, from).map(
              (v) => v * 0.999,
            ) as unknown as Vec;
            const reach: Vec = [
              ...([from[0] + near[0], y, from[2] + near[2]] as const),
            ];
            expect([form, q, y, hits(all, from, reach)]).toEqual([
              ...[form, q, y, true],
            ]);
          }
        }
      }
    }
  });

  it("le bunker, le vaisseau, la soute et la grotte ont chacun leur forme", () => {
    const shape = (piece: string, dress: string, raised?: boolean) =>
      shapeOf(kit, {
        ...{ piece, dress: DRESSES[dress]! },
        ...(raised && { raised }),
      });
    for (const piece of [
      ...["mur", "mur-porte", "facade", "angle-facade", "battant", "escalier"],
    ]) {
      for (const dress of ["bunker", "mess", "dorm", "command"]) {
        expect(shape(piece, `planet/${dress}`)).toBe(
          kit.get(`planet/${piece}`),
        );
      }
      for (const dress of ["hull", "nest", "bridge", "deck"]) {
        expect(shape(piece, `planet/${dress}`)).toBe(
          kit.get(`planet/vaisseau/${piece}`),
        );
      }
    }
    for (const dress of ["planet/store", "planet/cave"]) {
      expect(shape("mur-porte", dress)).toBe(kit.get("planet/nu/mur-porte"));
      expect(shape("facade", dress)).toBe(kit.get("planet/facade"));
      const slots = shape("mur", dress)!.map(({ slot }) => slot);
      expect(slots).not.toContain("dado");
      expect(slots).not.toContain("crown");
    }
    expect(shape("mur", "planet/bunker")!.map(({ slot }) => slot)).toEqual(
      expect.arrayContaining(["skirt", "low", "dado", "high", "crown"]),
    );
  });

  it("une enseigne garde son cadre : `planet/panneau` est un objet", () => {
    for (const dress of ["planet/bunker", "planet/hull"]) {
      const one = { piece: "panneau", dress: DRESSES[dress]! };
      expect(shapeOf(kit, one)).toBe(kit.get("panneau"));
    }
    expect(shapeOf(kit, { piece: "planet/panneau", dress: null })).toBe(
      kit.get("planet/panneau"),
    );
  });

  it("à l'étage, une façade n'a plus de sable, et garde la forme de son habillage", () => {
    for (const [dress, form] of [
      ["planet/bunker", "planet/"],
      ["planet/store", "planet/"],
      ["planet/hull", "planet/vaisseau/"],
    ] as const) {
      for (const piece of wallsOf("facade")) {
        const one = { piece, dress: DRESSES[dress]! };
        expect(shapeOf(kit, one)).toBe(kit.get(`${form}${piece}`));
        expect(shapeOf(kit, { ...one, raised: true })).toBe(
          kit.get(`${form}haut/${piece}`),
        );
      }
    }
    // (les autres univers ne changent pas)
    const at = (dress: string, piece: string, raised: boolean) =>
      shapeOf(kit, { piece, dress: DRESSES[dress]!, raised });
    expect(at("manor/hall", "facade", true)).toBe(kit.get("manor/facade"));
    expect(at("alley/garage", "facade", true)).toBe(
      kit.get("alley/haut/facade"),
    );
    expect(at("alley/garage", "mur", true)).toBe(kit.get("alley/brut/mur"));
  });

  it("ses portes ferment, sur leurs deux faces, et tournent sur les mêmes gonds", () => {
    for (const form of FORMS) {
      const all = trianglesOf(`${form}battant`);
      for (let x = 0.03; x < 0.8; x += 0.05) {
        for (let y = 0.05; y < 2.44; y += 0.07) {
          for (const side of [2, -2]) {
            const front = seen(all, [x, y, side], [x, y, 0]);
            expect([form, x, y, front]).toEqual([form, x, y, true]);
          }
        }
      }
      const [x0, y0, z0, x1, y1, z1] = box(`${form}battant`);
      expect([x0! >= -0.02, x1! <= 0.8001, y0! >= 0.01, y1! <= 2.48]).toEqual([
        ...[true, true, true, true],
      ]);
      expect([z0! >= -0.07, z1! <= 0.07]).toEqual([true, true]);
    }
  });

  it("reste légère : un mur, une ouverture, une salle", () => {
    const weigh = (piece: string) => trianglesOf(piece).length;
    for (const piece of WALLS) {
      const most = box(piece)[3]! > 1.5 ? 200 : /mur$/.test(piece) ? 40 : 50;
      expect([piece, weigh(piece) <= most, weigh(piece)]).toEqual([
        ...[piece, true, weigh(piece)],
      ]);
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
    for (const dress of ["planet/bunker", "planet/hull"]) {
      for (const more of [
        ...([{ top: "gable" }, { top: "terrace", rim: "rail" }] as const),
        ...([{ top: "terrace" }, { top: "terrace", tall: 2 }] as const),
      ]) {
        const [mine, theirs] = [room(dress, more), room("saloon", more)];
        expect([dress, more, mine / theirs < 1.6, mine / theirs]).toEqual([
          ...[dress, more, true, mine / theirs],
        ]);
      }
    }
  });
});
