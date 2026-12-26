import type { Block } from "./room";

/** Côté d'un carreau (m) */
const SIDE = 4;
/** En dessous, tout regarder coûte moins cher */
const FEW = 40;

interface Tiles {
  readonly x0: number;
  readonly z0: number;
  readonly w: number;
  readonly d: number;
  /** Les rangs des blocs de chaque carreau */
  readonly lists: readonly (readonly number[])[];
  /** Le dernier rayon qui a regardé chaque bloc */
  readonly seen: Int32Array;
  ray: number;
}

const known = new WeakMap<readonly Block[], Tiles>();

function tilesOf(blocks: readonly Block[]): Tiles {
  let tiles = known.get(blocks);
  if (!tiles) {
    // (un cheveu de plus : aucun bloc ne finit pile au bord)
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
    // (ce qui bouge compte partout où il passe)
    const whole = blocks.map((block) => block.sweep ?? block);
    for (const { min, max } of whole) {
      [x0, z0] = [Math.min(x0, min[0]), Math.min(z0, min[2])];
      [x1, z1] = [Math.max(x1, max[0]), Math.max(z1, max[2])];
    }
    [x0, z0] = [x0 - 0.01, z0 - 0.01];
    const w = Math.floor((x1 - x0) / SIDE) + 1;
    const d = Math.floor((z1 - z0) / SIDE) + 1;
    const lists = Array.from({ length: w * d }, (): number[] => []);
    whole.forEach(({ min, max }, at) => {
      const [i0, i1] = [min[0], max[0]].map((v) => Math.floor((v - x0) / SIDE));
      const [j0, j1] = [min[2], max[2]].map((v) => Math.floor((v - z0) / SIDE));
      for (let j = j0!; j <= j1!; j++) {
        for (let i = i0!; i <= i1!; i++) {
          lists[j * w + i]!.push(at);
        }
      }
    });
    const seen = new Int32Array(blocks.length);
    tiles = { x0, z0, w, d, lists, seen, ray: 0 };
    known.set(blocks, tiles);
  }
  return tiles;
}

/** Un départ et une direction, vus de haut */
interface Line {
  readonly x: number;
  readonly z: number;
  readonly dx: number;
  readonly dz: number;
}

/**
 * Montre les blocs qu'un rayon peut toucher, du plus près au plus loin, à un carreau
 * près. `look` rend la distance au-delà de laquelle plus rien ne compte. Le rangement
 * est gardé : une arène ne change jamais ses blocs.
 */
export function eachAlong(
  blocks: readonly Block[],
  { x, z, dx, dz }: Line,
  range: number,
  look: (block: Block) => number,
): void {
  if (blocks.length <= FEW) {
    for (const block of blocks) {
      look(block);
    }
    return;
  }
  const tiles = tilesOf(blocks);
  const { x0, z0, w, d, lists, seen } = tiles;
  const ray = ++tiles.ray;
  // La part du rayon au-dessus des carreaux
  let from = 0;
  let to = range;
  for (const [at, way, long] of [
    [x - x0, dx, w * SIDE],
    [z - z0, dz, d * SIDE],
  ] as const) {
    if (Math.abs(way) < 1e-9) {
      if (at < 0 || at > long) {
        return;
      }
      continue;
    }
    const [a, b] = [-at / way, (long - at) / way];
    from = Math.max(from, Math.min(a, b));
    to = Math.min(to, Math.max(a, b));
  }
  if (from > to) {
    return;
  }
  const start = (at: number, count: number) =>
    Math.min(count - 1, Math.max(0, Math.floor(at / SIDE)));
  let i = start(x - x0 + dx * from, w);
  let j = start(z - z0 + dz * from, d);
  const [si, sj] = [dx > 0 ? 1 : -1, dz > 0 ? 1 : -1];
  const edge = (at: number, way: number, cell: number, step: number) =>
    Math.abs(way) < 1e-9
      ? Infinity
      : ((cell + (step > 0 ? 1 : 0)) * SIDE - at) / way;
  let ti = edge(x - x0, dx, i, si);
  let tj = edge(z - z0, dz, j, sj);
  let far = range;
  while (i >= 0 && j >= 0 && i < w && j < d) {
    for (const at of lists[j * w + i]!) {
      if (seen[at] !== ray) {
        seen[at] = ray;
        far = look(blocks[at]!);
      }
    }
    const out = Math.min(ti, tj);
    if (far <= out || out > to) {
      return;
    }
    if (ti <= tj) {
      i += si;
      ti += Math.abs(SIDE / dx);
    } else {
      j += sj;
      tj += Math.abs(SIDE / dz);
    }
  }
}
