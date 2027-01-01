import { CAST, CASTS, type CastId } from "../sim/cast";
import { BODY } from "../sim/collide";
import type { Blueprint, Thing } from "./blueprint";
import type { ObjectSpec } from "./objects";
import type { Box, Shape } from "./shapes";

/** Un figurant est un objet de la carte comme un autre : « vie/poule », « vie/lucienne » */
const LIFE = "vie/";
/** Pas plus par carte : ils bougent tous, et une personne pèse autant qu'un salon */
export const MOST_PEOPLE = 8;
export const MOST_BEASTS = 24;

/** Une bête : son nom, sa boîte et son poids, dans src/assets/kit/vie.glb (design/kit/vie.py) */
const WILD = {
  poule: ["Poule blanche", [-0.14, 0, -0.26, 0.14, 0.52, 0.33], 258],
  corbeau: ["Corbeau", [-0.09, 0, -0.14, 0.09, 0.34, 0.14], 248],
  pigeon: ["Pigeon gris", [-0.11, -0.01, -0.23, 0.11, 0.32, 0.22], 208],
  chat: ["Chat", [-0.17, -0.01, -0.43, 0.17, 0.58, 0.18], 420],
  chien: ["Chien couché", [-0.28, 0, -0.27, 0.37, 0.24, 0.34], 194],
  rat: ["Rat", [-0.06, 0, -0.31, 0.06, 0.13, 0.15], 90],
} as const satisfies Record<string, readonly [string, Box, number]>;
export type BeastId = keyof typeof WILD;
export const BEASTS = Object.keys(WILD) as readonly BeastId[];

/**
 * Les gens : ceux de la troupe qu'on a dès le début, sans les morts-vivants
 * (game/crowd.spec.ts y veille). Leur hauteur (m) et leur poids, comme dans leur fichier.
 */
const TROUPE: Readonly<Partial<Record<CastId, readonly [number, number]>>> = {
  ...{ grok: [1.93, 5130], nefret: [1.93, 4774], tibere: [2.14, 4576] },
  ...{ sigrun: [2.04, 5902], gontran: [2.23, 5678], melisande: [1.9, 5162] },
  ...{ malo: [2.09, 5222], rascasse: [2.03, 8198], alba: [1.93, 9528] },
  ...{ margot: [2, 5480], rosa: [1.93, 9268], anselme: [2.01, 5460] },
  ...{ ophelia: [2.03, 7246], cowboy: [1.99, 4230], ada: [2.04, 5664] },
  ...{ otto: [1.99, 5548], vinnie: [1.99, 4126], marlow: [2, 6455] },
  ...{ dahlia: [2.07, 8165], donato: [1.95, 6875], lucienne: [1.89, 5254] },
  ...{ eddie: [2.06, 4362], sunny: [1.98, 6448], johnny: [1.99, 5042] },
  ...{ katya: [2.01, 5936], bruno: [1.92, 7119], victoria: [1.91, 7973] },
  ...{ kevin: [1.94, 6461], lenny: [2.01, 6938], hana: [1.69, 6496] },
  ...{ monica: [1.89, 9543], nyx: [1.9, 5838], rouille: [2.09, 5867] },
  ...{ grabuge: [1.99, 9529], xzirr: [2.16, 5140], vrac: [2.13, 6864] },
  ...{ broutille: [1.83, 8218] },
  ...{ reiko: [2.02, 6341], ponpon: [2.02, 5112] },
  ...{ kenji: [1.95, 6827], mika: [1.87, 7427] },
  ...{ personne: [1.93, 6816], pepin: [1.68, 4176] },
  ...{ glouglou: [1.79, 6086], etirette: [2, 8499] },
};
export const PEOPLE: readonly CastId[] = CASTS.filter((id) => TROUPE[id]);
/** Un nom trop long pour une vignette */
const SHORT: Readonly<Partial<Record<CastId, string>>> = {
  ...{ margot: "Margot", johnny: "Johnny", grabuge: "Grabuge", vrac: "Vrac" },
  ...{ personne: "Personne", glouglou: "Glouglou", etirette: "Étirette" },
  ...{ kenji: "Kenji", mika: "Mika" },
};

/** Ce qu'une personne occupe au sol : on ne passe pas à travers (m, depuis son milieu) */
const GIRTH = 0.25;
/** Ses bras dépassent un peu (m) */
const ELBOW = 0.32;

/** De quoi les poser, les bêtes d'abord ; rangés avec les autres objets (objects.ts) */
export const EXTRAS: readonly ObjectSpec[] = [
  ...BEASTS.map((id): ObjectSpec => {
    const [name, box, triangles] = WILD[id];
    // (sur un meuble s'il y en a un sous le doigt, par terre sinon)
    const more = { family: "extras", hold: "top" } as const;
    return { id: LIFE + id, name, ...more, box, triangles };
  }),
  ...PEOPLE.map((id): ObjectSpec => {
    const [tall, triangles] = TROUPE[id]!;
    return {
      ...{ id: LIFE + id, name: SHORT[id] ?? CAST[id].name },
      ...{ family: "extras", hold: "floor", triangles },
      box: [-ELBOW, 0, -ELBOW, ELBOW, tall, ELBOW],
    };
  }),
];

/** Les gens arrêtent les corps, mais ni les balles ni les regards, comme des barreaux */
export const BODIES: Readonly<Record<string, Shape>> = Object.fromEntries(
  PEOPLE.map((id) => {
    const tall = Math.min(BODY.height, TROUPE[id]![0]);
    const hull: Box = [-GIRTH, 0, -GIRTH, GIRTH, tall, GIRTH];
    return [LIFE + id, { hull, boxes: [] }];
  }),
);

export type ExtraIs =
  | { readonly kind: "beast"; readonly id: BeastId }
  | { readonly kind: "person"; readonly id: CastId };

const known = new Map<string, ExtraIs>([
  ...BEASTS.map((id) => [LIFE + id, { kind: "beast", id }] as const),
  ...PEOPLE.map((id) => [LIFE + id, { kind: "person", id }] as const),
]);

/** Quel figurant est cette pièce ; nul : un objet ordinaire */
export const extraIn = (piece: string): ExtraIs | null =>
  known.get(piece) ?? null;
export const isExtra = ({ piece }: Pick<Thing, "piece">): boolean =>
  known.has(piece);

const MOST = { person: MOST_PEOPLE, beast: MOST_BEASTS } as const;

/** Il y en a déjà assez de cette sorte ; `own` : le rang de celui qu'il remplace */
export function crowded(
  things: readonly Thing[],
  piece: string,
  own = -1,
): boolean {
  const kind = extraIn(piece)?.kind;
  if (!kind) {
    return false;
  }
  const same = things.filter(
    (one, at) => at !== own && extraIn(one.piece)?.kind === kind,
  );
  return same.length >= MOST[kind];
}

/** Sans ceux qui sont de trop : les premiers restent ; la même liste s'il n'y en a pas */
export function thinned(things: readonly Thing[]): readonly Thing[] {
  const count = { person: 0, beast: 0 };
  const kept = things.filter(({ piece }) => {
    const kind = extraIn(piece)?.kind;
    return !kind || ++count[kind] <= MOST[kind];
  });
  return kept.length < things.length ? kept : things;
}

/** Leur poids, en triangles : ils ne sont pas soudés à la carte (model.ts) */
export const weightOf = ({ things = [] }: Blueprint): number =>
  EXTRAS.reduce(
    (sum, { id, triangles }) =>
      sum + triangles * things.filter(({ piece }) => piece === id).length,
    0,
  );
