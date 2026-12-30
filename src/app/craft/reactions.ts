import { type Blueprint, STOREY, type Thing } from "./blueprint";
import { shiftOf } from "./build-room";
import { Lattice } from "./lattice";
import { type Box, SHAPES } from "./shapes";
import { spin } from "./thing-box";

/**
 * Ce qu'une balle déclenche dans un objet : un écran éclate et reste noir, une fontaine
 * fuit, une photocopieuse crache ses feuilles, une armure perd ses boulons. Rien n'en change le jeu,
 * et rien ne passe par le réseau : chaque appareil le joue pour lui.
 */
export type ReactionKind =
  | ("screen" | "leak" | "sheets" | "ring")
  /** Au château : des boulons, des plumes, des bulles, et un fantôme qui s'envole */
  | ("clang" | "cluck" | "brew" | "ghost")
  /** À la villa : des rouages, des notes de musique, des bulles de savon, des feuilles */
  | ("chime" | "chord" | "quack" | "leaves")
  /** Dans la ruelle : des pièces, des bulles, un roulement, des arêtes, un chat, un pigeon */
  | ("coins" | "suds" | "drum" | "trash" | "meow" | "coo")
  /** Sur la planète : du sable, du plasma, des œufs, des spores, une radio qui grésille */
  | ("sand" | "goo" | "gloop" | "spores" | "static")
  /** À Tokyo : une peluche, une canette, des pixels, et un taxi vexé */
  | ("plush" | "cans" | "arcade" | "honk");

interface Trait {
  readonly kind: ReactionKind;
  /** L'endroit qui réagit, dans le repère de l'objet ; sans lui, tout ce qui arrête les balles */
  readonly box?: Box;
}
export type Traits = Readonly<Record<string, readonly Trait[]>>;

/** Un ordinateur : l'image et le tube derrière, qu'on le touche de face ou de dos */
const TUBE: Trait = {
  kind: "screen",
  box: [-0.16, 0.17, -0.2, 0.16, 0.44, 0.163],
};

/** Un écran plat au mur : large, haut, et d'une certaine épaisseur (m) */
const flat = (wide: number, high: number, thick: number): readonly Trait[] => [
  { kind: "screen", box: [-wide / 2, 0, 0, wide / 2, high, thick] },
];

/** Les objets qui réagissent ; les endroits sont ceux de leur modèle (reactions.spec.ts) */
export const REACTIONS: Traits = {
  "tower/ecran-karaoke": [
    { kind: "screen", box: [-0.85, 0, 0, 0.85, 0.97, 0.128] },
  ],
  "tower/ordinateur": [TUBE],
  "tower/ordinateur-panne": [TUBE],
  "tower/telephone": [
    { kind: "ring", box: [-0.12, 0, -0.11, 0.12, 0.1, 0.11] },
  ],
  "tower/bureau-patron": [
    { kind: "ring", box: [0.7, 0.85, 0.1, 1.05, 0.9, 0.35] },
  ],
  "tower/fontaine-eau": [{ kind: "leak" }],
  "tower/photocopieuse": [{ kind: "sheets" }],
  "castle/armure-calecon": [{ kind: "clang" }],
  "castle/trophee-poule": [
    { kind: "cluck", box: [-0.34, -0.4, 0, 0.34, 0.4, 0.52] },
  ],
  "castle/oie": [{ kind: "cluck", box: [-0.3, 0, -0.23, 0.565, 1.04, 0.23] }],
  "castle/fantome": [
    { kind: "ghost", box: [-0.32, 0.23, -0.004, 0.32, 1.78, 0.25] },
  ],
  "castle/chaudron": [{ kind: "brew" }],
  "manor/television": [
    { kind: "screen", box: [-0.4, 0.47, 0.343, 0.19, 0.92, 0.343] },
  ],
  // Son petit écran, et tout le reste qui crache ses fiches
  "manor/ordinateur": [
    { kind: "screen", box: [-0.173, 1.68, 0.298, 0.173, 1.94, 0.298] },
    { kind: "sheets", box: [-1.44, 0, -0.301, 1.44, 2.1, 0.28] },
  ],
  "manor/horloge-parquet": [{ kind: "chime" }],
  "manor/grande-horloge": [{ kind: "chime" }],
  "manor/pendule": [
    { kind: "chime", box: [-0.855, -0.834, 0, 0.855, 0.834, 0.056] },
  ],
  "manor/coucou": [{ kind: "chime", box: [-0.24, -0.85, 0, 0.24, 0.3, 0.271] }],
  "manor/piano": [{ kind: "chord" }],
  "manor/harpe": [{ kind: "chord" }],
  "manor/canard": [{ kind: "quack" }],
  "manor/armure": [{ kind: "clang" }],
  "manor/cuves": [{ kind: "brew" }],
  "manor/plante-carnivore": [{ kind: "leaves" }],
  "manor/plante-geante": [{ kind: "leaves" }],
  "alley/bouche-incendie": [{ kind: "leak" }],
  "alley/chateau-eau": [{ kind: "leak" }],
  "alley/cabine": [{ kind: "ring" }],
  "alley/machine-sous": [{ kind: "coins" }],
  "alley/classeurs": [{ kind: "sheets" }],
  // Son comptoir, puis ses revues
  "alley/kiosque": [
    { kind: "sheets", box: [-1.16, 0, -0.75, 1.16, 1.1, 0.62] },
    { kind: "sheets", box: [-1, 0.95, -0.2, 1, 2.17, -0.12] },
  ],
  "alley/boites-lettres": [
    { kind: "sheets", box: [-0.88, 1.1, 0, 0.88, 1.5, 0.302] },
  ],
  "alley/cuve-lessive": [{ kind: "suds" }],
  "alley/baignoire": [{ kind: "suds" }],
  "alley/piano": [{ kind: "chord" }],
  "alley/contrebasse": [{ kind: "chord" }],
  "alley/batterie": [{ kind: "drum" }],
  "alley/poubelles": [{ kind: "trash" }],
  "alley/caisse-poisson": [{ kind: "trash" }],
  "alley/chat": [{ kind: "meow" }],
  "alley/pigeon": [
    { kind: "coo", box: [-0.092, 0, -0.2, 0.092, 0.226, 0.187] },
  ],
  "alley/horloge-parquet": [{ kind: "chime" }],
  "alley/horloge": [{ kind: "chime" }],
  "planet/distributeur": [{ kind: "sand" }],
  "planet/chateaux": [{ kind: "sand" }],
  "planet/carte-sable": [{ kind: "sand" }],
  "planet/citerne": [{ kind: "leak" }],
  "planet/ecran-alien": [
    { kind: "goo", box: [-1.165, -0.12, -0.02, 1.165, 1.57, 0.08] },
  ],
  "planet/reacteur": [{ kind: "goo" }],
  "planet/console-alien": [{ kind: "goo" }],
  "planet/oeuf": [{ kind: "gloop" }],
  "planet/cocon": [{ kind: "gloop" }],
  "planet/parasol": [{ kind: "spores" }],
  "planet/petit-parasol": [
    { kind: "spores", box: [-0.3, -0.04, -0.39, 0.28, 0.34, 0.34] },
  ],
  "planet/radio": [{ kind: "static" }],
  "planet/generateur": [{ kind: "clang" }],
  "planet/fut": [{ kind: "clang" }],
  "karaoke/pinces": [{ kind: "plush" }],
  "karaoke/gacha": [{ kind: "plush" }],
  "karaoke/bornes": [{ kind: "arcade" }],
  "karaoke/danse": [{ kind: "arcade" }],
  "karaoke/ecran-danse": [{ kind: "arcade" }],
  "karaoke/tambour": [{ kind: "drum" }],
  "karaoke/platines": [{ kind: "chord" }],
  "karaoke/distributeurs": [{ kind: "cans" }],
  "karaoke/frigos": [{ kind: "cans" }],
  "karaoke/caisse": [{ kind: "coins" }],
  "karaoke/taxi": [{ kind: "honk" }],
  "karaoke/chat": [
    { kind: "meow", box: [-0.165, -0.005, -0.372, 0.165, 0.55, 0.165] },
  ],
  "karaoke/tele": [
    { kind: "screen", box: [-0.81, 0.64, 0.064, 0.81, 1.58, 0.064] },
  ],
  "karaoke/paroles": flat(1.5, 0.86, 0.08),
  "karaoke/paroles-rouges": flat(1.5, 0.86, 0.08),
  "karaoke/ecran-eau": flat(3.2, 1.42, 0.16),
  "karaoke/ecran-chanson": flat(3.2, 1.42, 0.16),
  "karaoke/ecran-soldes": flat(3.2, 1.42, 0.16),
  "karaoke/ecran-metro": flat(3.2, 1.42, 0.16),
  "karaoke/horloge": [{ kind: "chime", box: [-0.24, 0, 0, 0.24, 0.48, 0.06] }],
  "karaoke/kiosque": [{ kind: "sheets" }],
  "karaoke/revues": [{ kind: "sheets" }],
  "karaoke/mangas": [{ kind: "sheets" }],
  "karaoke/citerne": [{ kind: "leak" }],
  "karaoke/bassin": [{ kind: "suds" }],
  "karaoke/baquet": [{ kind: "suds", box: [-0.19, 0, -0.2, 0.2, 0.2, 0.2] }],
  "karaoke/poubelles": [{ kind: "trash" }],
  "karaoke/plante": [{ kind: "leaves" }],
  "karaoke/bambou": [{ kind: "leaves" }],
};

type Point = { readonly x: number; readonly y: number; readonly z: number };

/** Un endroit qui réagit, à sa place dans l'arène */
export interface Reactive extends Point {
  readonly kind: ReactionKind;
  /** Degrés, dans le sens de `Thing.turn` */
  readonly turn: number;
  readonly scale: number;
  /** Dans le repère de l'objet */
  readonly boxes: readonly Box[];
}

/** Où une balle entre dans l'un d'eux : son rang, et le point */
export interface Touch extends Point {
  readonly at: number;
}

/** Tous ceux d'un plan ; `shift` : de la grille à l'arène (shiftOf, build-room.ts) */
export function reactiveIn(
  { things = [] }: Blueprint,
  [dx, dz]: readonly [number, number],
  traits: Traits = REACTIONS,
): Reactive[] {
  const place = (thing: Thing, { kind, box }: Trait): Reactive => {
    const { x, z, y = 0, level = 0, turn = 0, scale = 1 } = thing;
    return {
      ...{ kind, x: x + dx, y: level * STOREY + y, z: z + dz, turn, scale },
      boxes: box ? [box] : (SHAPES[thing.piece]?.boxes ?? []),
    };
  };
  return things.flatMap((thing) =>
    (traits[thing.piece] ?? []).map((trait) => place(thing, trait)),
  );
}

/** Ceux d'une carte ouverte pour y jouer, à leur place */
export const reactionsOf = (plan: Blueprint): Reactive[] =>
  plan.things?.some(({ piece }) => REACTIONS[piece])
    ? reactiveIn(plan, shiftOf(new Lattice(plan)))
    : [];

/** Ce point de l'arène, vu de l'objet */
export function within(one: Reactive, { x, y, z }: Point) {
  const [ax, az] = spin(x - one.x, z - one.z, -one.turn);
  return [ax / one.scale, (y - one.y) / one.scale, az / one.scale] as const;
}

/** Un point de l'objet, dans l'arène */
export function outOf(
  { x, y, z, turn, scale }: Reactive,
  [ax, ay, az]: readonly [number, number, number],
): Point {
  const [dx, dz] = spin(ax * scale, az * scale, turn);
  return { x: x + dx, y: y + ay * scale, z: z + dz };
}

/** Un impact à la surface compte, même d'un cheveu dehors (m) */
const SKIN = 0.03;

type Spot = readonly [number, number, number];

/** À quelle part du trajet il entre dans cette boîte, de 0 à 1 ; `Infinity` : jamais */
function entry(from: Spot, to: Spot, box: Box): number {
  let [start, end] = [0, 1];
  for (let k = 0; k < 3; k++) {
    const [low, high] = [box[k]! - SKIN, box[k + 3]! + SKIN];
    const way = to[k]! - from[k]!;
    if (Math.abs(way) < 1e-9) {
      if (from[k]! < low || from[k]! > high) {
        return Infinity;
      }
      continue;
    }
    const [a, b] = [(low - from[k]!) / way, (high - from[k]!) / way];
    start = Math.max(start, Math.min(a, b));
    end = Math.min(end, Math.max(a, b));
  }
  return start <= end ? start : Infinity;
}

/**
 * Le premier endroit qu'un tir rencontre, de `from` à l'impact `to` ; nul s'il n'y en a pas.
 * Un écran au mur se traverse : l'impact est derrière lui. Sans `from` (une flèche), seul
 * compte l'impact.
 */
export function touched(
  all: readonly Reactive[],
  from: Point | null,
  to: Point,
): Touch | null {
  const start = from ?? to;
  let [at, soon] = [-1, Infinity];
  all.forEach((one, i) => {
    const [a, b] = [within(one, start), within(one, to)];
    for (const box of one.boxes) {
      const t = entry(a, b, box);
      if (t < soon) {
        [at, soon] = [i, t];
      }
    }
  });
  if (at < 0) {
    return null;
  }
  const mix = (a: number, b: number) => a + (b - a) * soon;
  return {
    ...{ at, x: mix(start.x, to.x) },
    ...{ y: mix(start.y, to.y), z: mix(start.z, to.z) },
  };
}
