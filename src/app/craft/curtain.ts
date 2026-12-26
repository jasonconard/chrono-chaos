import { CLEAR, HALF, OPENINGS, STOREY } from "./blueprint";
import type { KitPart } from "./kit";
import { Mold } from "./mold";

/** Le cadre : sa largeur vue de face, et ce qu'il occupe de l'épaisseur du mur (m) */
const FRAME = { wide: 0.07, deep: 0.05 } as const;
/** L'encadrement dépasse un peu du mur (m) */
const PROUD = 0.02;
/** Dans un angle, la face du mur voisin affleure : le montant passe juste devant (m) */
const SKIN = 0.004;

/**
 * Le mur autour d'une baie vitrée, vu d'un côté : l'encadrement, le seuil et un cadre fin.
 * Comme toute face de mur, il fait 2 m, regarde +z, et s'arrête au milieu du mur (z = 0).
 */
function bay(out: boolean): readonly KitPart[] {
  const mold = new Mold();
  const { high } = OPENINGS.curtain;
  const [left, right] = [HALF + SKIN, 2 - HALF - SKIN];
  const front = HALF + PROUD;
  // Les deux montants : leur face, l'épaisseur du mur dans le passage, et ce qui dépasse
  // (en haut d'un grand hall, on les voit d'en bas)
  mold.box("casing", [0, 0, 0], [left, high, front], "nt");
  mold.box("casing", [right, 0, 0], [2, high, front], "nt");
  // Au-dessus : le linteau, puis la façade jusqu'à l'étage suivant, ou le mur, que la
  // « bande » du kit finit quand il n'y a pas de plafond
  const lintel = high + 0.12;
  mold.box("casing", [0, high, 0], [2, lintel, front], "n");
  if (out) {
    const band = 3.42;
    mold.box("siding", [0, lintel, 0], [2, band, HALF], "nwebt");
    mold.box("band", [0, band, 0], [2, STOREY, HALF + 0.035], "nwe");
  } else {
    mold.box("high", [0, lintel, 0], [2, CLEAR, HALF], "nwebt");
  }
  // Le seuil, puis le cadre qui tient la vitre
  mold.box("casing", [left, 0, 0], [right, 0.03, front], "nwe");
  const { wide, deep } = FRAME;
  const iron = (x0: number, y0: number, x1: number, y1: number, no: string) =>
    mold.box("iron", [x0, y0, 0], [x1, y1, deep], `n${no}`);
  iron(left, 0.03, left + wide, high, "wbt");
  iron(right - wide, 0.03, right, high, "ebt");
  iron(left + wide, high - wide, right - wide, high, "wet");
  iron(left + wide, 0.03, right - wide, 0.03 + wide / 2, "web");
  return mold.done();
}

const bays = new Map<string, readonly KitPart[]>();
/** Les deux faces d'une baie vitrée : rien n'est dans le fichier du kit */
export function bayParts(piece: string): readonly KitPart[] | undefined {
  if (piece !== "mur-baie" && piece !== "facade-baie") {
    return undefined;
  }
  let parts = bays.get(piece);
  if (!parts) {
    bays.set(piece, (parts = bay(piece === "facade-baie")));
  }
  return parts;
}
