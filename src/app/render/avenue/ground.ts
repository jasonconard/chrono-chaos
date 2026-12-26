import { SIDES, type Side } from "../../craft/blueprint";
import { CLIFF } from "../../craft/rims";
import { createRng } from "../../sim/rng";
import type { Edges } from "../desert";
import type { Model } from "../horizon-file";
import type { Earth } from "../horizon-ground";
import type { Site } from "../horizon-site";
import {
  type Block,
  CURB,
  type Edge,
  LOW,
  Lot,
  ROADS,
  WALK,
  edgeOf,
  grown,
} from "./lot";
import { Tiler } from "./tiler";

/** Le sol va plus loin que ce qu'on voit (m) */
const REACH = 140;
/** Un rez-de-chaussée (m) : deux travées, sa hauteur, et ce qu'on voit de son toit */
const SHOP = { wide: 9.2, high: 4.6, deep: 4 } as const;
/** Passé un croisement, des boutiques jusque-là seulement : après, c'est trop loin (m) */
const ROUND = 26;
const SHOPS = 5;
/** Un trait de peinture au-dessus de la chaussée (m) : plus près, il scintille de loin */
const PAINT = LOW + 0.04;
/** Entre deux voies : un tiret tous les onze mètres (m) */
const DASH = { long: 3, every: 11, wide: 0.16, far: 55 } as const;
/** Un passage pour piétons, à chaque coin du pâté (m) */
const CROSSING = { wide: 3.6, stripes: 4, corner: 0.8 } as const;
/** La palissade du chantier (m) */
const BOARDS = 2;

const TILES = {
  ...{ walk: [16, WALK], wall: [20, 9], soil: [18, 13] },
  ...{ boards: [20, BOARDS], roof: [28, SHOP.deep] },
} as const satisfies Record<string, readonly [number, number]>;

/** Un rectangle debout, sur le côté d'un autre, de `from` à `to` et d'une hauteur à l'autre */
function upright(
  { at }: Edge,
  [from, to]: readonly [number, number],
  deep: number,
  [low, high]: readonly [number, number],
) {
  const [[ax, az], [bx, bz]] = [at(from, deep), at(to, deep)];
  return [
    ...([
      [ax, low, az],
      [bx, low, bz],
      [bx, high, bz],
      [ax, high, az],
    ] as const),
  ] as const;
}

/** Un rectangle à plat, le long du côté d'un autre */
function lying(
  { at }: Edge,
  [from, to]: readonly [number, number],
  [near, far]: readonly [number, number],
  y: number,
) {
  const [[ax, az], [bx, bz]] = [at(from, near), at(to, near)];
  const [[cx, cz], [dx, dz]] = [at(to, far), at(from, far)];
  return [
    ...([
      [ax, y, az],
      [bx, y, bz],
      [cx, y, cz],
      [dx, y, dz],
    ] as const),
  ] as const;
}

/** Un trottoir le long de ces côtés ; le nord et le sud prennent les coins */
function pave(
  tiler: Tiler,
  edges: Edges,
  streets: readonly Side[],
  deep: number,
): void {
  for (const side of streets) {
    const edge = edgeOf(edges, side);
    const across = side === "n" || side === "s";
    const cut = (next: Side) => (!across && streets.includes(next) ? deep : 0);
    const run = [cut(edge.before), edge.long - cut(edge.after)] as const;
    const walk = lying(edge, run, [0, deep], 0);
    tiler.cover("trottoir", walk, [TILES.walk[0], deep]);
    const curb = upright(edge, [0, edge.long], 0, [LOW, 0]);
    tiler.cover("bordure", curb);
  }
}

/** Les rez-de-chaussée d'un pâté : des boutiques, des halls, des rideaux de fer */
function shops(tiler: Tiler, block: Block, rng: () => number): void {
  const front = grown(block.edges, (side) =>
    block.streets.includes(side) ? -WALK : 0,
  );
  const pick = () => `rez${Math.floor(rng() * SHOPS)}`;
  for (const side of block.streets) {
    const edge = edgeOf(front, side);
    const main = block.straight && side === block.faces;
    // (ailleurs, on part du coin le plus proche de la carte)
    const near = block.streets.includes(edge.before) ? 0 : edge.long - ROUND;
    const run = main
      ? ([0, edge.long] as const)
      : ([Math.max(0, near), Math.min(edge.long, near + ROUND)] as const);
    if (edge.long > 0 && run[1] > run[0]) {
      const wall = upright(edge, run, 0, [0, SHOP.high]);
      tiler.cover(pick, wall, [SHOP.wide, SHOP.high]);
      const roof = lying(edge, run, [0, SHOP.deep], SHOP.high);
      tiler.cover("terrasse", roof, TILES.roof);
    }
  }
}

/** La fosse de chantier, du côté de chaque vide : son fond, ses parois, et sa palissade */
function dig(tiler: Tiler, lot: Lot): void {
  const { site, pit } = lot;
  const { edges, open } = site;
  if (open.length === 0) {
    return;
  }
  // (le nord et le sud prennent les coins)
  const floors: Edges[] = open.map(
    (side) =>
      ({
        n: { ...pit, front: edges.back },
        s: { ...pit, back: edges.front },
        w: { ...edges, left: pit.left, right: edges.left },
        e: { ...edges, left: edges.right, right: pit.right },
      })[side],
  );
  for (const floor of floors) {
    const edge = edgeOf(floor, "s");
    const deep = [0, floor.front - floor.back] as const;
    tiler.cover(
      ...(["terre", lying(edge, [0, edge.long], deep, -CLIFF)] as const),
      TILES.soil,
    );
  }
  for (const side of SIDES) {
    // Sous la carte : la paroi tourne le dos à la carte
    const own = edgeOf(edges, side);
    if (lot.opens(side)) {
      const wall = upright(own, [0, own.long], 0, [-CLIFF, -0.02]);
      tiler.cover("paroi", wall, TILES.wall);
    }
    // En face : elle la regarde. D'un côté fermé, il n'y en a qu'au-delà des coins
    const far = edgeOf(pit, side);
    const past = (next: Side) => (lot.opens(next) ? lot.gap(next) - CURB : 0);
    const runs = lot.opens(side)
      ? [[0, far.long] as const]
      : [
          [0, past(far.before)] as const,
          [far.long - past(far.after), far.long] as const,
        ];
    for (const [from, to] of runs) {
      const back = [to, from] as const;
      const wall = upright(far, back, 0, [-CLIFF, 0]);
      tiler.cover("paroi", wall, TILES.wall);
      const boards = upright(far, back, 0, [0, BOARDS]);
      tiler.cover("palissade", boards, TILES.boards);
    }
  }
}

/** Les traits de la chaussée : entre les voies, et les passages pour piétons */
function mark(tiler: Tiler, lot: Lot): void {
  const { inner } = lot;
  for (const side of SIDES) {
    const wide = ROADS[side];
    const edge = edgeOf(inner, side);
    const middle = edge.long / 2;
    const line = (from: number, to: number, out: number) => {
      const across = [-out - DASH.wide / 2, -out + DASH.wide / 2] as const;
      tiler.cover("ligne", lying(edge, [from, to], across, PAINT));
    };
    const { corner, wide: long, stripes } = CROSSING;
    const stops = [corner, edge.long - corner - long];
    /** Rien ne se peint sur un passage, ni au milieu d'un croisement */
    const free = (from: number, to: number) => {
      const past = (next: Side) => ROADS[next];
      return (
        (from > corner + long + 1 && to < edge.long - corner - long - 1) ||
        to < -past(edge.before) - 1 ||
        from > edge.long + past(edge.after) + 1
      );
    };
    const dashes = (out: number) => {
      const count = Math.floor(DASH.far / DASH.every);
      for (let k = -count; k <= count; k++) {
        const from = middle + k * DASH.every - DASH.long / 2;
        if (free(from, from + DASH.long)) {
          line(from, from + DASH.long, out);
        }
      }
    };
    if (wide > 10) {
      dashes(wide / 4);
      dashes((3 * wide) / 4);
      // (une double ligne au milieu, d'un croisement à l'autre)
      const ends = [
        ...([
          [corner + long + 1, edge.long - corner - long - 1],
          [-DASH.far, -ROADS[edge.before] - 1],
          [edge.long + ROADS[edge.after] + 1, edge.long + DASH.far],
        ] as const),
      ];
      for (const [from, to] of ends) {
        for (const off of [-0.2, 0.2]) {
          line(from, to, wide / 2 + off);
        }
      }
    } else {
      dashes(wide / 2);
    }
    for (const from of stops) {
      // (les bandes suivent les autos : la largeur du carreau traverse la rue)
      const [[ax, az], [bx, bz]] = [edge.at(from, 0), edge.at(from, -wide)];
      const [cx, cz] = edge.at(from + long, -wide);
      const [dx, dz] = edge.at(from + long, 0);
      tiler.cover(
        "passage",
        [
          [ax, PAINT, az],
          [bx, PAINT, bz],
          [cx, PAINT, cz],
          [dx, PAINT, dz],
        ],
        [stripes, long],
      );
    }
  }
}

/** Les chaussées, et le sol derrière les façades : le même bitume que la carte */
function roadsOf(lot: Lot): Earth {
  const places: number[] = [];
  const index: number[] = [];
  const flat = ({ left, right, back, front }: Edges, y: number) => {
    if (right > left && front > back) {
      const a = places.length / 3;
      places.push(left, y, back, left, y, front);
      places.push(right, y, front, right, y, back);
      index.push(a, a + 1, a + 2, a, a + 2, a + 3);
    }
  };
  const { inner, outer, site, blocks } = lot;
  const [mx, mz] = site.middle;
  const square = (r: number): Edges => ({
    ...{ left: mx - r, right: mx + r, back: mz - r, front: mz + r },
  });
  const far = square(lot.far);
  // (au-delà des derniers pâtés, rien que du bitume, dans la brume)
  const end = square(REACH);
  flat({ ...end, front: far.back }, LOW);
  flat({ ...end, back: far.front }, LOW);
  flat({ ...far, left: end.left, right: far.left }, LOW);
  flat({ ...far, left: far.right, right: end.right }, LOW);
  // (d'est en ouest, les rues passent d'un trait ; les deux autres s'y arrêtent)
  flat({ ...far, back: outer.back, front: inner.back }, LOW);
  flat({ ...far, back: inner.front, front: outer.front }, LOW);
  for (const [left, right] of [
    [outer.left, inner.left],
    [inner.right, outer.right],
  ] as const) {
    flat({ left, right, back: far.back, front: outer.back }, LOW);
    flat({ left, right, back: inner.back, front: inner.front }, LOW);
    flat({ left, right, back: outer.front, front: far.front }, LOW);
  }
  for (const { edges, streets } of blocks) {
    const behind = grown(edges, (side) => (streets.includes(side) ? -WALK : 0));
    flat(behind, 0);
  }
  return { places: new Float32Array(places), index: new Uint32Array(index) };
}

/** Tout ce qui est à plat ou debout autour de la carte, sans les objets */
export function groundOf(
  site: Site,
  models: ReadonlyMap<string, Model>,
): { readonly roads: Earth; readonly tiles: Model } {
  const lot = new Lot(site);
  const tiler = new Tiler(models);
  const rng = createRng(23);
  pave(tiler, lot.inner, SIDES, CURB);
  for (const block of lot.blocks) {
    pave(tiler, block.edges, block.streets, WALK);
    shops(tiler, block, rng);
  }
  dig(tiler, lot);
  mark(tiler, lot);
  return { roads: roadsOf(lot), tiles: tiler.done() };
}
