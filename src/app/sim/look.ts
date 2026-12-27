import type { CastId, Undead } from "./cast";
import { GAITS, type GaitId } from "./gait";

interface BodyKind {
  readonly name: string;
  /** Qui prête sa voix, et son corps si les pièces manquent */
  readonly cast: CastId;
  /** Le dossier de ses pièces : un costaud s'habille comme les autres, son corps les élargit */
  readonly parts: "femme" | "homme";
  /** Sa carrure, en crans ; les jauges du joueur s'y ajoutent */
  readonly build: Shape;
  /** De combien tout s'élargit et s'épaissit, tête et mains comprises */
  readonly broad: readonly [wide: number, deep: number];
}

/** Les corps à habiller */
export const BODIES = {
  femme: {
    ...{ name: "Femme", cast: "victoria", parts: "femme" },
    ...{ build: {}, broad: [1, 1] },
  },
  homme: {
    ...{ name: "Homme", cast: "bruno", parts: "homme" },
    ...{ build: {}, broad: [1, 1] },
  },
  costaude: {
    ...{ name: "Costaude", cast: "sigrun", parts: "femme" },
    build: {
      ...{ taille: -3, corpulence: 2, epaules: 6, bras: 7 },
      ...{ ventre: 1, cuisses: 3, mollets: 4 },
    },
    broad: [1.12, 1.07],
  },
  costaud: {
    ...{ name: "Costaud", cast: "grok", parts: "homme" },
    build: {
      ...{ taille: -3, corpulence: 2, epaules: 8, bras: 8, poitrine: 3 },
      ...{ ventre: 1, cuisses: 3, mollets: 4 },
    },
    broad: [1.12, 1.07],
  },
} as const satisfies Record<string, BodyKind>;
export type BodyId = keyof typeof BODIES;
export const BODY_IDS = Object.keys(BODIES) as readonly BodyId[];

/** Les traits d'un visage : ils se posent sur sa forme (« visage »), tous sur toutes */
export const FEATURES = [
  ...["yeux", "sourcils", "nez", "bouche"],
] as readonly Feature[];
export type Feature = "yeux" | "sourcils" | "nez" | "bouche";

export const SLOTS = [
  ...["visage", ...FEATURES, "barbe", "coiffure", "chapeau"],
  ...["haut", "bas", "tenue", "jambes", "chaussures"],
] as readonly Slot[];
export type Slot =
  | ("visage" | Feature | "barbe" | "coiffure" | "chapeau")
  | ("haut" | "bas" | "tenue" | "jambes" | "chaussures");

/** Ce qu'on peut ne pas porter */
export const isOptional = (slot: Slot): boolean =>
  slot === "chapeau" || slot === "barbe" || slot === "tenue";

/** Les couleurs du corps, communes à toutes les pièces */
export const TINTS = [
  ...["peau", "cheveux", "iris", "levres", "paupieres"],
] as readonly Tint[];
export type Tint = "peau" | "cheveux" | "iris" | "levres" | "paupieres";

/** Sa façon de se tenir et son air habituel, dans les menus ; les premiers sont l'ordinaire */
export const POSES = [
  ...(["detendue", "fiere", "bagarreuse"] as const),
  ...(["timide", "heroique", "nonchalante"] as const),
] as const;
export type Pose = (typeof POSES)[number];
export const MOODS = [
  ...(["neutre", "joie", "colere"] as const),
  ...(["surprise", "clin", "moue"] as const),
] as const;
export type Mood = (typeof MOODS)[number];

/** Les jauges de la silhouette, de -NOTCH à NOTCH ; zéro : le corps tel quel */
export const MEASURES = [
  ...(["taille", "corpulence", "tete", "epaules", "poitrine"] as const),
  ...(["ventre", "hanches", "bras", "cuisses", "mollets"] as const),
] as const;
export type Measure = (typeof MEASURES)[number];
export const NOTCH = 5;
export type Shape = Readonly<Partial<Record<Measure, number>>>;

/** Sa taille, en part de celle de son corps : les zones à toucher la suivent */
export const sizeOf = (shape?: Shape): number =>
  1 + ((shape?.taille ?? 0) / NOTCH) * 0.08;

/** Sa silhouette entière : la carrure de son corps, et ses jauges */
export function figureOf({ body, shape }: Pick<Look, "body" | "shape">): Shape {
  const whole: Partial<Record<Measure, number>> = { ...BODIES[body].build };
  for (const measure of MEASURES) {
    if (shape?.[measure]) {
      whole[measure] = (whole[measure] ?? 0) + shape[measure];
    }
  }
  return whole;
}

/** « #rrvvbb » */
export type Hex = string;

/** L'apparence d'un personnage créé : elle s'enregistre, et s'enverra en ligne */
export interface Look {
  readonly body: BodyId;
  /** Le nom de chaque pièce ; le chapeau, la barbe et la tenue complète peuvent manquer */
  readonly pieces: Readonly<Partial<Record<Slot, string>>>;
  readonly colors: Readonly<Record<Tint, Hex>>;
  /** Les deux tissus de chaque pièce ; sans eux, ceux de sa fiche */
  readonly fabrics: Readonly<Partial<Record<Slot, readonly [Hex, Hex]>>>;
  readonly pose?: Pose;
  readonly mood?: Mood;
  /** Sa façon de courir ; absente : la course ordinaire */
  readonly gait?: GaitId;
  /** Sans les jauges à zéro ; absente : le corps tel quel */
  readonly shape?: Shape;
}

/** Ce qui distingue un personnage créé d'un personnage de la troupe */
export interface Custom {
  readonly id: string;
  /** À qui il emprunte ses cris */
  readonly voice: CastId;
  readonly look: Look;
}

/** Les pièces qui font un mort-vivant, sur les deux corps */
export const GRAVE: Readonly<Record<string, Undead>> = {
  "visage-recousu": "zombie",
  "yeux-vides": "zombie",
  "yeux-depareilles": "zombie",
  "bouche-travers": "zombie",
  "bouche-cousue": "zombie",
  "haut-lambeaux": "zombie",
  "bas-lambeaux": "zombie",
  "haut-bras-mutant": "mutant",
  "haut-champignons": "mutant",
};

/** Mort-vivant ou non : ses pièces le disent, pas la couleur de sa peau */
export function undeadOf({ pieces }: Look): Undead | null {
  // (une tenue complète remplace le haut et le bas)
  const seen = SLOTS.filter(
    (slot) => !pieces.tenue || (slot !== "haut" && slot !== "bas"),
  );
  const kinds = seen.map((slot) => GRAVE[pieces[slot] ?? ""]);
  return kinds.find((kind) => kind === "mutant") ?? kinds.find(Boolean) ?? null;
}

/** (ce nom devient une adresse de fichier) */
const PIECE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const COLOR = /^#[0-9a-f]{6}$/i;

const isPiece = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 40 && PIECE.test(value);
export const isHex = (value: unknown): value is Hex =>
  typeof value === "string" && COLOR.test(value);

/** Une apparence venue d'ailleurs, vérifiée ; nulle si elle ne tient pas debout */
export function readLook(value: unknown): Look | null {
  const { body, pieces, colors, fabrics, shape, ...manner } = (value ?? {}) as {
    [key in keyof Look]?: Record<string, unknown> | string;
  };
  const figure = readShape(shape);
  const pose = POSES.find((one) => one === manner.pose);
  const mood = MOODS.find((one) => one === manner.mood);
  const gait = GAITS.find((one) => one === manner.gait);
  const known = BODY_IDS.find((id) => id === body);
  if (!known) {
    return null;
  }
  const chosen = withLegs(withFeatures(pieces));
  const worn: Partial<Record<Slot, string>> = {};
  const dyed: Partial<Record<Slot, readonly [Hex, Hex]>> = {};
  for (const slot of SLOTS) {
    const piece = at(chosen, slot);
    if (isPiece(piece)) {
      worn[slot] = piece;
    } else if (!isOptional(slot) || piece !== undefined) {
      return null;
    }
    const pair = at(fabrics, slot);
    if (Array.isArray(pair) && isHex(pair[0]) && isHex(pair[1])) {
      dyed[slot] = [pair[0], pair[1]];
    }
  }
  const tights = at(fabrics, "bas");
  if (at(pieces, "jambes") === undefined && worn.jambes === TIGHTS) {
    // (le collant était le second tissu de la jupe)
    const second: unknown = Array.isArray(tights) ? tights[1] : null;
    const color = worn.bas === BREECHES ? HOSE : second;
    if (isHex(color)) {
      dyed.jambes = [color, color];
    }
  }
  const tints = TINTS.map((tint) => [tint, at(colors, tint)] as const);
  if (!tints.every(([, color]) => isHex(color))) {
    return null;
  }
  return {
    body: known,
    pieces: worn,
    colors: Object.fromEntries(tints) as Record<Tint, Hex>,
    fabrics: dyed,
    ...(pose && { pose }),
    ...(mood && { mood }),
    ...(gait && { gait }),
    ...(figure && { shape: figure }),
  };
}

/** Des jauges venues d'ailleurs, ramenées à leurs crans ; nulles si rien ne change */
export function readShape(value: unknown): Shape | null {
  const shape: Partial<Record<Measure, number>> = {};
  for (const measure of MEASURES) {
    const notch = at(value, measure);
    if (typeof notch === "number" && Math.round(notch)) {
      shape[measure] = Math.max(-NOTCH, Math.min(NOTCH, Math.round(notch)));
    }
  }
  return Object.keys(shape).length ? shape : null;
}

/** Avant, le collant était cousu à la jupe, et les autres jambes étaient nues */
const TIGHTS = "jambes-collant";
const BREECHES = "bas-bouffant";
const SKIRTS: readonly unknown[] = ["bas-jupe", "bas-jupe-culotte", BREECHES];
/** Les bas clairs de la culotte bouffante, qui ne se teignaient pas */
const HOSE = "#f2ecdc";

function withLegs(pieces: unknown): unknown {
  if (!pieces || at(pieces, "jambes") !== undefined) {
    return pieces;
  }
  const jambes = SKIRTS.includes(at(pieces, "bas")) ? TIGHTS : "jambes-nues";
  return { ...(pieces as object), jambes };
}

/** Les visages d'avant qui portaient une barbe ou une moustache */
const BEARDED: readonly unknown[] = ["bruno", "lenny", "marlow"];

/**
 * Avant, un visage était d'un seul bloc : « visage-ada » devient la forme, les yeux, les
 * sourcils, le nez et la bouche de Miss Ada
 */
function withFeatures(pieces: unknown): unknown {
  const face = at(pieces, "visage");
  if (!isPiece(face) || FEATURES.some((one) => at(pieces, one) !== undefined)) {
    return pieces;
  }
  const from = face.replace(/^visage-/, "");
  const features = FEATURES.map((one) => [one, `${one}-${from}`]);
  const beard = BEARDED.includes(from) && { barbe: `barbe-${from}` };
  return { ...Object.fromEntries(features), ...beard, ...(pieces as object) };
}

const at = (from: unknown, key: string): unknown =>
  from && typeof from === "object"
    ? (from as Record<string, unknown>)[key]
    : undefined;
