import type { Cut, Era, Hall, Joint, Sign, Wall } from "../blueprint";
import { KITS } from "../sheets";
import type { Dice } from "./dice";

/** De quoi rhabiller les bâtisses du western pour un autre univers */

/** « a b c » → « tower/a », « tower/b »… */
export const named = (era: Era, names: string): readonly string[] =>
  names.split(" ").map((one) => `${era}/${one}`);

/** Les enseignes d'un univers, à la place de celles du western */
export interface Signs {
  readonly era: Era;
  /** Ce qui remplace celles-là ; pour toutes les autres, une boutique */
  readonly own: Readonly<Record<string, readonly string[]>>;
  readonly shops: readonly string[];
  /** Sa hauteur au plus : au-dessus d'un étage, ou serrée au bord du toit (m) */
  readonly tallest: { readonly high: number; readonly low: number };
  /** Où descend celle d'une fausse façade, qui montait plus haut que ce toit (m) */
  readonly raised: number;
}
/** La hauteur d'une enseigne de fausse façade (m) */
const RAISED = 5;

/** Une enseigne garde ses proportions, sans dépasser la largeur de celle qu'elle remplace */
export function signed(
  { image, ...rest }: Sign,
  dice: Dice,
  { era, own, shops, tallest, raised }: Signs,
): Sign {
  const name = dice.pick(own[image] ?? shops);
  const [, , w, h] = KITS[era]!.signs[name.slice(era.length + 1)]!;
  const most = rest.y > RAISED ? tallest.high : tallest.low;
  const wide = Math.min(rest.wide, (most * w) / h);
  return {
    ...{ ...rest, image: name, wide: Math.round(100 * wide) / 100 },
    y: rest.y === RAISED ? raised : rest.y,
    high: Math.round((100 * wide * h) / w) / 100,
  };
}

/** Les mêmes ouvertures, d'une autre sorte ; ce qui n'est pas cité ne change pas */
export type Swaps = Readonly<Partial<Record<Joint, Joint>>>;
const swapped = (wall: Wall | undefined, swaps: Swaps): Wall | undefined =>
  wall === undefined
    ? wall
    : typeof wall === "string"
      ? (swaps[wall] ?? wall)
      : wall.map((cut): Cut => ({
          ...cut,
          kind: swaps[cut.kind] ?? cut.kind,
        }));
export const reglazed = (walls: Hall["walls"], swaps: Swaps): Hall["walls"] =>
  walls &&
  Object.fromEntries(
    Object.entries(walls).map(([side, wall]) => [side, swapped(wall, swaps)]),
  );

/** Une au hasard la première fois, puis toujours la même : une pièce de chaque sorte par bâtiment */
export function chooser(dice: Dice) {
  const chosen = new Map<string, string>();
  return (key: string, all: readonly string[]): string => {
    const one = chosen.get(key) ?? dice.pick(all);
    chosen.set(key, one);
    return one;
  };
}
