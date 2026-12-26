import type { Block } from "../sim/room";
import type { Blueprint, Horizon } from "./blueprint";
import { type Dress, dressOf } from "./dresses";
import type { Kit, KitPart } from "./kit";
import { GROUND, type Grid, type Lattice } from "./lattice";
import type { Placed } from "./place-pieces";
import { isUpper } from "./relief";
import { horizonOf } from "./rims";
import { outdoors } from "./storeys";

/** Le haut de la lisse du dessus, et l'épaisseur du bloc (m) : on la chevauche */
const [TOP, THICK] = [1.05, 0.12];
/** Sur une pente, un bloc ne monte pas de plus que cela : il reste à enjamber (m) */
const STEP = 0.3;
/** Le bloc descend un peu sous terre (m) */
const SUNK = 0.25;
/** Deux bouts à cette hauteur près se touchent (m) */
const SAME = 0.02;

/** Un mètre de clôture : son bout ouest ou nord, et la hauteur du sol à ses deux bouts */
export interface Metre {
  readonly x: number;
  readonly z: number;
  readonly along: "x" | "z";
  readonly from: number;
  readonly to: number;
}

/**
 * Les clôtures posées dans la carte, mètre par mètre, chacun une seule fois. Entre deux
 * cases de hauteurs différentes, elle suit la plus haute ; rien dans une salle, ni dans un
 * bâtiment.
 */
export function metresOf(lattice: Pick<Grid, GridUse>): readonly Metre[] {
  const found = new Map<string, Metre>();
  for (const { x, z, along, long } of lattice.plan.fences ?? []) {
    for (let k = 0; k < long; k++) {
      const [i, j] = along === "x" ? [x + k, z] : [x, z + k];
      const ground = groundOf(lattice, i, j, along);
      if (ground) {
        const [from, to] = ground;
        found.set(`${along}${i},${j}`, { x: i, z: j, along, from, to });
      }
    }
  }
  return [...found.values()];
}
type GridUse = "plan" | "cell" | "houseAt" | "relief" | "soilAt" | "earth";

/** Le sol aux deux bouts de ce mètre ; nul s'il n'est pas dehors */
function groundOf(
  lattice: Pick<Grid, GridUse>,
  i: number,
  j: number,
  along: "x" | "z",
): readonly [number, number] | null {
  // (la case d'avant et celle d'après la ligne, et leurs coins qui y sont)
  const sides =
    along === "x"
      ? ([
          [i, j - 1, 2, 3],
          [i, j, 0, 1],
        ] as const)
      : ([
          [i - 1, j, 1, 3],
          [i, j, 0, 2],
        ] as const);
  let ground: [number, number] | null = null;
  for (const [a, b, one, two] of sides) {
    const cell = lattice.cell(0, a, b);
    // (une salle a déjà son mur ; sur un plateau, vue de haut, elle peut être cachée)
    const raised =
      isUpper(lattice.relief, a, b) &&
      lattice.earth(a, b) &&
      lattice.soilAt(a, b) === null &&
      lattice.houseAt(1, a, b) === null;
    if (raised || (cell && cell.hall !== GROUND)) {
      return null;
    }
    if (outdoors(lattice, a, b)) {
      const corners = lattice.relief.cornersOf(a, b);
      ground = [
        Math.max(ground?.[0] ?? -Infinity, corners[one]),
        Math.max(ground?.[1] ?? -Infinity, corners[two]),
      ];
    }
  }
  return ground;
}

/** Sur la lisse la plus proche, à moins de `reach` : de quoi s'y percher ; `y` : dans la carte */
export function perchOn(
  lattice: Pick<Grid, GridUse>,
  { x, z }: { readonly x: number; readonly z: number },
  reach: number,
): { readonly x: number; readonly y: number; readonly z: number } | null {
  let best: { x: number; y: number; z: number } | null = null;
  let far = reach;
  for (const { along, from, to, ...end } of metresOf(lattice)) {
    const at = along === "x" ? x - end.x : z - end.z;
    const t = Math.min(1, Math.max(0, at));
    const spot =
      along === "x" ? { ...end, x: end.x + t } : { ...end, z: end.z + t };
    const gap = Math.hypot(spot.x - x, spot.z - z);
    if (gap < far) {
      far = gap;
      best = { ...spot, y: from + (to - from) * t + TOP };
    }
  }
  return best;
}

/**
 * Ce qui arrête un corps, jamais une balle. En pente, un bloc par marche de 30 cm : de
 * partout, on trouve de quoi la chevaucher (sim/vault.ts).
 */
export function fenceBlocks(lattice: Lattice): Block[] {
  const blocks: { along: string; min: number[]; max: number[] }[] = [];
  for (const { x, z, along, from, to } of metresOf(lattice)) {
    const parts = Math.max(1, Math.ceil(Math.abs(to - from) / STEP - 1e-6));
    const k = along === "x" ? 0 : 2;
    for (let n = 0; n < parts; n++) {
      const [a, b] = [n, n + 1].map((t) => from + ((to - from) * t) / parts);
      const min = [x, Math.min(a!, b!) - SUNK, z];
      const max = [x, (a! + b!) / 2 + TOP, z];
      min[k]! += n / parts;
      max[k]! += (n + 1) / parts;
      min[2 - k]! -= THICK / 2;
      max[2 - k]! += THICK / 2;
      const last = blocks.at(-1);
      // (à plat, tout un côté n'est qu'un bloc)
      const goesOn =
        last?.along === along &&
        Math.abs(last.max[k]! - min[k]!) < 1e-6 &&
        [last.min[1]! - min[1]!, last.max[1]! - max[1]!].every(
          (gap) => Math.abs(gap) < 1e-6,
        ) &&
        last.min[2 - k] === min[2 - k];
      if (goesOn) {
        last.max[k] = max[k]!;
      } else {
        blocks.push({ along, min, max });
      }
    }
  }
  return blocks.map(({ min, max }) => ({
    ...{ look: "plank", hidden: true, open: true },
    min: min as [number, number, number],
    max: max as [number, number, number],
  }));
}

const URBAN: ReadonlySet<Horizon> = new Set<Horizon>([
  "tower",
  "avenue",
  "alley",
]);
const YARD = dressOf({ dress: "yard" });
const RAILED: Dress = {
  ...YARD,
  paints: { ...YARD.paints, iron: ["iron", "#59616c"] },
};

/** Du bois au ranch, une grille de fer en ville (railing.ts) */
export const fenceKind = (plan: Pick<Blueprint, "mood">) =>
  URBAN.has(horizonOf(plan)) ? "grille" : "cloture";
export const fenceDress = (plan: Pick<Blueprint, "mood">): Dress =>
  URBAN.has(horizonOf(plan)) ? RAILED : YARD;

/** Où se posent ses morceaux : des lisses à chaque mètre, un poteau à chaque bout */
export function fencePieces(
  lattice: Pick<Grid, GridUse>,
): Pick<Placed, "piece" | "x" | "y" | "z" | "turn">[] {
  const rails: Pick<Placed, "piece" | "x" | "y" | "z" | "turn">[] = [];
  const kind = fenceKind(lattice.plan);
  const posts = new Map<string, (typeof rails)[number]>();
  const post = (x: number, y: number, z: number) => {
    const key = `${x},${z},${Math.round(y / SAME)}`;
    if (!posts.has(key)) {
      posts.set(key, { piece: `${kind}-poteau`, x, y, z, turn: 0 });
    }
  };
  for (const { x, z, along, from, to } of metresOf(lattice)) {
    // (un quart de tour les couche vers le nord : on part de l'autre bout)
    const [y, end, turn] =
      along === "x" ? ([from, to, 0] as const) : ([to, from, 90] as const);
    const rise = Math.round(100 * (end - y));
    const [far, deep] = along === "x" ? [x + 1, z] : [x, z + 1];
    rails.push({
      ...{ piece: `${kind}-lisses:${rise}`, x, y, turn },
      z: along === "x" ? z : deep,
    });
    post(x, from, z);
    post(far, to, deep);
  }
  return [...rails, ...posts.values()];
}

const made = new WeakMap<Kit, Map<string, readonly KitPart[] | undefined>>();

/** Le poteau de la clôture du bord, ou ses lisses, inclinées d'autant de centimètres */
export function fenceParts(
  kit: Kit,
  name: string,
): readonly KitPart[] | undefined {
  if (!name.startsWith("cloture-")) {
    return undefined;
  }
  let known = made.get(kit);
  if (!known) {
    made.set(kit, (known = new Map()));
  }
  if (!known.has(name)) {
    const [kind, rise = 0] = name.split(":") as [string, number?];
    const whole = kit.get("cloture");
    known.set(
      name,
      whole?.map((part) =>
        kind === "cloture-poteau"
          ? pick(part, false)
          : tilted(pick(part, true), Number(rise) / 100),
      ),
    );
  }
  return known.get(name);
}

/** Les triangles des lisses, qui font tout le mètre ; ou ceux du poteau */
function pick(part: KitPart, rails: boolean): KitPart {
  const { index, places } = part;
  const kept: number[] = [];
  for (let t = 0; t < index.length; t += 3) {
    const corners = [index[t]!, index[t + 1]!, index[t + 2]!];
    if (corners.some((c) => places[3 * c]! > 0.5) === rails) {
      kept.push(...corners);
    }
  }
  return { ...part, index: Uint32Array.from(kept) };
}

function tilted(part: KitPart, rise: number): KitPart {
  if (rise === 0) {
    return part;
  }
  const [places, normals] = [part.places.slice(), part.normals.slice()];
  for (let i = 0; i < 3 * part.count; i += 3) {
    places[i + 1]! += rise * places[i]!;
    const [nx, ny, nz] = [
      normals[i]! - rise * normals[i + 1]!,
      ...[normals[i + 1]!, normals[i + 2]!],
    ] as [number, number, number];
    const long = Math.hypot(nx, ny, nz);
    normals.set([nx / long, ny / long, nz / long], i);
  }
  return { ...part, places, normals };
}
