import type { Horizon, Side } from "../craft/blueprint";
import { CLIFF, chance } from "../craft/rims";
import type { Edges } from "./desert";

/** La rue, sous la tour : son toit est à une vingtaine d'étages (m) */
export const STREET = -76;
/** Sur un toit, ce qui dépasse derrière une clôture, un mur ou des rochers (m) */
export const LEDGE = 2.5;
/** Les objets les plus loin, depuis le milieu : au-delà, la caméra ne voit plus rien (m) */
export const FAR = 112;

/** De combien le sol ondule au loin (m), et sur quelle largeur (m) */
const WAVES: Readonly<Record<Horizon, readonly [high: number, wide: number]>> =
  {
    ...{ town: [3.2, 14], castle: [5, 24], tower: [0, 1] },
    ...{ alley: [0, 1], planet: [5, 20], manor: [6, 26], avenue: [0, 1] },
  };

/** De -1 à 1, sans à-coup d'un point à l'autre */
function noise(x: number, z: number, seed: number): number {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const ease = (t: number) => t * t * (3 - 2 * t);
  const [u, v] = [ease(x - i), ease(z - j)];
  const at = (a: number, b: number) =>
    chance((i + a) * 73_856_093 + seed, (j + b) * 19_349_663);
  const mix = (a: number, b: number, k: number) => a + (b - a) * k;
  return 2 * mix(mix(at(0, 0), at(1, 0), u), mix(at(0, 1), at(1, 1), u), v) - 1;
}

const DRIFT: Readonly<Record<Side, number>> = { n: 11, s: 23, w: 37, e: 51 };
/** Où l'escarpement ondule le plus : jamais vers la carte (m) */
const MEANDER = 11;

/** Un point du tour d'une carte, et la direction qui s'en éloigne */
export interface Step {
  readonly x: number;
  readonly z: number;
  readonly out: readonly [x: number, z: number];
}

/** Le sol autour d'une carte : son relief, ses côtés en contrebas, et comment en faire le tour */
export class Site {
  readonly middle: readonly [x: number, z: number];

  constructor(
    readonly era: Horizon,
    readonly edges: Edges,
    /** Les côtés d'où l'on tombe */
    readonly open: readonly Side[],
  ) {
    const { left, right, back, front } = edges;
    this.middle = [(left + right) / 2, (back + front) / 2];
  }

  /** De combien ce point est au-delà de la ligne de ce côté (m) ; négatif : en deçà */
  beyond(side: Side, x: number, z: number): number {
    const { left, right, back, front } = this.edges;
    return { n: back - z, s: z - front, w: left - x, e: x - right }[side];
  }

  /** À quelle distance de la carte (m) */
  gap(x: number, z: number): number {
    const { left, right, back, front } = this.edges;
    return Math.hypot(
      Math.max(left - x, x - right, 0),
      Math.max(back - z, z - front, 0),
    );
  }

  /** L'escarpement prolonge le bord d'un vide, puis s'en écarte (m) */
  drift(side: Side, x: number, z: number): number {
    const across = side === "n" || side === "s";
    const { left, right, back, front } = this.edges;
    const [at, low, high] = across ? [x, left, right] : [z, back, front];
    const past = Math.max(low - at, at - high, 0);
    const wave = 0.5 + 0.5 * noise(at / 17, 0.5, DRIFT[side]);
    return Math.min(1, past / 24) * MEANDER * wave;
  }

  /** De combien ce point est au-delà d'un escarpement (m) ; le plus avancé des vides */
  past(x: number, z: number): number {
    return Math.max(
      -Infinity,
      ...this.open.map(
        (side) => this.beyond(side, x, z) - this.drift(side, x, z),
      ),
    );
  }

  /** L'ondulation du sol, nulle près de la carte */
  wave(x: number, z: number): number {
    const [high, wide] = WAVES[this.era];
    const far = Math.min(1, Math.max(0, this.gap(x, z) - 8) / 45);
    const both =
      noise(x / wide, z / wide, 7) + 0.4 * noise(x / 9 + 40, z / 9, 9);
    // (le bois monte autour du manoir, comme sa lande)
    const slope = this.era === "manor" ? 6 * far * far : 0;
    return far * high * (0.35 + 0.65 * both) + slope;
  }

  /** La hauteur du sol à cet endroit (m) */
  ground(x: number, z: number): number {
    if (this.era === "tower") {
      return STREET;
    }
    return this.wave(x, z) - (this.past(x, z) > 0 ? CLIFF : 0);
  }

  /** Rien de plus près de la carte, ni en travers d'un escarpement */
  clear(x: number, z: number, reach: number, margin: number): boolean {
    if (this.gap(x, z) < reach + margin) {
      return false;
    }
    const past = this.past(x, z);
    return this.era === "tower" || past < -reach || past > reach + 5;
  }

  /** Le tour de la carte à cette distance (m) : des lignes droites et des coins ronds */
  walk(gap: number): { readonly long: number; at(s: number): Step } {
    const { left, right, back, front } = this.edges;
    const [w, d] = [right - left, front - back];
    const arc = (gap * Math.PI) / 2;
    // (du nord vers l'est, puis le sud et l'ouest)
    const legs = [w, arc, d, arc, w, arc, d, arc];
    const long = legs.reduce((sum, one) => sum + one, 0);
    const corners = [
      ...([
        [left, back],
        [right, back],
        [right, front],
        [left, front],
      ] as const),
    ];
    return {
      long,
      at: (s) => {
        let rest = ((s % long) + long) % long;
        let leg = 0;
        while (leg < 7 && rest >= legs[leg]!) {
          rest -= legs[leg++]!;
        }
        const side = leg >> 1;
        const quarter = side * (Math.PI / 2);
        const turned = leg % 2 ? quarter + rest / Math.max(gap, 1e-6) : quarter;
        const out = [Math.sin(turned), -Math.cos(turned)] as const;
        const [cx, cz] = corners[(side + (leg % 2)) % 4]!;
        const along = leg % 2 ? 0 : rest;
        return {
          x: cx + out[0] * gap + Math.cos(quarter) * along,
          z: cz + out[1] * gap + Math.sin(quarter) * along,
          out,
        };
      },
    };
  }
}
