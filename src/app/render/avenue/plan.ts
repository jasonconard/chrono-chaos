import { SIDES } from "../../craft/blueprint";
import { CLIFF } from "../../craft/rims";
import type { Planter } from "../horizon-layout";
import { FAR } from "../horizon-site";
import {
  type Block,
  type Edge,
  LOW,
  Lot,
  PIT,
  ROADS,
  WALK,
  edgeOf,
  grown,
} from "./lot";

/** Des façades au rez-de-chaussée, qui avance un peu (m) */
const SETBACK = 0.6;
/** D'un rang d'immeubles au suivant (m) */
const ROW = 17.6;
/** Entre deux immeubles (m) */
const JOINT = 0.5;
/**
 * Rang après rang : les noms possibles, et la part qu'on en bâtit. De la rue, le premier
 * cache presque tout : on ne voit du reste que ce qui dépasse.
 */
const ROWS = [
  { kinds: ["bas"], share: 1 },
  { kinds: ["mi", "bas"], share: 0.75 },
  { kinds: ["haut", "mi"], share: 0.8 },
  { kinds: ["haut"], share: 0.55 },
] as const;
/**
 * Les immeubles à enseigne, et où est la leur dans le fichier (m) : on les enfonce jusqu'à
 * ce qu'elle soit au-dessus des boutiques. Les quatre larges d'abord, face à la carte.
 */
const SIGNS = [
  ...([
    ["enseigne1", 86],
    ["enseigne2", 72],
    ["enseigne3", 60],
    ["enseigne5", 70],
    ["enseigne0", 74],
    ["enseigne4", 62],
    ["enseigne6", 52],
  ] as const),
] as const;
const SIGN_HIGH = 11;
/** Une grue tourne au-dessus de la ville, sur son immeuble */
const CRANE = "grue";
/** Une place de stationnement, et ce qui reste libre près d'un croisement (m) */
const SLOT = 6.2;
const CORNER = 6;
/** Les néons s'accrochent au bandeau des boutiques (m) */
const NEON = 3.4;

/** La ville vue de la rue : des pâtés serrés, des autos garées, et un chantier s'il y a un vide */
export function avenue(p: Planter): void {
  const lot = new Lot(p.site);
  build(p, lot);
  close(p, lot);
  park(p, lot);
  light(p, lot);
  if (p.site.open.length > 0) {
    dig(p);
  }
}

/** Des rangs d'immeubles dans chaque pâté, qui regardent tous la carte */
function build(p: Planter, lot: Lot): void {
  const [mx, mz] = p.site.middle;
  const signs = [...SIGNS];
  let crane = false;
  // (derrière une fosse, la ville est plus loin : on en voit moins)
  const dense = p.site.open.length > 0 ? 0.4 : 1;
  // (les pâtés d'en face d'abord : les enseignes larges sont pour eux)
  const blocks = [...lot.blocks].sort(
    (a, b) => Number(b.straight) - Number(a.straight),
  );
  for (const block of blocks) {
    const inside = grown(block.edges, (side) =>
      block.streets.includes(side) ? -WALK - SETBACK : 0,
    );
    const edge = edgeOf(inside, block.faces);
    const rows = Math.floor((depthOf(block) - WALK - SETBACK) / ROW);
    ROWS.slice(0, rows).forEach(({ kinds, share }, row) => {
      const sign = row === 0 ? signs.find((one) => fits(p, one, edge)) : null;
      const names = lineOf(p, kinds, edge.long, sign ? [sign[0]] : []);
      if (sign) {
        // (au milieu en face de la carte ; dans un coin, près du croisement)
        signs.splice(signs.indexOf(sign), 1);
        const near = block.streets.includes(edge.before) ? 0 : names.length;
        names.splice(block.straight ? names.length >> 1 : near, 0, sign[0]);
      }
      // Ce qui reste de place se répartit entre eux
      const slack = (edge.long - longOf(p, names)) / names.length;
      let run = slack / 2;
      for (const name of names) {
        const { left, right, front } = p.prop(name).box;
        const [x, z] = edge.at(run - left, row * ROW + front);
        run += right - left + JOINT + slack;
        if (name === sign?.[0]) {
          p.put(name, x, z, edge.turn, SIGN_HIGH - sign[1]);
        } else if (
          row === 0 ||
          (Math.hypot(x - mx, z - mz) < FAR && p.rng() < share * dense)
        ) {
          const own = !crane && row === 2;
          crane ||= own;
          p.put(own ? CRANE : name, x, z, edge.turn, 0);
        }
      }
    });
  }
}

/** Ce que ces immeubles prennent de place, côte à côte (m) */
const longOf = (p: Planter, names: readonly string[]): number =>
  names.reduce(
    (sum, name) => {
      const { left, right } = p.prop(name).box;
      return sum + right - left;
    },
    JOINT * (names.length - 1),
  );

/** Un immeuble à enseigne tient-il à lui seul sur cette longueur ? */
const fits = (
  p: Planter,
  [name]: (typeof SIGNS)[number],
  { long }: Edge,
): boolean => longOf(p, [name]) <= long;

/**
 * Autant d'immeubles qu'il en tient sur cette longueur, à côté de ceux-ci ; le premier genre
 * est le plus courant.
 */
function lineOf(
  p: Planter,
  kinds: readonly string[],
  long: number,
  beside: readonly string[],
): string[] {
  const names: string[] = [];
  for (let misses = 0; misses < 12;) {
    const name = p.any(kinds[p.rng() < 0.75 ? 0 : kinds.length - 1]!);
    if (longOf(p, [...beside, ...names, name]) <= long) {
      names.push(name);
    } else {
      misses++;
    }
  }
  return names;
}

/** De la rue au fond d'un pâté (m) */
function depthOf({ edges, faces }: Block): number {
  const { left, right, back, front } = edges;
  return faces === "n" || faces === "s" ? front - back : right - left;
}

/** Une tour ferme chaque rue, à ses deux bouts */
function close(p: Planter, lot: Lot): void {
  const [mx, mz] = p.site.middle;
  for (const side of SIDES) {
    const edge = edgeOf(lot.inner, side);
    const [x, z] = edge.at(0, -ROADS[side] / 2);
    const across = side === "n" || side === "s";
    for (const way of [-1, 1]) {
      const name = p.any("haut");
      const { front } = p.prop(name).box;
      const far = way * (lot.far + 2 + front);
      if (across) {
        p.put(name, mx + far, z, (-way * Math.PI) / 2, 0);
      } else {
        p.put(name, x, mz + far, way > 0 ? Math.PI : 0, 0);
      }
    }
  }
}

/** Des autos garées le long des trottoirs, jamais sur un passage pour piétons */
function park(p: Planter, lot: Lot): void {
  const { rng } = p;
  for (const side of SIDES) {
    const edge = edgeOf(lot.inner, side);
    const wide = ROADS[side];
    const room = edge.long - 2 * CORNER;
    const slots = Math.floor(room / SLOT);
    for (const out of [1.2, wide - 1.2]) {
      const free = Array.from({ length: slots }, (_, k) => k);
      const count = Math.min(side === "s" ? 3 : 1, Math.ceil(slots / 2));
      for (let k = 0; k < count; k++) {
        const [slot] = free.splice(Math.floor(rng() * free.length), 1);
        const run = CORNER + (slot! + 0.5) * (room / slots);
        const [x, z] = edge.at(run + (rng() - 0.5) * 0.7, -out);
        // (chacune dans le sens de sa voie : on roule à droite)
        const way = out < wide / 2 ? 0 : Math.PI;
        p.put(p.any("auto"), x, z, edge.turn + way, LOW);
      }
    }
  }
}

/** Des lampadaires, un feu à chaque coin, et des néons au-dessus des boutiques d'en face */
function light(p: Planter, lot: Lot): void {
  const neons = p.names("neon");
  SIDES.forEach((side, k) => {
    const edge = edgeOf(lot.inner, side);
    const wide = ROADS[side];
    const count = side === "s" ? 4 : 2;
    for (let i = 0; i < count; i++) {
      const run = 6 + ((edge.long - 12) * (i + 0.5)) / count;
      // (un trottoir, puis l'autre : ils se croisent)
      const own = i % 2 === 0;
      const [x, z] = edge.at(run, own ? 0.4 : -wide - 0.4);
      p.put("lampadaire", x, z, edge.turn + (own ? 0 : Math.PI), 0);
    }
    const [x, z] = edge.at(0.5, 0.5);
    // (son feu vers la carte : de dos, il n'est que noir)
    p.put("signal", x, z, edge.turn + Math.PI, 0);
    for (const [i, part] of (side === "s" ? [0.24, 0.68] : [0.4]).entries()) {
      const [nx, nz] = edge.at(edge.long * part, -wide - WALK);
      const name = neons[(k + i) % neons.length]!;
      p.put(name, nx, nz, edge.turn + Math.PI, NEON);
    }
  });
}

/** Le chantier : une grue, un engin et sa terre dans la première fosse, une pancarte sur chacune */
function dig(p: Planter): void {
  const { site, rng } = p;
  site.open.forEach((side, k) => {
    const edge = edgeOf(site.edges, side);
    const put = (
      name: string,
      [run, out]: readonly [run: number, out: number],
      turn: number,
      y = -CLIFF,
    ) => {
      const [x, z] = edge.at(edge.long * run, -PIT * out);
      p.put(name, x, z, edge.turn + turn, y);
    };
    if (k === 0) {
      put("potence", [0.24, 0.62], 0);
      put("pelleteuse", [0.72, 0.5], rng() * 1.2);
      put("tas0", [0.86, 0.72], rng() * 6);
      put("tas1", [0.6, 0.74], rng() * 6);
      put("tas1", [0.14, 0.5], rng() * 6);
    }
    // (sur la palissade d'en face, tournée vers la carte)
    put("chantier", [0.5, 0.999], Math.PI, 0.25);
  });
}
