import type { Side } from "./blueprint";
import type { Family, Hold, ObjectSpec } from "./objects";

type More = Pick<ObjectSpec, "leans" | "back" | "up" | "table">;

/** La fiche d'un objet, réglée à la main en le regardant ; le reste vient du kit (sizes.ts) */
export type Row = readonly [id: string, name: string, hold?: Hold, more?: More];
/** (les figurants ne viennent d'aucun kit : extras.ts) */
export type Rows = Readonly<Record<Exclude<Family, "extras">, readonly Row[]>>;

/** Au sol, le dos à un mur s'il y en a un tout près */
export const against = (back: Side, more: More = {}): More => ({
  ...{ leans: true, back },
  ...more,
});
/** On peut poser quelque chose dessus, à cette hauteur (m) */
export const top = (table: number): More => ({ table });
/** Accroché à cette hauteur, le dos à un mur */
export const hung = (up: number, back: Side = "n"): More => ({ up, back });
