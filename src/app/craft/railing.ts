import type { KitPart } from "./kit";
import { Mold } from "./mold";

/** Les barreaux entre deux poteaux, et leur demi-largeur (m) */
const [BARS, THIN] = [[0.25, 0.5, 0.75], 0.014] as const;
/** Les deux lisses : leur pied et leur dessus (m) */
const RAILS = [
  [0.12, 0.17],
  [1.02, 1.08],
] as const;

/** `rise` : ce que monte ce mètre, dans le sens de la grille (m) */
function mold(post: boolean, rails: boolean, rise = 0): readonly KitPart[] {
  const made = new Mold();
  if (post) {
    made.box("iron", [-0.04, 0, -0.04], [0.04, 1.16, 0.04], "b");
  }
  if (rails) {
    for (const [low, top] of RAILS) {
      made.box("iron", [0, low, -0.022], [1, top, 0.022], "ew");
    }
    const [from, to] = [RAILS[0][1], RAILS[1][0]];
    // (si fins que leur tranche ne se voit pas : deux faces, pour ne presque rien peser)
    for (const x of BARS) {
      made.box("iron", [x - THIN, from, -THIN], [x + THIN, to, THIN], "tbew");
    }
  }
  return made.done().map((part) => leaned(part, rise));
}

function leaned(part: KitPart, rise: number): KitPart {
  if (rise === 0) {
    return part;
  }
  const places = part.places.slice();
  for (let i = 0; i < places.length; i += 3) {
    places[i + 1]! += rise * places[i]!;
  }
  return { ...part, places };
}

const known = new Map<string, readonly KitPart[]>();
/**
 * Une grille de ville, à la place de la clôture de ranch : un poteau et un mètre de
 * barreaux, ou l'un sans l'autre. Les mêmes noms et la même place qu'elle (fences.ts).
 */
export function railingParts(name: string): readonly KitPart[] | undefined {
  if (name !== "grille" && !name.startsWith("grille-")) {
    return undefined;
  }
  let parts = known.get(name);
  if (!parts) {
    const [kind, rise = "0"] = name.split(":");
    parts = mold(
      kind !== "grille-lisses",
      kind !== "grille-poteau",
      Number(rise) / 100,
    );
    known.set(name, parts);
  }
  return parts;
}
