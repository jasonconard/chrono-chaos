import type { CastId } from "./cast";

/** Les corps à habiller ; chacun bouge comme un personnage de la troupe */
export const BODIES = {
  femme: { name: "Femme", cast: "victoria" },
  homme: { name: "Homme", cast: "bruno" },
} as const satisfies Record<string, { name: string; cast: CastId }>;
export type BodyId = keyof typeof BODIES;
export const BODY_IDS = Object.keys(BODIES) as readonly BodyId[];

export const SLOTS = [
  ...["visage", "coiffure", "chapeau", "haut", "bas", "chaussures"],
] as readonly Slot[];
export type Slot =
  "visage" | "coiffure" | "chapeau" | "haut" | "bas" | "chaussures";

/** Les couleurs du corps, communes à toutes les pièces */
export const TINTS = [
  ...["peau", "cheveux", "iris", "levres", "paupieres"],
] as readonly Tint[];
export type Tint = "peau" | "cheveux" | "iris" | "levres" | "paupieres";

/** « #rrvvbb » */
export type Hex = string;

/** L'apparence d'un personnage créé : elle s'enregistre, et s'enverra en ligne */
export interface Look {
  readonly body: BodyId;
  /** Le nom de chaque pièce ; seul le chapeau peut manquer */
  readonly pieces: Readonly<Partial<Record<Slot, string>>>;
  readonly colors: Readonly<Record<Tint, Hex>>;
  /** Les deux tissus de chaque pièce ; sans eux, ceux de sa fiche */
  readonly fabrics: Readonly<Partial<Record<Slot, readonly [Hex, Hex]>>>;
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
  const { body, pieces, colors, fabrics } = (value ?? {}) as {
    [key in keyof Look]?: Record<string, unknown> | string;
  };
  const known = BODY_IDS.find((id) => id === body);
  if (!known) {
    return null;
  }
  const worn: Partial<Record<Slot, string>> = {};
  const dyed: Partial<Record<Slot, readonly [Hex, Hex]>> = {};
  for (const slot of SLOTS) {
    const piece = at(pieces, slot);
    if (isPiece(piece)) {
      worn[slot] = piece;
    } else if (slot !== "chapeau" || piece !== undefined) {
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
  };
}

const at = (from: unknown, key: string): unknown =>
  from && typeof from === "object"
    ? (from as Record<string, unknown>)[key]
    : undefined;
