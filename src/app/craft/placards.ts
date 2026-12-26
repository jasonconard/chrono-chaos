import { type Blueprint, STOREY, type Thing } from "./blueprint";

/** Combien de caractères, de lignes, et de pancartes écrites par carte */
export const LONGEST_TEXT = 40;
export const MOST_LINES = 3;
export const MOST_PLACARDS = 24;

/** L'encre et l'écriture : au pinceau dans l'Ouest, à la machine dans la tour */
export type Hand = "town" | "tower";

/** La place où l'on écrit sur une pancarte, autour de son origine (m) */
export interface Face {
  readonly w: number;
  readonly h: number;
  /** Son milieu : à cette hauteur, et si loin devant */
  readonly y: number;
  readonly z: number;
  /** Se lit des deux côtés */
  readonly both: boolean;
  readonly hand: Hand;
}

/** Les pancartes vierges des kits, aux mesures de design/kit/pancartes.py */
export const PLACARDS: Readonly<Record<string, Face>> = {
  pancarte: { w: 1.04, h: 0.4, y: 1.29, z: 0.081, both: true, hand: "town" },
  plaque: { w: 1.12, h: 0.44, y: 0, z: 0.051, both: false, hand: "town" },
  "tower/pancarte": {
    ...{ w: 1.04, h: 0.46, y: 1.27, z: 0.051 },
    ...{ both: true, hand: "tower" },
  },
  "tower/plaque": {
    ...{ w: 1.1, h: 0.44, y: -0.01, z: 0.046 },
    ...{ both: false, hand: "tower" },
  },
};
export const isPlacard = ({ piece }: Pick<Thing, "piece">): boolean =>
  Object.hasOwn(PLACARDS, piece);

/** Ce qu'on garde d'un texte tapé, ou reçu : une ligne, pas trop longue */
export function cleanText(typed: unknown): string {
  const text = typeof typed === "string" ? typed : "";
  const line = text.replace(/[\p{Cc}\s]+/gu, " ").trim();
  return [...line].slice(0, LONGEST_TEXT).join("").trim();
}

/** Écrit sur cet objet, ou l'efface ; la même carte si rien ne change */
export function withText(
  plan: Blueprint,
  at: number,
  typed: string,
): Blueprint {
  const thing = plan.things?.[at];
  const text = cleanText(typed);
  if (!thing || !isPlacard(thing) || text === (thing.text ?? "")) {
    return plan;
  }
  const next: { -readonly [key in keyof Thing]: Thing[key] } = { ...thing };
  if (text) {
    next.text = text;
  } else {
    delete next.text;
  }
  return {
    ...plan,
    things: plan.things!.map((one, k) => (k === at ? next : one)),
  };
}

/** Une pancarte écrite : le milieu de sa face, et vers où elle regarde */
export interface Placard extends Pick<Face, "w" | "h" | "both" | "hand"> {
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** 0 : vers le sud (rad) */
  readonly yaw: number;
  /** Du milieu de l'objet à sa face (m) : l'autre côté est à autant derrière */
  readonly deep: number;
  /** Les côtés du mur coupé qui la porte, sur la maquette (caps.ts) */
  readonly sides?: number;
}

/** `cut` : sur la maquette, les côtés du mur coupé pour chaque objet qu'elle montre */
export const placardsIn = (
  things: readonly Thing[],
  [dx, dz]: readonly [number, number],
  cut?: ReadonlyMap<Thing, number>,
): readonly Placard[] =>
  things
    .filter(
      (thing) => thing.text && isPlacard(thing) && (!cut || cut.has(thing)),
    )
    .slice(0, MOST_PLACARDS)
    .map((thing) => {
      const { piece, text, x, z } = thing;
      const { y = 0, level = 0, turn = 0, scale = 1 } = thing;
      const sides = cut?.get(thing);
      const { w, h, both, hand, ...face } = PLACARDS[piece]!;
      const yaw = (turn * Math.PI) / 180;
      const deep = face.z * scale;
      return {
        ...{ text: text!, both, hand, yaw, deep },
        ...{ w: w * scale, h: h * scale },
        x: x + dx + Math.sin(yaw) * deep,
        y: level * STOREY + y + face.y * scale,
        z: z + dz + Math.cos(yaw) * deep,
        ...(sides ? { sides } : {}),
      };
    });

/** Les façons de ranger ces mots sur autant de lignes, sans en changer l'ordre */
function* splits(
  words: readonly string[],
  lines: number,
): Generator<readonly string[]> {
  if (lines === 1) {
    yield [words.join(" ")];
    return;
  }
  for (let k = 1; k <= words.length - lines + 1; k++) {
    for (const rest of splits(words.slice(k), lines - 1)) {
      yield [words.slice(0, k).join(" "), ...rest];
    }
  }
}

/**
 * Coupe un texte pour l'écrire le plus gros possible dans ce cadre ; `wide` : la largeur
 * d'une ligne dont les lettres font 1 de haut. Nul s'il n'y a rien à écrire
 */
export function fitText(
  text: string,
  wide: (line: string) => number,
  w: number,
  h: number,
): { readonly lines: readonly string[]; readonly size: number } | null {
  const words = text.split(" ").filter(Boolean);
  let best: { lines: readonly string[]; size: number } | null = null;
  let least = 0;
  for (let n = 1; n <= Math.min(MOST_LINES, words.length); n++) {
    for (const lines of splits(words, n)) {
      const longs = lines.map(wide);
      const size = Math.min(h / n, w / Math.max(...longs));
      // (à taille égale, des lignes de longueurs voisines, et pas de « à » en bout de ligne)
      const uneven = lines.reduce(
        (sum, line, k) =>
          sum + longs[k]! ** 2 + (k < n - 1 && / .{1,2}$/u.test(line) ? 4 : 0),
        0,
      );
      const same = !!best && Math.abs(size - best.size) < size * 0.01;
      if (!best || (same ? uneven < least : size > best.size)) {
        best = { lines, size };
        least = uneven;
      }
    }
  }
  return best;
}
