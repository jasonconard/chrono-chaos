import { type Blueprint, ERAS, type Era } from "./blueprint";
import { CELLS, SHEET, SIGNS, TILE } from "./cells";
import { CELLS_CASTLE, SIGNS_CASTLE } from "./cells-castle";
import { CELLS_ALLEY, HIGH_ALLEY, SIGNS_ALLEY } from "./cells-alley";
import { CELLS_PLANET, HIGH_PLANET, SIGNS_PLANET } from "./cells-planet";
import {
  CELLS_KARAOKE,
  GLOW_KARAOKE,
  HIGH_KARAOKE,
  SIGNS_KARAOKE,
} from "./cells-karaoke";
import { CELLS_MANOR, HIGH_MANOR, SIGNS_MANOR } from "./cells-manor";
import { CELLS_TOWER, HIGH_TOWER, SIGNS_TOWER } from "./cells-tower";
import { dressOf } from "./dresses";

/** La planche d'un univers : toutes ont la même largeur (SHEET), et des matières de TILE pixels */
export interface Sheet {
  readonly high: number;
  /** Le coin haut gauche de chaque matière */
  readonly cells: Readonly<Record<string, readonly [number, number]>>;
  /** Où sont ses enseignes : x, y, largeur, hauteur */
  readonly signs: Readonly<
    Record<string, readonly [number, number, number, number]>
  >;
  /** Les matières qui brillent d'elles-mêmes */
  readonly lit: readonly string[];
  /** Et ses enseignes lumineuses */
  readonly glow?: readonly string[];
}
export type Sheets = Readonly<Partial<Record<Era, Sheet>>>;

/** Les univers dont le kit est prêt */
export const KITS: Sheets = {
  town: { high: SHEET, cells: CELLS, signs: SIGNS, lit: ["fire"] },
  tower: {
    ...{ high: HIGH_TOWER, cells: CELLS_TOWER, signs: SIGNS_TOWER },
    // Tubes, voyants, baies de serveurs et écrans
    lit: ["lamp", "ledred", "ledblue", "leds", "rack", "screen"],
  },
  castle: {
    ...{ high: SHEET, cells: CELLS_CASTLE, signs: SIGNS_CASTLE },
    // Flammes, braises, potion, et fenêtres éclairées
    lit: ["fire", "ember", "brew", "lit"],
  },
  alley: {
    ...{ high: HIGH_ALLEY, cells: CELLS_ALLEY, signs: SIGNS_ALLEY },
    // Fenêtres éclairées, néons, ampoules et braises
    lit: ["lit", "neonr", "neonb", "neonp", "neong", "bulb", "ember"],
  },
  planet: {
    ...{ high: HIGH_PLANET, cells: CELLS_PLANET, signs: SIGNS_PLANET },
    // Plasma, cristaux, braises, et les ampoules du bunker
    lit: ["plasma", "crystal", "crystal2", "ember", "lamp", "bulbr", "bulbg"],
  },
  karaoke: {
    ...{ high: HIGH_KARAOKE, cells: CELLS_KARAOKE, signs: SIGNS_KARAOKE },
    // Papier éclairé, tubes au néon ; et tout ce qui s'allume dans la rue
    lit: [
      ...["lit", "litb", "litp", "neonr", "neonb", "neong"],
      ...["neonp", "neony", "neonw", "neonc"],
    ],
    glow: GLOW_KARAOKE,
  },
  manor: {
    ...{ high: HIGH_MANOR, cells: CELLS_MANOR, signs: SIGNS_MANOR },
    // Ampoules, braises, écrans, cadrans, et ce qui bout dans les cuves
    lit: [
      "lamp",
      "lampo",
      "lampr",
      "ember",
      "screen",
      "dial",
      "liquid",
      "litw",
    ],
  },
};

/** Le plus grand côté qu'un téléphone accepte partout (pixels) */
export const MOST = 4096;

/** Les planches d'une carte, réunies en une image : une seule matière, quels que soient ses univers */
export interface Layout {
  readonly eras: readonly Era[];
  readonly wide: number;
  readonly high: number;
  /** Le coin haut gauche de chaque planche (pixels) */
  readonly at: Readonly<Partial<Record<Era, readonly [number, number]>>>;
}

/** Toujours les mêmes places pour les mêmes univers ; le western, qui fait aussi les bords, y est toujours */
export function layoutOf(eras: Iterable<Era>, sheets: Sheets = KITS): Layout {
  const wanted = new Set<Era>(["town", ...eras]);
  const all = ERAS.filter((era) => wanted.has(era) && sheets[era]);
  const at: Partial<Record<Era, readonly [number, number]>> = {};
  // Des colonnes : chacune se range dans la première où elle tient
  const columns: number[] = [];
  for (const era of all) {
    const { high } = sheets[era]!;
    const free = columns.findIndex((used) => used + high <= MOST);
    const k = free < 0 ? columns.length : free;
    at[era] = [k * SHEET, columns[k] ?? 0];
    columns[k] = (columns[k] ?? 0) + high;
  }
  const size = { wide: columns.length * SHEET, high: Math.max(...columns) };
  return { eras: all, ...size, at };
}

/** L'univers d'une pièce, d'une matière ou d'une enseigne : « tower/… » ; le western n'en dit rien */
export function eraIn(name: string): Era {
  const cut = name.indexOf("/");
  const era = cut < 0 ? "town" : (name.slice(0, cut) as Era);
  return ERAS.includes(era) ? era : "town";
}
const own = (name: string) => name.slice(name.indexOf("/") + 1);

/** Cette enseigne est sur une des planches */
export const hasSign = (image: string): boolean =>
  Object.hasOwn(KITS[eraIn(image)]?.signs ?? {}, own(image));

/** Où est une matière dans l'image réunie (pixels) ; à défaut, le bois du western */
export function cellAt(
  name: string,
  { at }: Layout,
  sheets: Sheets = KITS,
): readonly [number, number] {
  const era = eraIn(name);
  const [corner, cell] = [at[era], sheets[era]?.cells[own(name)]];
  return corner && cell ? [corner[0] + cell[0], corner[1] + cell[1]] : [0, 0];
}

/** Pareil pour une enseigne ; à défaut, celle du saloon */
export function signAt(
  name: string,
  { at }: Layout,
  sheets: Sheets = KITS,
): readonly [number, number, number, number] {
  const era = eraIn(name);
  const [corner, sign] = [at[era], sheets[era]?.signs[own(name)]];
  if (!corner || !sign) {
    return SIGNS["saloon"]!;
  }
  const [x, y, w, h] = sign;
  return [corner[0] + x, corner[1] + y, w, h];
}

type Frame = readonly [x: number, y: number, w: number, h: number];
const glows = new WeakMap<Layout, readonly Frame[]>();
/** Ce point de l'image brille-t-il de lui-même ? */
export function isLitAt(px: number, py: number, layout: Layout): boolean {
  let cells = glows.get(layout);
  if (!cells) {
    cells = layout.eras.flatMap((era) => {
      const { lit, glow = [] } = KITS[era]!;
      const full = (name: string) => (era === "town" ? name : `${era}/${name}`);
      return [
        ...lit.map((name): Frame => [
          ...cellAt(full(name), layout),
          ...([TILE, TILE] as const),
        ]),
        ...glow.map((name) => signAt(full(name), layout)),
      ];
    });
    glows.set(layout, cells);
  }
  return cells.some(
    ([x, y, w, h]) => px > x && px < x + w && py > y && py < y + h,
  );
}

/** Où sont, dans l'image, les voyants qui clignotent ; nul : cette carte n'en a pas */
export function blinksIn(
  layout: Layout,
): readonly [x: number, y: number, w: number, h: number] | null {
  // (deux dessins de baies de serveurs, côte à côte : cells-tower.ts)
  return layout.at.tower
    ? [...cellAt("tower/rack", layout), 2 * TILE, TILE]
    : null;
}

/** Cette image a-t-elle tout ce qu'il faut pour ces univers ? */
export const covers = ({ at }: Layout, eras: readonly Era[]): boolean =>
  eras.every((era) => at[era] || !KITS[era]);

/** Ces univers et ceux-là, toujours dans le même ordre ; le même tableau si rien ne s'ajoute */
export function joined(
  eras: readonly Era[],
  more: readonly Era[],
): readonly Era[] {
  const all = new Set([...eras, ...more]);
  return all.size > eras.length ? ERAS.filter((era) => all.has(era)) : eras;
}

/** Les univers dont une carte a besoin ; le western d'abord, toujours là */
export function erasOf({
  halls = [],
  things = [],
  signs = [],
}: Partial<Pick<Blueprint, "halls" | "things" | "signs">>): readonly Era[] {
  const found = new Set<Era>(["town"]);
  for (const hall of halls) {
    const { era, paints } = dressOf(hall);
    found.add(era ?? "town");
    Object.values(paints).forEach((paint) => found.add(eraIn(paint[0])));
  }
  things.forEach(({ piece }) => found.add(eraIn(piece)));
  signs.forEach(({ image }) => found.add(eraIn(image)));
  return ERAS.filter((era) => found.has(era));
}
