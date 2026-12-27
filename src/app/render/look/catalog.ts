import {
  BODIES,
  type BodyId,
  FEATURES,
  figureOf,
  type Look,
  isOptional,
  type Shape,
  SLOTS,
  type Slot,
  type Tint,
} from "../../sim/look";

/** Ce qu'on peut recolorer sur une pièce. « fixe » : une couleur peinte, gardée telle quelle */
export type Channel = Tint | "tissu1" | "tissu2" | "fixe";

/** Le creux d'un chapeau : au-dessus du plan, les cheveux rentrent dans l'ellipsoïde */
export interface Cup {
  readonly centre: readonly [number, number, number];
  readonly normale: readonly [number, number, number];
  readonly rayons: readonly [number, number, number];
  /** Un couvre-nuque : derrière la tête, les cheveux rentrent aussi plus bas */
  readonly nuque?: {
    /** La hauteur de son bord */
    readonly bas: number;
    /** De côté, et vers l'arrière */
    readonly rayons: readonly [number, number];
  };
}

/** La fiche d'une pièce, écrite par design/roster/parts.py */
export interface PartSheet {
  readonly famille: Slot | "mains";
  readonly nom: string;
  /** Le personnage de la troupe d'où elle vient */
  readonly de: string;
  /** Trois par masque, dans l'ordre rouge, vert, bleu */
  readonly canaux: readonly Channel[];
  /** Ses deux tissus, tant qu'on ne les a pas changés */
  readonly tissus?: readonly [string, string];
  readonly triangles: number;
  readonly octets: number;
  /** Une coiffure qui laisse voir les oreilles */
  readonly oreilles?: boolean;
  readonly tasse?: Cup;
  /** Un bas ou une tenue qui laisse voir les jambes */
  readonly jambes?: boolean;
  /** Ce qu'une tenue remplace, en plus du haut et du bas */
  readonly couvre?: readonly Slot[];
  /** Un uniforme d'école : la poitrine reste celle du corps */
  readonly sage?: boolean;
  /** Un trait ou une barbe : sa place dans la texture, sur celle du visage */
  readonly tuile?: Tile;
  /** Un décalque : le rang, parmi les masques, de celui qui dit ce qu'il recouvre */
  readonly couverture?: number;
  /** Des yeux ou une bouche : les mesures de leur dessin, pour les animer (airs.ts) */
  readonly trace?: Readonly<Record<string, number>>;
}

/** Place d'une famille dans la texture finale : x, y, largeur, hauteur */
export type Tile = readonly [number, number, number, number];

/** Largeur, hauteur */
export type Size = readonly [number, number];

/** Toutes les pièces d'un corps (assets/parts/<corps>/pieces.json) */
export interface Catalog {
  /** Largeur et hauteur de la texture finale */
  readonly texture: Size;
  readonly tuiles: Readonly<Partial<Record<Slot | "mains", Tile>>>;
  readonly pieces: Readonly<Record<string, PartSheet>>;
}

/** La place d'une pièce dans la texture finale */
export function tileOf(
  { tuiles }: Catalog,
  { famille, tuile }: PartSheet,
): Tile {
  const tile = tuile ?? tuiles[famille];
  if (!tile) {
    throw new Error(`Aucune place dans la texture : ${famille}`);
  }
  return tile;
}

/** L'ordre des couches : la barbe se peint sur la peau, les traits par-dessus */
const LAYERS: readonly Slot[] = [
  ...(["visage", "barbe", "nez", "yeux", "sourcils", "bouche"] as const),
  ...SLOTS.filter((slot) => !isOnFace(slot)),
];

/** Les familles qui se posent sur la tête moulée, et partagent sa place dans la texture */
export function isOnFace(slot: Slot | "mains"): boolean {
  return (
    slot === "visage" ||
    slot === "barbe" ||
    FEATURES.some((feature) => feature === slot)
  );
}

export const partsOf = (body: BodyId): string =>
  `assets/parts/${BODIES[body].parts}`;

const PLAIN = ["#8a8a8a", "#5a5a5a"] as const;

export const piecesFor = (catalog: Catalog, slot: Slot): readonly string[] =>
  Object.keys(catalog.pieces).filter(
    (id) => catalog.pieces[id]!.famille === slot,
  );

export const fabricsOf = (
  look: Look,
  slot: Slot,
  sheet: PartSheet,
): readonly [string, string] => look.fabrics[slot] ?? sheet.tissus ?? PLAIN;

/** La fiche de la tenue complète portée, si elle existe encore */
const outfitOf = (look: Look, catalog: Catalog): PartSheet | undefined => {
  const sheet = catalog.pieces[look.pieces.tenue ?? ""];
  return sheet?.famille === "tenue" ? sheet : undefined;
};

/** Ce qu'on ne voit pas, à cause de ce qu'il porte par-dessus */
export function isHidden(look: Look, slot: Slot, catalog: Catalog): boolean {
  const outfit = outfitOf(look, catalog);
  if (slot === "jambes") {
    const all = piecesFor(catalog, "bas");
    const worn = all.find((id) => id === look.pieces.bas) ?? all[0] ?? "";
    return !(outfit ?? catalog.pieces[worn])?.jambes;
  }
  const under = slot === "haut" || slot === "bas";
  return !!outfit && (under || !!outfit.couvre?.includes(slot));
}

/** Sa silhouette, avec ce que sa tenue impose */
export function shapeOf(look: Look, catalog: Catalog): Shape {
  const { poitrine, ...rest } = look.shape ?? {};
  const kept = poitrine && !outfitOf(look, catalog)?.sage;
  return figureOf({ ...look, shape: kept ? { ...rest, poitrine } : rest });
}

/** Le nom de la pièce, sa fiche et ses couleurs, dans l'ordre d'assemblage */
export interface Choice {
  readonly id: string;
  readonly sheet: PartSheet;
  readonly colors: Readonly<Record<Channel, string>>;
}

/** Une pièce disparue du jeu est remplacée par la première de sa famille ; un chapeau ou une barbe, par rien */
export function choicesOf(look: Look, catalog: Catalog): Choice[] {
  const { colors } = look;
  const hands: Choice = {
    ...{ id: "corps", sheet: catalog.pieces["corps"]! },
    colors: { ...colors, tissu1: PLAIN[0], tissu2: PLAIN[1], fixe: "#ffffff" },
  };
  const worn = LAYERS.flatMap((slot): Choice[] => {
    if (isHidden(look, slot, catalog)) {
      return [];
    }
    const all = piecesFor(catalog, slot);
    const wanted = look.pieces[slot];
    const id =
      all.find((one) => one === wanted) ??
      (isOptional(slot) ? undefined : all[0]);
    if (!id) {
      return [];
    }
    const sheet = catalog.pieces[id]!;
    const [tissu1, tissu2] = fabricsOf(look, slot, sheet);
    return [
      { id, sheet, colors: { ...colors, tissu1, tissu2, fixe: "#ffffff" } },
    ];
  });
  return [hands, ...worn];
}
