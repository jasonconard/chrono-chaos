import { type Era, HALF, type Side } from "./blueprint";
import { DROP, RAW } from "./caps";
import { DRESSES, type Dress, type Paint, type Slot } from "./dresses";
import { fenceParts } from "./fences";
import { grassParts } from "./grass";
import type { Kit, KitPart } from "./kit";
import type { Lattice } from "./lattice";
import type { Placed } from "./place-pieces";
import {
  CLIFF,
  type Flank,
  ROCKS,
  WALL,
  chance,
  cornerRock,
  eraOf,
  flanksOf,
  horizonOf,
  rocksOf,
  scarpAt,
  sheer,
} from "./rims";
import { houseRect } from "./house-list";
import { inside } from "./lattice";

type Point = readonly [x: number, y: number, z: number];

/** Une matière fait deux mètres de côté */
const TILE = 2;
/** Une pièce part d'un cheveu en dedans du terrain : elle se range dans un carré qui sert déjà */
const SILL = 0.01;
/** Le nu d'un bord plein, dans le repère de ses pièces : la carte est vers +z */
const FACE = -HALF - SILL;

const minus = (a: Point, b: Point): Point => [
  ...([a[0] - b[0], a[1] - b[1], a[2] - b[2]] as const),
];
const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Point): Point => {
  const long = Math.hypot(...a);
  return [a[0] / long, a[1] / long, a[2] / long];
};

/** Des faces à plat, rangées par matière */
class Mold {
  private readonly parts = new Map<
    Slot,
    { places: number[]; normals: number[]; uvs: number[]; index: number[] }
  >();

  /**
   * Un polygone plat, dans le sens direct vu de dehors. La matière reste d'aplomb ; `slip`
   * (0 à 1) la décale, pour que deux faces voisines ne montrent pas le même dessin.
   */
  face(slot: Slot, corners: readonly Point[], slip = 0): void {
    const [a, b, c] = corners as [Point, Point, Point];
    const raw = cross(minus(b, a), minus(c, a));
    if (Math.hypot(...raw) < 1e-6) {
      return;
    }
    const n = unit(raw);
    const flat = Math.abs(n[1]) > 0.98;
    const along: Point = flat ? [1, 0, 0] : unit([n[2], 0, -n[0]]);
    const up = cross(n, along);
    const us = corners.map((p) => dot(p, along));
    const vs = corners.map((p) => -dot(p, up));
    const fit = (list: readonly number[]) => {
      const [low, high] = [Math.min(...list), Math.max(...list)];
      const k = Math.min(1, TILE / (high - low || 1));
      const spare = (TILE - (high - low) * k) * slip;
      return list.map((v) => (v - low) * k + spare);
    };
    const [u, v] = [fit(us), fit(vs)];
    this.push(
      slot,
      corners,
      n,
      corners.flatMap((_, k) => [u[k]!, v[k]!]),
    );
  }

  /** Quatre coins, pas forcément à plat : deux facettes s'il le faut */
  quad(
    ...[slot, a, b, c, d, slip = 0]: [
      ...[slot: Slot, a: Point, b: Point, c: Point, d: Point, slip?: number],
    ]
  ): void {
    const n = cross(minus(b, a), minus(c, a));
    if (Math.abs(dot(n, minus(d, a))) < 1e-9) {
      this.face(slot, [a, b, c, d], slip);
    } else {
      this.face(slot, [a, b, c], slip);
      this.face(slot, [a, c, d], slip);
    }
  }

  /** Une boîte, sans les faces nommées (n, s, w, e, t, b) */
  box(slot: Slot, [x0, y0, z0]: Point, [x1, y1, z1]: Point, no = ""): void {
    const faces: Readonly<Record<string, readonly Point[]>> = {
      s: [
        ...([
          [x0, y0, z1],
          [x1, y0, z1],
          [x1, y1, z1],
          [x0, y1, z1],
        ] as const),
      ],
      n: [
        ...([
          [x1, y0, z0],
          [x0, y0, z0],
          [x0, y1, z0],
          [x1, y1, z0],
        ] as const),
      ],
      e: [
        ...([
          [x1, y0, z1],
          [x1, y0, z0],
          [x1, y1, z0],
          [x1, y1, z1],
        ] as const),
      ],
      w: [
        ...([
          [x0, y0, z0],
          [x0, y0, z1],
          [x0, y1, z1],
          [x0, y1, z0],
        ] as const),
      ],
      t: [
        ...([
          [x0, y1, z1],
          [x1, y1, z1],
          [x1, y1, z0],
          [x0, y1, z0],
        ] as const),
      ],
      b: [
        ...([
          [x0, y0, z0],
          [x1, y0, z0],
          [x1, y0, z1],
          [x0, y0, z1],
        ] as const),
      ],
    };
    for (const [name, corners] of Object.entries(faces)) {
      if (!no.includes(name)) {
        this.face(slot, corners);
      }
    }
  }

  private push(
    slot: Slot,
    corners: readonly Point[],
    n: Point,
    uv: readonly number[],
  ): void {
    let part = this.parts.get(slot);
    if (!part) {
      part = { places: [], normals: [], uvs: [], index: [] };
      this.parts.set(slot, part);
    }
    const first = part.places.length / 3;
    corners.forEach((p) => {
      part.places.push(...p);
      part.normals.push(...n);
    });
    part.uvs.push(...uv);
    for (let k = 1; k + 1 < corners.length; k++) {
      part.index.push(first, first + k, first + k + 1);
    }
  }

  done(): readonly KitPart[] {
    return [...this.parts].map(([slot, { places, normals, uvs, index }]) => ({
      ...{ slot, tints: null, count: places.length / 3 },
      narrow: uvs.every((u, i) => i % 2 === 1 || u < 1.001),
      places: new Float32Array(places),
      normals: new Float32Array(normals),
      uvs: new Float32Array(uvs),
      index: new Uint32Array(index),
    }));
  }
}

/** Un mètre de mur : un soubassement, deux rangs de matière, un bandeau et un couronnement */
function wall(corbel: boolean): readonly KitPart[] {
  const mold = new Mold();
  const [front, back] = [FACE, FACE - WALL.thick];
  const [foot, band, cap] = [0.45, 2.45, 2.68];
  mold.box("base", [0, -0.1, front], [1, foot, front + 0.05], "nweb");
  for (const y of [foot, foot + 1]) {
    mold.box("siding", [0, y, back], [1, y + 1, front], "nwetb");
  }
  mold.box("band", [0, band, front], [1, cap, front + 0.05], "nwet");
  mold.box("corner", [0, cap, back - 0.06], [1, WALL.high, front + 0.08], "we");
  for (const [low, high] of [
    [-0.1, 1.3],
    [1.3, cap],
  ] as const) {
    mold.box("siding", [0, low, back], [1, high, front], "swetb");
  }
  if (corbel) {
    const at = front + 0.05;
    mold.box("wood", [0.42, band - 0.16, front], [0.58, band, at + 0.1], "nt");
    mold.box("wood", [0.42, band, at], [0.58, band + 0.02, at + 0.1], "nbwe");
  }
  return mold.done();
}

/** Le pilier d'un coin ou d'un bout de mur : son milieu est à l'origine */
function pillar(): readonly KitPart[] {
  const mold = new Mold();
  const [r, foot, top] = [0.36, 0.55, WALL.high + 0.04];
  mold.box("base", [-r - 0.05, -0.1, -r - 0.05], [r + 0.05, foot, r + 0.05]);
  for (const [low, high] of [
    [foot, 1.75],
    [1.75, top],
  ] as const) {
    mold.box("siding", [-r, low, -r], [r, high, r], "tb");
  }
  mold.box(
    "corner",
    [-r - 0.08, top, -r - 0.08],
    [r + 0.08, top + 0.14, r + 0.08],
  );
  return mold.done();
}

/** Combien de côtés a un rocher, et ses couronnes : hauteur et largeur, en parts */
const SIDED = 8;
const RINGS = [
  [-0.06, 1.16],
  [0.34, 1.13],
  [0.86, 1.1],
  [0.97, 0.84],
] as const;

/**
 * Un rocher à facettes, qui remplit la boîte où il arrête les balles : son bord avant est
 * au nu du terrain. Chaque graine en donne un autre.
 */
function boulder(seed: number, wide: number, high: number): readonly KitPart[] {
  const mold = new Mold();
  const deep = ROCKS.thick;
  const [cx, cz] = [wide / 2, FACE - deep / 2];
  let n = 10;
  const rnd = () => chance(seed, n++);
  const lean = (rnd() - 0.5) * 0.3;
  const spin = rnd() * 0.5;
  const rings = RINGS.map(([up, out]) =>
    Array.from({ length: SIDED }, (_, k): Point => {
      // (un carré aux coins ronds : il touche ses voisins sans laisser de jour)
      const turn = ((k + spin + (rnd() - 0.5) * 0.35) / SIDED) * Math.PI * 2;
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const round = 1 / (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** 0.2;
      const r = round * out * (1 + (rnd() - 0.5) * 0.1);
      const y = high * up + (up > 0.3 && up < 0.9 ? (rnd() - 0.6) * 0.25 : 0);
      const z = cz - s * r * (deep / 2) + (up > 0.9 ? lean : 0);
      return [cx + c * r * (wide / 2), y, Math.min(z, FACE + 0.22)];
    }),
  );
  const slot = (...corners: readonly Point[]): Slot => {
    const [a, b, c] = corners as [Point, Point, Point];
    const face = cross(minus(b, a), minus(c, a));
    return face[1] / Math.hypot(...face) > 0.7 ? "roof" : "step";
  };
  const facet = (a: Point, b: Point, c: Point) =>
    mold.face(slot(a, b, c), [a, b, c], rnd());
  for (let i = 0; i + 1 < rings.length; i++) {
    for (let k = 0; k < SIDED; k++) {
      const next = (k + 1) % SIDED;
      const [a, b] = [rings[i]![k]!, rings[i]![next]!];
      const [c, d] = [rings[i + 1]![next]!, rings[i + 1]![k]!];
      // (une diagonale sur deux, dans l'autre sens)
      if ((i + k + seed) % 2) {
        facet(a, b, c);
        facet(a, c, d);
      } else {
        facet(a, b, d);
        facet(b, c, d);
      }
    }
  }
  const crest: Point = [cx + (rnd() - 0.5) * wide * 0.3, high, cz + lean];
  rings.at(-1)!.forEach((a, k, ring) => {
    facet(a, ring[(k + 1) % SIDED]!, crest);
  });
  // Un caillou à ses pieds, devant le joint avec le suivant
  // (il ne perce jamais le mur d'une salle posée tout contre)
  const [px, pz] = [wide * (0.75 + 0.4 * rnd()), FACE];
  const [r, h] = [0.2 + 0.22 * rnd(), 0.22 + 0.3 * rnd()];
  const base = Array.from({ length: 5 }, (_, k): Point => {
    const turn = ((k + rnd() * 0.6) / 5) * Math.PI * 2;
    return [px + Math.cos(turn) * r, -0.05, pz - Math.sin(turn) * r * 0.8];
  });
  const top: Point = [px + (rnd() - 0.5) * r, h, pz - 0.08];
  base.forEach((a, k) => facet(a, base[(k + 1) % 5]!, top));
  return mold.done();
}

/** Une falaise vue de profil : hauteur, recul vers le dehors, irrégularité, matière dessous */
interface Step {
  readonly y: number;
  readonly out: number;
  readonly rough: number;
  readonly slot: Slot;
  /** Une facette tous les deux mètres seulement */
  readonly wide?: true;
}
const BANK: readonly Step[] = [
  { y: 0.05, out: 0.12, rough: 0.2, slot: "high" },
  { y: -0.6, out: 0.02, rough: 0.3, slot: "high" },
  { y: -1.9, out: 0.2, rough: 0.5, slot: "low" },
  { y: -4.3, out: 0.3, rough: 0.7, slot: "low", wide: true },
  { y: -8, out: 0.8, rough: 0.9, slot: "skirt", wide: true },
  { y: -12.5, out: 1.1, rough: 1.2, slot: "skirt", wide: true },
  { y: -CLIFF, out: 2.4, rough: 1, slot: "skirt", wide: true },
];
/** Le bord d'un toit d'immeuble : une corniche. Sa façade est au lointain (render/horizon.ts) */
const CORNICE: readonly Step[] = [
  { y: 0.07, out: 0.3, rough: 0, slot: "corner" },
  { y: -0.55, out: 0.3, rough: 0, slot: "corner" },
  { y: -0.8, out: 0.02, rough: 0, slot: "skirt" },
  { y: -1.4, out: 0.02, rough: 0, slot: "skirt" },
];

/** Comment finit un tronçon de falaise : le bord continue, tourne, ou s'arrête droit */
type End = "on" | "turn" | "stop";

/**
 * Un tronçon du bord du vide : le sol y devient de la roche, puis tombe. `seed` compte les
 * mètres le long du côté, pour que deux tronçons voisins aient la même arête. `flush` :
 * un mètre où une salle touche le bord, point par point.
 */
function ledge(
  steps: readonly Step[],
  seed: number,
  long: number,
  [start, end]: readonly [End, End],
  flush: readonly boolean[],
): readonly KitPart[] {
  const mold = new Mold();
  const smooth = steps === CORNICE;
  const metres = Math.max(1, Math.round(long));
  const columns = Array.from({ length: metres + 1 }, (_, c) => {
    const first = c === 0 && start !== "on";
    const last = c === metres && end !== "on";
    const own = seed + c;
    const run = c === 0 ? 0 : c === metres ? long : long - metres + c;
    /** Où passe cette arête à cette hauteur ; à un coin, elle suit la diagonale */
    const at = (row: number): Point => {
      const { y, out, rough } = steps[row]!;
      // (contre un côté fermé, l'escarpement du lointain prend la suite)
      const stop = (first && start === "stop") || (last && end === "stop");
      if (stop && !smooth && !(flush[c] && y > -1)) {
        return [run, y, -scarpAt(y) - SILL];
      }
      const plain = first || last;
      const far = out + (plain ? rough / 2 : rough * chance(own, 20 + row));
      const turned =
        (first && start === "turn" ? -far : 0) +
        (last && end === "turn" ? far : 0);
      return [run + turned, y, FACE - far];
    };
    const inner = smooth
      ? 0.02
      : 0.2 + 0.4 * (first || last ? 0.5 : chance(own, 19));
    // (à un coin, le bord intérieur tourne aussi)
    const turned = (reach: number) =>
      (first && start === "turn" ? reach : 0) -
      (last && end === "turn" ? reach : 0);
    const lip = (back: number, y: number): Point => {
      const z = flush[c] ? FACE : inner - back;
      return [run + turned(z - FACE), y, z];
    };
    return { at, lip };
  });
  const rows = steps.map((step, row) =>
    columns.map(({ at }, c): Point => {
      const middle = step.wide && c > 0 && c < metres && c % 2 === 1;
      if (!middle || metres < 2) {
        return at(row);
      }
      // (entre deux grandes facettes, le point du milieu reste sur leur arête)
      const [a, b] = [columns[c - 1]!.at(row), columns[c + 1]!.at(row)];
      return [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2];
    }),
  );
  for (let c = 0; c < metres; c++) {
    const [a, b] = [columns[c]!, columns[c + 1]!];
    const [left, right] = [rows[0]![c]!, rows[0]![c + 1]!];
    const y = steps[0]!.y;
    const slip = chance(seed + c, 40);
    // (un biseau : la roche sort de terre sans jamais être au même niveau)
    mold.quad(
      ...(["floor", a.lip(0, -0.02), b.lip(0, -0.02)] as const),
      ...([b.lip(0.1, y), a.lip(0.1, y), slip] as const),
    );
    mold.quad("floor", a.lip(0.1, y), b.lip(0.1, y), right, left, slip);
  }
  for (let row = 0; row + 1 < rows.length; row++) {
    const wide = steps[row]!.wide && metres === 2;
    for (let c = 0; c < metres; c += wide ? 2 : 1) {
      const next = c + (wide ? 2 : 1);
      const [a, b] = [rows[row + 1]![c]!, rows[row + 1]![next]!];
      const [d, e] = [rows[row]![c]!, rows[row]![next]!];
      const slip = chance(seed + c, 50 + row);
      mold.quad(steps[row + 1]!.slot, b, a, d, e, slip);
    }
  }
  return mold.done();
}

const made = new Map<string, readonly KitPart[] | undefined>();

function make(name: string): readonly KitPart[] | undefined {
  const [kind, ...rest] = name.split(":") as [string, ...string[]];
  const [a = 0, b = 0, c = 0] = rest.map(Number);
  switch (kind) {
    case "mur-rive":
      return wall(true);
    case "mur-rive-nu":
      return wall(false);
    case "mur-rive-pilier":
      return pillar();
    case "rive-rocher":
      return boulder(a, b / 100, c / 100);
    case "rive-falaise":
    case "rive-corniche": {
      const [, , ends = "", flush = ""] = rest;
      const names = { o: "on", t: "turn", s: "stop" } as const;
      const [start, end] = [...ends].map((one) => names[one as "o"]);
      return ledge(
        ...([kind === "rive-falaise" ? BANK : CORNICE, a, b / 100] as const),
        ...([[start!, end!], [...flush].map((bit) => bit === "1")] as const),
      );
    }
    default:
      return undefined;
  }
}

/**
 * Une pièce du bord, d'après son nom : rien n'est dans le fichier du kit. Un rocher et un
 * bout de falaise portent leur graine et leurs mesures dans leur nom, et n'ont pas de
 * jumeau.
 */
export function rimParts(name: string): readonly KitPart[] | undefined {
  if (!made.has(name)) {
    if (made.size > 4000) {
      made.clear();
    }
    made.set(name, make(name));
  }
  return made.get(name);
}

/** Une pièce du kit, du bord d'un terrain, d'une clôture, ou une touffe d'herbe */
export const partsOf = (
  kit: Kit,
  piece: string,
): readonly KitPart[] | undefined =>
  kit.get(piece) ??
  grassParts(piece) ??
  fenceParts(kit, piece) ??
  rimParts(piece);

/** La même, dans la forme de l'univers de son habillage s'il a la sienne */
export const shapeOf = (
  kit: Kit,
  { piece, dress }: Pick<Placed, "piece" | "dress">,
): readonly KitPart[] | undefined =>
  (dress?.era && kit.get(`${dress.era}/${piece}`)) || partsOf(kit, piece);

const paints = (
  look: Dress["look"],
  own: Readonly<Partial<Record<Slot, Paint>>>,
): Dress => ({
  ...DRESSES["yard"]!,
  ...{ look, paints: { ...DRESSES["yard"]!.paints, ...own } },
});

/**
 * De quoi sont faits les bords, d'après l'horizon. Le mur : `base`, `siding`, `band`,
 * `corner` (son dessus) et `wood` (ses corbeaux). Un rocher : `step`, et `roof` pour ce qui
 * regarde le ciel. La falaise : `floor` pour son rebord, puis `high`, `low` et `skirt`.
 */
const RIM_DRESSES: Readonly<Record<Era, Dress>> = {
  town: paints("wall", {
    base: ["adobe", "#b98a66"],
    siding: ["adobe", "#f2d8b4"],
    band: ["adobe", "#c99a70"],
    corner: ["adobe", "#dcb088"],
    wood: ["dark", "#ffffff"],
    step: ["rock", "#f4d8bc"],
    roof: ["rock", "#ffe6c4"],
    floor: ["rock", "#ffdcb8"],
    high: ["rock", "#fff0dc"],
    low: ["rock", "#f6d8c2"],
    skirt: ["rock", "#dcb8a6"],
  }),
  castle: paints("stone", {
    base: ["field", "#9298a8"],
    siding: ["field", "#c4cad8"],
    band: ["stone", "#9aa2b4"],
    corner: ["trim", "#f2f6ff"],
    wood: ["stone", "#7c8496"],
    step: ["bone", "#868c9e"],
    roof: ["trim", "#eef4ff"],
    floor: ["trim", "#e2eaf8"],
    high: ["bone", "#a2a8ba"],
    low: ["bone", "#9097aa"],
    skirt: ["bone", "#7c8398"],
  }),
  tower: paints("wall", {
    base: ["trim", "#5c626c"],
    siding: ["plaster", "#a4a8ae"],
    band: ["trim", "#5c626c"],
    corner: ["trim", "#7c828c"],
    wood: ["iron", "#ffffff"],
    step: ["bone", "#8c8a88"],
    roof: ["bone", "#a4a29e"],
    floor: ["trim", "#8a9098"],
    high: ["trim", "#7c828c"],
    low: ["trim", "#6a707a"],
    skirt: ["trim", "#6a707a"],
  }),
  alley: paints("stone", {
    base: ["stone", "#8c8688"],
    siding: ["brick", "#d8b4a8"],
    band: ["limestone", "#b4aca0"],
    corner: ["limestone", "#cfc6b8"],
    wood: ["limestone", "#a49c92"],
    step: ["bone", "#7c7a7e"],
    roof: ["bone", "#94929a"],
    floor: ["stone", "#8e8a90"],
    high: ["brick", "#c0a298"],
    low: ["brick", "#b0958c"],
    skirt: ["brick", "#948280"],
  }),
  planet: paints("rock", {
    base: ["rock", "#a85c50"],
    siding: ["rock", "#e09078"],
    band: ["rust", "#d8a090"],
    corner: ["rock", "#f0a484"],
    wood: ["rust", "#a87868"],
    step: ["rock", "#e08870"],
    roof: ["rock", "#f8a888"],
    floor: ["rock", "#f0a080"],
    high: ["rock", "#f6a486"],
    low: ["rock", "#e2907a"],
    skirt: ["rock", "#c47c72"],
  }),
  manor: paints("stone", {
    base: ["field", "#7c8478"],
    siding: ["field", "#a8ae9e"],
    band: ["stone", "#8c9284"],
    corner: ["slate", "#d0d0dc"],
    wood: ["stone", "#767c70"],
    step: ["bone", "#7a8074"],
    roof: ["bone", "#728a4c"],
    floor: ["bone", "#7c8a5c"],
    high: ["bone", "#9a9e8c"],
    low: ["bone", "#888c80"],
    skirt: ["bone", "#70746e"],
  }),
};

/** Où est la carte, vue d'un côté : les nombres de caps.ts */
const TOWARD: Readonly<Record<Side, number>> = { n: 2, s: 1, w: 8, e: 4 };

/** Les pièces des bords, sauf la clôture ; `cut` : la vue de haut, où un mur se coupe */
export function rimPieces(
  lattice: Pick<Lattice, "plan" | "cell">,
  cut: boolean,
) {
  const { plan } = lattice;
  const { x, z, w, d } = plan.ground!;
  const dress = RIM_DRESSES[eraOf(plan)];
  const steep = sheer(horizonOf(plan));
  const homes = (plan.houses ?? []).map(houseRect);
  const placed: Placed[] = [];
  const put = (
    piece: string,
    { at, turn }: Flank,
    run: number,
    out = -SILL,
    more: Partial<Placed> = {},
  ) => {
    const [px, pz] = at(run, out);
    placed.push({ piece, x: px, y: 0, z: pz, turn, dress, ...more });
  };
  /** Le dessus d'un mur coupé descend avec la coupe */
  const lid = (
    ...[piece, flank, run, out, sides, [wide, deep]]: [
      ...[piece: string, flank: Flank, run: number, out: number, sides: number],
      ...[scale: readonly [wide: number, deep: number]],
    ]
  ) => {
    const scale = [wide, 1, deep === 1 ? wide : deep] as const;
    const y = WALL.high - 0.01;
    put(piece, flank, run, out, {
      ...{ y, scale, dress: RAW, sides: sides | DROP },
    });
  };
  /** Une salle ou un bâtiment touche le bord à ce mètre */
  const built = ({ at }: Flank, metre: number): boolean => {
    const [px, pz] = at(metre + 0.5, -0.5);
    const [i, j] = [Math.floor(px), Math.floor(pz)];
    const own = lattice.cell(0, i, j);
    return (
      (!!own && own.hall >= 0) ||
      homes.some((home) => inside({ x: i, z: j, w: 1, d: 1 }, home))
    );
  };
  for (const flank of flanksOf(plan, { x, z, w, d })) {
    const { side, rim, from, to, before, after, next } = flank;
    // De quel côté est la carte : vu d'ici, le mur se coupe comme celui d'une salle (caps.ts)
    const sides = cut ? TOWARD[side] : undefined;
    const post = (run: number, more = 0) => {
      const own = cut ? TOWARD[side] | more : undefined;
      const out = HALF + WALL.thick / 2;
      put("mur-rive-pilier", flank, run, out, { sides: own });
      if (own !== undefined) {
        lid("coupe-coin", flank, run, out, own, [0.72 / (2 * HALF), 1]);
      }
    };
    if (rim === "wall") {
      const count = Math.round(to - from);
      const scale = [(to - from) / count, 1, 1] as const;
      for (let k = 0; k < count; k++) {
        const name = k % 3 === 1 ? "mur-rive" : "mur-rive-nu";
        const shift = [k % 2, 0] as const;
        const run = from + k * scale[0];
        put(name, flank, run, -SILL, { scale, shift, sides });
        if (sides !== undefined) {
          const wide = [scale[0], WALL.thick / (2 * HALF)] as const;
          lid("coupe", flank, run, HALF + WALL.thick / 2, sides, wide);
        }
      }
      if (before === "void") {
        post(from + 0.41);
      }
      if (after === "void") {
        post(to - 0.41);
      }
    } else if (rim === "rocks") {
      for (const { at, wide, high, seed } of rocksOf(flank)) {
        const size = [wide, high].map((v) => Math.round(v * 100)).join(":");
        put(`rive-rocher:${seed}:${size}`, flank, at);
      }
    } else if (rim === "void") {
      const long = side === "n" || side === "s" ? w : d;
      const kind = steep ? "rive-corniche" : "rive-falaise";
      const flat = Array.from({ length: long }, (_, k) => built(flank, k));
      for (let k = 0; k < long; k += 2) {
        const last = k + 2 >= long;
        const [low, high] = [k === 0 ? from : k, last ? to : k + 2];
        const ends = [
          k > 0 ? "o" : before === "void" ? "t" : "s",
          !last ? "o" : after === "void" ? "t" : "s",
        ].join("");
        const points = Array.from(
          { length: last ? long - k + 1 : 3 },
          (_, n) => (flat[k + n - 1] || flat[k + n] ? 1 : 0),
        ).join("");
        const seed = 20_000 + 1000 * ["n", "s", "w", "e"].indexOf(side) + k;
        const size = Math.round((high - low) * 1000) / 10;
        put(`${kind}:${seed}:${size}:${ends}:${points}`, flank, low);
      }
    }
    // Le coin d'après, quand les deux côtés sont fermés
    if (rim !== "void" && after !== "void") {
      if (rim === "rocks" || after === "rocks") {
        const { seed, high } = cornerRock(side);
        const size = [ROCKS.thick * 100, Math.round(high * 100)].join(":");
        put(`rive-rocher:${seed}:${size}`, flank, to);
      } else if (rim === "wall" || after === "wall") {
        post(to + WALL.thick / 2, TOWARD[next]);
      }
    }
  }
  return placed;
}
