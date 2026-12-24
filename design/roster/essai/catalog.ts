/** Ce qu'on peut recolorer sur une pièce. « fixe » : une couleur peinte, gardée telle quelle */
export const CHANNELS = [
  "peau",
  "cheveux",
  "iris",
  "levres",
  "paupieres",
  "tissu1",
  "tissu2",
  "fixe",
] as const;
export type Channel = (typeof CHANNELS)[number];

export const SLOTS = [
  "visage",
  "coiffure",
  "chapeau",
  "haut",
  "bas",
  "chaussures",
] as const;
export type Slot = (typeof SLOTS)[number];

/** Le creux d'un chapeau : au-dessus du plan, les cheveux rentrent dans l'ellipsoïde */
export interface Cup {
  readonly centre: readonly [number, number, number];
  readonly normale: readonly [number, number, number];
  readonly rayons: readonly [number, number, number];
}

export interface PartSheet {
  readonly famille: Slot | "mains";
  readonly nom: string;
  /** Le personnage de la troupe d'où elle vient */
  readonly de: string;
  /** Trois par masque, dans l'ordre rouge, vert, bleu */
  readonly canaux: readonly Channel[];
  readonly triangles: number;
  readonly octets: number;
  /** Une coiffure qui laisse voir les oreilles */
  readonly oreilles?: boolean;
  readonly tasse?: Cup;
}

/** Place d'une famille dans la texture finale : x, y, largeur, hauteur */
export type Tile = readonly [number, number, number, number];

export interface Catalog {
  readonly texture: number;
  readonly tuiles: Readonly<Record<Slot | "mains", Tile>>;
  readonly pieces: Readonly<Record<string, PartSheet>>;
}

/** Un personnage créé, tel qu'il s'enregistre et s'envoie */
export interface Design {
  readonly corps: string;
  readonly pieces: Readonly<Partial<Record<Slot, string>>>;
  readonly couleurs: {
    readonly peau: string;
    readonly cheveux: string;
    readonly iris: string;
    readonly levres: string;
    readonly paupieres: string;
  };
  /** Les deux tissus de chaque pièce habillée */
  readonly tissus: Readonly<
    Partial<Record<Slot, readonly [string, string]>>
  >;
}

/** Le numéro de la pièce, sa fiche et ses couleurs, dans l'ordre d'assemblage */
export interface Choice {
  readonly id: string;
  readonly sheet: PartSheet;
  readonly colors: Readonly<Record<Channel, string>>;
}

export function choicesOf(design: Design, catalog: Catalog): Choice[] {
  const wanted: [string, Slot | "mains"][] = [[design.corps, "mains"]];
  for (const slot of SLOTS) {
    const id = design.pieces[slot];
    if (id) {
      wanted.push([id, slot]);
    } else if (slot !== "chapeau") {
      throw new Error(`Il manque une pièce : ${slot}`);
    }
  }
  return wanted.map(([id, slot]) => {
    const sheet = catalog.pieces[id];
    if (sheet?.famille !== slot) {
      throw new Error(`Pièce inconnue pour ${slot} : ${id}`);
    }
    const [tissu1, tissu2] = (slot !== "mains" && design.tissus[slot]) || [
      "#8a8a8a",
      "#5a5a5a",
    ];
    return {
      id,
      sheet,
      colors: { ...design.couleurs, tissu1, tissu2, fixe: "#ffffff" },
    };
  });
}
