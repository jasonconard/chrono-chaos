import type { Style } from "../../sim/works";
import { type Paint, lamp, metal, wood } from "./form";

/** Les matières d'un univers : ce sont les mêmes noms partout, les pièces ne savent pas où elles sont */
export interface Palette {
  /** Acier peint et bandes de chantier ; sinon bois, fer noir et laiton */
  readonly steel: boolean;
  /** Trois teintes voisines, tour à tour */
  readonly boards: readonly [Paint, Paint, Paint];
  /** Les montants, plus sombres */
  readonly beam: Paint;
  readonly dark: Paint;
  readonly iron: Paint;
  readonly edge: Paint;
  /** Ce qui attire l'œil : laiton, ou jaune de chantier */
  readonly trim: Paint;
  readonly cream: Paint;
  readonly red: Paint;
  readonly stone: readonly [Paint, Paint];
  /** Ses portes sont en arc : rien ne se cloue sur le mur, tout rentre dans la pierre */
  readonly arched?: true;
}

const COMMON = {
  ...{ cream: metal("#efe0c0"), red: metal("#c23a2a") },
  ...{ iron: metal("#3b3e46"), edge: metal("#5a5e69"), dark: metal("#1d1a1a") },
} as const;

const timber = (
  boards: readonly [string, string, string],
  beam: string,
  stone: readonly [string, string],
): Palette => ({
  ...COMMON,
  ...{ steel: false, beam: wood(beam), trim: metal("#dba43c") },
  boards: [wood(boards[0]), wood(boards[1]), wood(boards[2])],
  stone: [metal(stone[0]), metal(stone[1])],
});

const STEEL: Palette = {
  ...COMMON,
  ...{ steel: true, beam: metal("#46566a"), trim: metal("#f4b92e") },
  boards: [metal("#7690a4"), metal("#6b8599"), metal("#8199ac")],
  ...{ iron: metal("#333c48"), edge: metal("#5d6b7a") },
  ...{ dark: metal("#1c2027"), cream: metal("#e4eaee") },
  stone: [metal("#5d6f82"), metal("#6d8094")],
};

const PALETTES: Readonly<Record<Style, Palette>> = {
  town: timber(["#b27a47", "#a26b3b", "#c08a55"], "#74492b", [
    ...(["#a5968a", "#948477"] as const),
  ]),
  planet: timber(["#c29a6c", "#b28c60", "#cfa97c"], "#866546", [
    ...(["#c08a5e", "#a97650"] as const),
  ]),
  castle: {
    ...timber(["#8c6644", "#7c5739", "#99734e"], "#573a26", [
      ...(["#9096a2", "#7d838f"] as const),
    ]),
    arched: true,
  },
  manor: timber(["#824d34", "#73422c", "#8f593c"], "#4a2c20", [
    ...(["#8a8494", "#777182"] as const),
  ]),
  ...{ tower: STEEL, alley: STEEL, karaoke: STEEL },
};

export const paletteOf = (style: Style): Palette => PALETTES[style];

/** Une lampe éteinte : du verre terne */
export const GLASS = lamp("#46595f");
/** Un dessin incrusté dans une planche ou une dalle */
export const INLAY = lamp("#5a6a6c");
/** De quoi reconnaître les deux bouts d'un téléporteur, dans l'ordre */
export const PAIRS = [
  ...(["#ff9d2e", "#e0508f", "#8bd13c", "#a06bff"] as const),
  ...(["#ffe14a", "#f2f2f2", "#ff5a3c", "#3f8cff"] as const),
] as const;
