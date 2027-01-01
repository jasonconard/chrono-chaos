import type { Medal } from "../../game/medals";

/** Une page de menu, dite sans rien dessiner : des textes, des images et des boutons */
export const SIZE = { w: 1280, h: 800 } as const;

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

interface Base {
  readonly at: Box;
}

export interface Button extends Base {
  readonly kind: "button";
  readonly label: string;
  /** Une seconde ligne, plus petite */
  readonly more?: string;
  readonly image?: string;
  /** L'image est un portrait : on n'en montre que le visage */
  readonly face?: boolean;
  readonly tone?: "main" | "back";
  /** Une carte : l'image en haut, le nom dessous */
  readonly card?: boolean;
  /** Un échantillon de couleur (« #rrvvbb »), sans texte */
  readonly color?: string;
  /** Un signe se pose à son bout droit : le texte s'arrête avant */
  readonly badge?: boolean;
  /** Choisi */
  readonly on?: boolean;
  /** Rien à faire ici pour l'instant */
  readonly off?: boolean;
  press(): void;
}

export interface Text extends Base {
  readonly kind: "text";
  readonly text: string;
  readonly size?: number;
  readonly tone?: "plain" | "soft" | "gold" | "alarm";
  readonly align?: "left" | "center";
}

export interface Picture extends Base {
  readonly kind: "image";
  readonly image: string;
  /** Un portrait en pied : on n'en montre que le visage */
  readonly face?: boolean;
}

/** Une médaille ; nulle : sa place, vide */
export interface MedalSign extends Base {
  readonly kind: "medal";
  readonly medal: Medal | null;
}

export type Item = Button | Text | Picture | MedalSign;

export interface Sheet {
  readonly title: string;
  readonly items: readonly Item[];
}

/** Sous le titre, les marges enlevées */
export const BODY: Box = { x: 50, y: 130, w: SIZE.w - 100, h: SIZE.h - 180 };

/** La n-ième case d'une grille */
export function cell(
  { x, y, w, h }: Box,
  [columns, rows]: readonly [number, number],
  index: number,
  gap = 20,
): Box {
  const wide = (w - gap * (columns - 1)) / columns;
  const tall = (h - gap * (rows - 1)) / rows;
  const [column, row] = [index % columns, Math.floor(index / columns)];
  return {
    ...{ x: x + column * (wide + gap), y: y + row * (tall + gap) },
    ...{ w: wide, h: tall },
  };
}

/** Coupe une case en deux, à gauche `part` de sa largeur */
export function split(
  { x, y, w, h }: Box,
  part: number,
  gap = 20,
): readonly [Box, Box] {
  const left = (w - gap) * part;
  return [
    { x, y, w: left, h },
    { x: x + left + gap, y, w: w - gap - left, h },
  ];
}

/** Une valeur entre deux flèches, sous son nom */
export function stepper(
  { x, y, w, h }: Box,
  name: string,
  value: string,
  step: (by: 1 | -1) => void,
): readonly Item[] {
  const arrow = (label: string, by: 1 | -1, left: number): Button => ({
    ...{ kind: "button", at: { x: left, y, w: h, h }, label },
    press: () => step(by),
  });
  const middle = { x: x + h + 10, w: w - 2 * h - 20 };
  return [
    arrow("‹", -1, x),
    {
      ...{ kind: "text", text: name, size: 24, tone: "soft", align: "center" },
      at: { ...middle, y: y + h * 0.08, h: h * 0.34 },
    },
    {
      ...{ kind: "text", text: value, size: 32, align: "center" },
      at: { ...middle, y: y + h * 0.42, h: h * 0.5 },
    },
    arrow("›", 1, x + w - h),
  ];
}

/** Le bouton à cet endroit ; nul : aucun, ou il ne sert à rien ici */
export function buttonAt(
  { items }: Sheet,
  x: number,
  y: number,
): Button | null {
  const inside = ({ at }: Item) =>
    x >= at.x && x <= at.x + at.w && y >= at.y && y <= at.y + at.h;
  const found = items.find(
    (item): item is Button => item.kind === "button" && inside(item),
  );
  return found && !found.off ? found : null;
}

/** Deux pages qui s'écrivent pareil n'ont pas à être redessinées */
export const faceOf = ({ title, items }: Sheet): string =>
  JSON.stringify([title, items], (key, value: unknown) =>
    // (la vignette d'une carte à soi est l'image elle-même : sa fin suffit)
    key === "image" && typeof value === "string" ? value.slice(-48) : value,
  );
