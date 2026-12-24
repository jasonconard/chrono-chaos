import type { CastId } from "./cast";

/** Les corps à habiller ; chacun bouge comme un personnage de la troupe */
export const BODIES = {
  femme: { name: "Femme", cast: "victoria" },
  homme: { name: "Homme", cast: "bruno" },
} as const satisfies Record<string, { name: string; cast: CastId }>;
export type BodyId = keyof typeof BODIES;
export const BODY_IDS = Object.keys(BODIES) as readonly BodyId[];

/** Les traits d'un visage : ils se posent sur sa forme (« visage »), tous sur toutes */
export const FEATURES = [
  ...["yeux", "sourcils", "nez", "bouche"],
] as readonly Feature[];
export type Feature = "yeux" | "sourcils" | "nez" | "bouche";

export const SLOTS = [
  ...["visage", ...FEATURES, "barbe", "coiffure", "chapeau"],
  ...["haut", "bas", "chaussures"],
] as readonly Slot[];
export type Slot =
  | ("visage" | Feature | "barbe" | "coiffure" | "chapeau")
  | ("haut" | "bas" | "chaussures");

/** Ce qu'on peut ne pas porter */
export const isOptional = (slot: Slot): boolean =>
  slot === "chapeau" || slot === "barbe";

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

/** « #rrvvbb » */
export type Hex = string;

/** L'apparence d'un personnage créé : elle s'enregistre, et s'enverra en ligne */
export interface Look {
  readonly body: BodyId;
  /** Le nom de chaque pièce ; seuls le chapeau et la barbe peuvent manquer */
  readonly pieces: Readonly<Partial<Record<Slot, string>>>;
  readonly colors: Readonly<Record<Tint, Hex>>;
  /** Les deux tissus de chaque pièce ; sans eux, ceux de sa fiche */
  readonly fabrics: Readonly<Partial<Record<Slot, readonly [Hex, Hex]>>>;
  readonly pose?: Pose;
  readonly mood?: Mood;
}

/** Ce qui distingue un personnage créé d'un personnage de la troupe */
export interface Custom {
  readonly id: string;
  /** À qui il emprunte ses cris */
  readonly voice: CastId;
  readonly look: Look;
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
  const { body, pieces, colors, fabrics, ...manner } = (value ?? {}) as {
    [key in keyof Look]?: Record<string, unknown> | string;
  };
  const pose = POSES.find((one) => one === manner.pose);
  const mood = MOODS.find((one) => one === manner.mood);
  const known = BODY_IDS.find((id) => id === body);
  if (!known) {
    return null;
  }
  const chosen = withFeatures(pieces);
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
  };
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
