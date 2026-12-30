import type { Block } from "../sim/room";
import {
  type Blueprint,
  type Era,
  FREE_WALL,
  HALF,
  type Horizon,
  type Land,
  type Rect,
  type Rim,
  SIDES,
  type Side,
} from "./blueprint";

/** Le sol où retombent les balles perdues, autour de la carte (m) */
const FAR = 60;
/** Ce qui retient les corps : une clôture, ou l'air au-dessus d'un mur (on saute de haut, m) */
const FENCE = { thick: 0.5, high: 24 } as const;
/** Le mur s'arrête comme un mur libre : son épaisseur (m) */
export const WALL = { thick: 0.5, high: FREE_WALL } as const;
/** Les rochers : leur profondeur, leur largeur et leur hauteur (m) */
export const ROCKS = { thick: 1.5, wide: [1.8, 3.2], high: [2.5, 4] } as const;
/** Du côté du vide, le sol d'en bas (m) */
export const CLIFF = 18;
/**
 * L'escarpement du lointain, du bord au pied : ce qu'il avance, et sa hauteur (m). La
 * falaise d'une carte finit sur ce profil là où un côté fermé lui succède.
 */
export const SCARP = [
  ...([
    [0, 0],
    [0.65, -4.3],
    [1.2, -8],
    [1.7, -12.5],
    [2.55, -CLIFF],
  ] as const),
] as const;
/** Les bots ne marchent pas si près du vide (m) */
export const SHORE = 1;
/** À côté d'un vide, un bord continue d'autant : on ne le contourne pas en sautant (m) */
const WING = 8;

/** Ce qui ferme ce côté */
export const rimOf = ({ edges }: Pick<Blueprint, "edges">, side: Side): Rim =>
  edges?.[side] ?? "fence";

/** Les côtés d'où l'on tombe */
export const voidsOf = (
  plan: Pick<Blueprint, "edges" | "ground">,
): readonly Side[] =>
  plan.ground ? SIDES.filter((side) => rimOf(plan, side) === "void") : [];

/** L'horizon choisi ; le désert, sans réglage */
export const horizonOf = ({ mood }: Pick<Blueprint, "mood">): Horizon =>
  mood?.horizon ?? "town";

/** L'univers de ses matières (bords, falaises, mécanismes) : une avenue est au pied de la tour */
export const eraOf = (plan: Pick<Blueprint, "mood">): Land => {
  const horizon = horizonOf(plan);
  return horizon === "avenue" ? "tower" : horizon;
};

/** L'univers de son sol : une avenue est en bitume */
export const soilEraOf = (plan: Pick<Blueprint, "mood">): Land => {
  const horizon = horizonOf(plan);
  return horizon === "avenue" ? "alley" : horizon;
};

/** L'horizon d'une carte faite sur ce sol : l'asphalte mouillé est celui de l'avenue */
export const horizonOn = (soil: Era): Horizon =>
  soil === "karaoke" ? "avenue" : soil;

/** En ville, un vide a des parois droites, et c'est le lointain qui les dessine */
export const sheer = (horizon: Horizon): boolean =>
  horizon === "tower" || horizon === "avenue";

/** Où commence un bord, au-delà de la ligne du terrain : au nu des murs d'une salle */
const frontOf = (rim: Rim): number => (rim === "fence" ? 0 : HALF);
const thickOf = (rim: Rim): number =>
  rim === "rocks" ? ROCKS.thick : FENCE.thick;

/**
 * Un côté du terrain, vu de dedans : on le suit de gauche à droite (`run`), et on
 * s'éloigne de la carte (`out`).
 */
export interface Flank {
  readonly side: Side;
  readonly rim: Rim;
  /** Où il commence et où il finit, d'un coin à l'autre, bords voisins compris (m) */
  readonly from: number;
  readonly to: number;
  /** Ce qui ferme le côté d'avant et celui d'après, de gauche à droite */
  readonly before: Rim;
  readonly after: Rim;
  /** Le côté d'après */
  readonly next: Side;
  /** Degrés : une pièce posée là regarde la carte */
  readonly turn: 0 | 90 | 180 | 270;
  /** Du côté à la grille */
  readonly at: (run: number, out: number) => readonly [x: number, z: number];
}

/** De gauche à droite, vu de dedans ; et le tour d'une pièce qui regarde la carte */
const FACING = {
  n: { before: "w", after: "e", turn: 0 },
  e: { before: "n", after: "s", turn: 270 },
  s: { before: "e", after: "w", turn: 180 },
  w: { before: "s", after: "n", turn: 90 },
} as const satisfies Record<Side, { before: Side; after: Side; turn: number }>;

/** Les quatre côtés d'un terrain, dans l'ordre nord, sud, ouest, est */
export function flanksOf(
  plan: Pick<Blueprint, "edges">,
  { x, z, w, d }: Rect,
): readonly Flank[] {
  return SIDES.map((side) => {
    const { before, after, turn } = FACING[side];
    const [left, right] = [rimOf(plan, before), rimOf(plan, after)];
    const long = side === "n" || side === "s" ? w : d;
    return {
      ...{ side, turn, next: after, rim: rimOf(plan, side) },
      ...{ before: left, after: right },
      from: -frontOf(left),
      to: long + frontOf(right),
      at: (run, out) =>
        ({
          n: [x + run, z - out] as const,
          s: [x + w - run, z + d + out] as const,
          w: [x - out, z + d - run] as const,
          e: [x + w + out, z + run] as const,
        })[side],
    };
  });
}

/** Un rocher du bord : où il commence, sa largeur, et jusqu'où il arrête les balles (m) */
export interface Rock {
  readonly at: number;
  readonly wide: number;
  readonly high: number;
  /** Ce qui le distingue de tous les autres */
  readonly seed: number;
}

/** De 0 à 1, toujours pareil pour ces deux nombres */
export function chance(a: number, b: number): number {
  let t = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 1, 0xc2b2ae35);
  t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d);
  t = Math.imul(t ^ (t >>> 12), 0x297a2d39);
  return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
}

/** Ce qu'avance l'escarpement à cette hauteur (m) */
export function scarpAt(y: number): number {
  const next = SCARP.findIndex(([, low]) => low <= y);
  if (next <= 0) {
    return next === 0 ? 0 : SCARP.at(-1)![0];
  }
  const [[a, top], [b, low]] = [SCARP[next - 1]!, SCARP[next]!];
  return a + ((b - a) * (y - top)) / (low - top);
}

const cm = (v: number) => Math.round(v * 100) / 100;

/** Les rochers d'un côté : agrandir le terrain en ajoute, sans changer les premiers */
export function rocksOf({ side, from, to }: Flank): readonly Rock[] {
  const own = 1000 * (1 + SIDES.indexOf(side));
  const [narrow, broad] = ROCKS.wide;
  const [low, top] = ROCKS.high;
  const rocks: Rock[] = [];
  let at = from;
  for (let k = 0; at < to - 1e-6; k++) {
    const seed = own + k;
    const wide = cm(narrow + (broad - narrow) * chance(seed, 1));
    const left = to - at;
    // (le dernier prend ce qui reste, sans devenir un caillou)
    const long =
      left < broad ? left : left - wide < narrow ? cm(left / 2) : wide;
    // (un haut, un bas : la crête monte et descend)
    const share = 0.5 * chance(seed, 2) + (k % 2 ? 0.5 : 0);
    rocks.push({ at, wide: long, high: cm(low + (top - low) * share), seed });
    at += long;
  }
  return rocks;
}

/** Le rocher d'un coin, plus haut que ses voisins */
export const cornerRock = (side: Side): Pick<Rock, "high" | "seed"> => {
  const seed = 9000 + SIDES.indexOf(side);
  return { seed, high: cm(3.3 + 0.7 * chance(seed, 2)) };
};

const LOOKS: Readonly<Record<Land, Block["look"]>> = {
  ...{ town: "wall", castle: "stone", tower: "wall" },
  ...{ alley: "stone", planet: "rock", manor: "stone" },
};

/**
 * Les blocs du bord d'un terrain. Tout tient en dehors de la ligne du terrain ; un mur et
 * des rochers arrêtent aussi les balles, jusqu'à la hauteur où on les voit. `bottom` : le
 * dessous de la carte.
 */
export function rimBlocks(plan: Blueprint, bottom: number): readonly Block[] {
  const ground = plan.ground!;
  const era = eraOf(plan);
  const flanks = flanksOf(plan, ground);
  const blocks: Block[] = [];
  const put = (
    { at }: Flank,
    [r0, r1]: readonly [number, number],
    [o0, o1]: readonly [number, number],
    [y0, y1]: readonly [number, number],
    kind: Partial<Block>,
  ) => {
    const [ax, az] = at(r0, o0);
    const [bx, bz] = at(r1, o1);
    const min = [Math.min(ax, bx), y0, Math.min(az, bz)] as const;
    const max = [Math.max(ax, bx), y1, Math.max(az, bz)] as const;
    if (max.every((v, k) => v > min[k]!)) {
      blocks.push({ look: "sand", hidden: true, min, max, ...kind });
    }
  };
  /** Un mur ou un rocher : solide jusqu'en haut, puis de l'air qui retient les corps */
  const solid = (
    flank: Flank,
    run: readonly [number, number],
    out: readonly [number, number],
    high: number,
    look: Block["look"],
  ) => {
    put(flank, run, out, [0, high], { look });
    put(flank, run, out, [high, FENCE.high], { edge: "fence" });
  };

  for (const flank of flanks) {
    const { side, rim, from, to, before, after } = flank;
    if (rim === "void") {
      continue;
    }
    const out = [frontOf(rim), frontOf(rim) + thickOf(rim)] as const;
    const fenced = (next: Rim) => rim === "fence" && next === "fence";
    const across = side === "n" || side === "s";
    if (rim === "fence") {
      // (entre deux clôtures, le coin est à celle du nord ou du sud)
      const more = (next: Rim) => (across && fenced(next) ? FENCE.thick : 0);
      put(
        ...([flank, [from - more(before), to + more(after)], out] as const),
        ...([[0, FENCE.high], { edge: "fence" }] as const),
      );
    } else if (rim === "wall") {
      solid(flank, [from, to], out, WALL.high, LOOKS[era]);
    } else {
      for (const { at, wide, high } of rocksOf(flank)) {
        solid(flank, [at, at + wide], out, high, "rock");
      }
    }
    // Le coin d'après ; chacun a le sien, et celui d'avant est à son voisin
    if (after !== "void" && !fenced(after)) {
      const run = [to, to + thickOf(after)] as const;
      const rocky = rim === "rocks" || after === "rocks";
      const high = rocky ? cornerRock(side).high : WALL.high;
      solid(flank, run, out, high, rocky ? "rock" : LOOKS[era]);
    }
    for (const [next, end, away] of [
      [before, from, -1],
      [after, to, 1],
    ] as const) {
      if (next === "void") {
        const tip = end + away * WING;
        const run = [Math.min(end, tip), Math.max(end, tip)] as const;
        put(flank, run, out, [bottom, FENCE.high], { edge: "fence" });
      }
    }
  }
  beyond(plan, flanks, bottom, put);
  return blocks;
}

/** Le sol autour de la carte : au même niveau, ou tout en bas du côté d'un vide */
function beyond(
  plan: Blueprint,
  flanks: readonly Flank[],
  bottom: number,
  put: (
    flank: Flank,
    run: readonly [number, number],
    out: readonly [number, number],
    high: readonly [number, number],
    kind: Partial<Block>,
  ) => void,
): void {
  // (la tour : un toit, dont rien ne continue le sol)
  const perched = horizonOf(plan) === "tower";
  const far = FAR + FENCE.thick;
  const edge = { edge: "beyond" } as const;
  for (const flank of flanks) {
    const { side, rim } = flank;
    const { w, d } = plan.ground!;
    const across = side === "n" || side === "s";
    const long = across ? w : d;
    const reach = perched ? ROCKS.thick + 1 : far;
    const [low, top] = rim === "void" ? [-CLIFF - 1, -CLIFF] : [bottom, 0];
    if (rim === "void" && perched) {
      continue;
    }
    // Le nord et le sud prennent les coins, sauf là où le voisin est plus bas
    const end = (next: Rim) => {
      const falls = next === "void" && rim !== "void";
      return across && !falls ? reach : HALF;
    };
    // (l'est et l'ouest tombent dans le vide jusqu'au bout, si le coin est resté en haut)
    const run = [-end(flank.before), long + end(flank.after)] as const;
    put(flank, run, [HALF, reach], [low, top], edge);
    if (!across && rim === "void") {
      for (const [next, from, to] of [
        [flank.before, -reach, -HALF],
        [flank.after, long + HALF, long + reach],
      ] as const) {
        if (next !== "void") {
          put(flank, [from, to], [HALF, reach], [low, top], edge);
        }
      }
    }
  }
}

/**
 * Le sol du terrain, coupé près d'un vide : les bots n'y marchent pas, et ne s'y
 * laissent pas pousser par leur propre course (`brink`, sim/room.ts).
 */
export function ashore(blocks: readonly Block[], plan: Blueprint): Block[] {
  const voids = new Set(voidsOf(plan));
  if (voids.size === 0) {
    return [...blocks];
  }
  const { x, z, w, d } = plan.ground!;
  const inner = {
    min: [voids.has("w") ? x + SHORE : -Infinity, 0],
    max: [voids.has("e") ? x + w - SHORE : Infinity, 0],
  };
  inner.min[1] = voids.has("n") ? z + SHORE : -Infinity;
  inner.max[1] = voids.has("s") ? z + d - SHORE : Infinity;
  return blocks.flatMap((block) => {
    if (block.look !== "sand" || block.max[1] !== 0) {
      return [block];
    }
    const parts: Block[] = [];
    let { min, max } = block;
    ([0, 2] as const).forEach((k, n) => {
      const swap = (from: Block["min"], v: number): Block["min"] =>
        k === 0 ? [v, from[1], from[2]] : [from[0], from[1], v];
      const [low, high] = [inner.min[n]!, inner.max[n]!];
      if (min[k] < low) {
        const line = Math.min(low, max[k]);
        parts.push({ ...block, min, max: swap(max, line), brink: true });
        min = swap(min, line);
      }
      if (max[k] > high) {
        const line = Math.max(high, min[k]);
        parts.push({ ...block, min: swap(min, line), max, brink: true });
        max = swap(max, line);
      }
    });
    parts.push({ ...block, min, max });
    return parts.filter((one) =>
      one.max.every((v, axis) => v > one.min[axis]! + 1e-6),
    );
  });
}
