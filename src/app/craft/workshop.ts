import {
  type Cache,
  type Sampling,
  type Samples,
  bounce,
  cacheOf,
  direct,
  samplesOf,
} from "./bake";
import { type Blueprint, type Era, SLAB, STOREY } from "./blueprint";
import { buildRoom, settle, shiftOf } from "./build-room";
import { type Fault, inspect } from "./check";
import { landOf } from "./cliffs";
import { dressOf } from "./dresses";
import { type Wish, invent } from "./invent";
import { type Kit, readKit } from "./kit";
import { type Lamp, lampsOf } from "./lamps";
import { Lattice } from "./lattice";
import { type Shown, modelOf } from "./model";
import { ceilingIn } from "./place-houses";
import { type Placed, placePieces } from "./place-pieces";
import { repair, repairAll } from "./repair";
import { SHAPES } from "./shapes";
import { Tracer } from "./tracer";
import { type Layout, erasOf, layoutOf } from "./sheets";
import { ZONE, type Zone, weld } from "./weld";
import type { Block } from "../sim/room";

type Sun = readonly [number, number, number];

/**
 * Ce qu'on demande à un ouvrier : souder la carte, éclairer un bout de ses points, la
 * maquette de l'éditeur et son contrôle, ou une carte neuve
 */
export type Job =
  | {
      readonly type: "model";
      readonly plan: Blueprint;
      readonly shown: Shown;
      /** Quand il change seulement : l'ouvrier le garde */
      readonly kit?: ArrayBuffer;
    }
  | {
      readonly type: "inspect";
      readonly plan: Blueprint;
    }
  | {
      readonly type: "repair";
      readonly plan: Blueprint;
      /** Nul : tout ce qui peut l'être */
      readonly fault: Fault | null;
    }
  | { readonly type: "invent"; readonly wish: Wish; readonly seed: number }
  | {
      readonly type: "assemble";
      readonly plan: Blueprint;
      /** Quand il change seulement, comme pour la maquette */
      readonly kit?: ArrayBuffer;
      /** Des univers en plus de ceux de la carte, pour y poser autre chose */
      readonly eras?: readonly Era[];
    }
  | {
      readonly type: "scene";
      readonly blocks: readonly Block[];
      readonly samples: Samples;
      readonly lamps: readonly Lamp[];
      readonly sun: Sun;
    }
  | { readonly type: "direct"; readonly from: number; readonly to: number }
  /** Tout le premier passage : chaque ouvrier en tire le même résumé, hors du fil principal */
  | { readonly type: "cache"; readonly first: Float32Array }
  | { readonly type: "bounce"; readonly from: number; readonly to: number };

export interface Assembly extends Sampling {
  readonly zones: readonly Zone[];
  /** Où est chaque planche dans l'image que ces maillages attendent (sheets.ts) */
  readonly layout: Layout;
  /** Le terrain, avec sa propre matière ; dans `of`, il suit les zones */
  readonly ground: Zone;
  /** La roche de ses flancs, s'il est sculpté : la dernière de `of` */
  readonly rock: Zone | null;
  readonly shade: Shade;
  readonly blocks: readonly Block[];
  readonly lamps: readonly Lamp[];
  /** Durées (ms) */
  readonly times: { readonly read: number; readonly weld: number };
}

/** Tout ce qui fait de l'ombre, d'un seul dessin : les blocs, et ce qu'ils ne disent pas */
export type Shade = Pick<Zone, "places" | "index" | "spans">;

/** Une carte soudée et éclairée : ce qu'il faut pour la dessiner, sans rien recalculer */
export interface Baked {
  readonly plan: Blueprint;
  readonly made: Assembly;
  /** La lumière de chaque point (bake.ts) */
  readonly light: Float32Array;
}

/** Les blocs suffisent à leur ombre, ou bien elle ne se verrait pas */
const COVERED = new RegExp(
  "^(mur|facade|bande|sol|plafond|seuil|rive|poutre|escalier|parapet$|angle" +
    "|corniche|volets|faitage|frise|lanterne|chaine|panneau|herbe" +
    // (un bâtiment : ses étages, mais pas son toit)
    "|[a-z]+\\.\\d)",
);

/** Ce qui fait de l'ombre au soleil : tout se redessine à chaque image, on trie */
export function casts(
  lattice: Lattice,
  { piece, dress, x, y, z }: Placed,
): boolean {
  if (COVERED.test(piece)) {
    return false;
  }
  const level = Math.floor(y / STOREY + 1e-3);
  // (une pièce posée est dans le repère du monde)
  const [dx, dz] = shiftOf(lattice);
  const [i, j] = [Math.floor(x - dx), Math.floor(z - dz)];
  const house = lattice.houseAt(level, i, j);
  if (house !== null && !dress && !piece.endsWith(".top")) {
    const home = lattice.plan.houses![house]!;
    return ceilingIn(home, x - dx, y, z - dz) === null;
  }
  const cell = lattice.cell(level, i, j);
  const hall = cell && lattice.halls[cell.hall];
  // (un meuble dans une salle fermée : le soleil n'y entre que par les fenêtres)
  const inside =
    hall && !dressOf(hall).outside && lattice.roofed(level, i, j) && !dress;
  return !inside;
}

/** Les huit coins d'une boîte, un bit par axe, et ses faces vues de dehors */
const FACES = [
  ...[1, 3, 7, 1, 7, 5, 0, 4, 6, 0, 6, 2],
  ...[2, 6, 7, 2, 7, 3, 0, 1, 5, 0, 5, 4],
  ...[4, 5, 7, 4, 7, 6, 0, 2, 3, 0, 3, 1],
] as const;
/** Un bloc rogné par un mur dépasse au plus d'autant de l'objet d'où il vient (m) */
const SNUG = 1e-4;

/** Le rang de l'objet d'où vient chaque bloc ; -1 pour les murs */
function ownersOf(
  { things = [] }: Blueprint,
  [dx, dz]: readonly [number, number],
  blocks: readonly Block[],
): number[] {
  const boxes = things.flatMap((thing, at) =>
    (SHAPES[thing.piece]?.boxes ?? []).map((box) => {
      const [min, max] = settle(box, thing);
      return { at, min, max };
    }),
  );
  return blocks.map(({ min, max }) => {
    const [x, z] = [min[0] - dx, min[2] - dz];
    const owner = boxes.find(
      (box) =>
        x > box.min[0] - SNUG &&
        max[0] - dx < box.max[0] + SNUG &&
        z > box.min[2] - SNUG &&
        max[2] - dz < box.max[2] + SNUG &&
        min[1] > box.min[1] - SNUG &&
        max[1] < box.max[1] + SNUG,
    );
    return owner?.at ?? -1;
  });
}

/** Le dessus d'un terrain en pente : coupé du nord-est au sud-ouest */
const FOLDED = [2, 6, 3, 3, 6, 7] as const;
const CREASED = [...FACES.slice(0, 12), ...FOLDED, ...FACES.slice(18)];

/**
 * Un plancher en l'air. Seules les faces à l'ombre d'un bloc en font : le dessous, ici. Le
 * haut d'un mur dessiné plus haut que ce dessous (un balcon, le plafond d'un bâtiment) est
 * dans l'épaisseur, et prenait le soleil : un filet de lumière. Une face de plus, un peu
 * plus haut, le couvre.
 */
const isFloor = ({ min, max, rise, corners }: Block): boolean =>
  !rise &&
  !corners &&
  min[1] > 1 &&
  max[1] - min[1] > 2 * OVER &&
  max[1] - min[1] < 0.6 &&
  Math.min(max[0] - min[0], max[2] - min[2]) > 0.8;
/**
 * À quelle hauteur de l'épaisseur (m) : plus haut, elle mettrait à l'ombre les toits des
 * bâtiments, dessinés jusqu'à 25 cm sous le dessus de leur bloc
 */
const OVER = 0.14;
/** Une face de plus, par ses quatre coins, tournée vers le côté qu'elle met à l'ombre */
type Quad = readonly (readonly number[])[];
const LID = [0, 1, 3, 0, 3, 2] as const;

/** Le dessous d'un plancher, un peu plus haut (vu de dessous : en x, puis en z) */
const lidOf = ({ min, max }: Block): Quad =>
  [0, 1, 2, 3].map((c) => [
    ...[(c & 1 ? max : min)[0], min[1] + OVER, (c >> 1 ? max : min)[2]],
  ]);

/** Un mur, ou un morceau de mur : assez haut pour qu'un angle se voie (m) */
const TALL = 0.5;
/** De combien il entre chez son voisin (m) : plus que le flou de l'ombre */
const TUCKED = 0.12;
/** Un mur a une ombre de plus, prise dans son épaisseur, d'autant de chaque côté (m) */
const INSIDE = 0.1;
const isWall = ({ min, max, rise, corners, soil }: Block): boolean =>
  !rise && !corners && !soil && max[1] - min[1] > TALL;

/**
 * Les deux grands côtés d'un mur, un peu en dedans. La face qui met un angle à l'ombre y
 * touche le mur éclairé : juste devant elle, le flou de l'ombre trouvait encore le soleil.
 */
function linersOf(block: Block): readonly Quad[] {
  const { min, max } = block;
  return ([0, 2] as const).flatMap((axis) => {
    const thick = max[axis] - min[axis];
    if (!isWall(block) || thick < 0.25 || thick > 0.6) {
      return [];
    }
    return [min[axis] + INSIDE, max[axis] - INSIDE].map((at, far) =>
      [0, 1, 2, 3].map((c) => {
        // (l'ordre des coins dit de quel côté elle est tournée)
        const along = (c & 1) !== +((far === 1) === (axis === 0));
        const spot = [at, (c >> 1 ? max : min)[1], at];
        spot[2 - axis] = (along ? max : min)[2 - axis]!;
        return spot;
      }),
    );
  });
}

/**
 * Deux murs se touchent sans se chevaucher : leurs ombres s'arrêtaient pile dans l'angle, et
 * son bord flou y laissait un filet de soleil. L'ombre de chacun entre un peu dans l'autre,
 * là où il est plein sur toute la hauteur.
 */
function tuck(
  blocks: readonly Block[],
  owners: readonly number[],
): readonly Block[] {
  const fixed = (block: Block, n: number) => owners[n]! < 0 && isWall(block);
  const walls = new Tracer(blocks.filter(fixed));
  return blocks.map((block, n) => {
    if (!fixed(block, n)) {
      return block;
    }
    const { min, max } = block;
    const [low, high] = [[...min], [...max]] as [number[], number[]];
    for (const axis of [0, 2]) {
      const side = 2 - axis;
      const full = (at: number): boolean =>
        [0.02, 0.35, 0.65, 0.98].every((up) =>
          [0.05, 0.95].every((share) => {
            const spot = [0, min[1] + up * (max[1] - min[1]), 0];
            spot[axis] = at;
            spot[side] = min[side]! + share * (max[side]! - min[side]!);
            return walls.inside(spot[0]!, spot[1]!, spot[2]!);
          }),
        );
      low[axis]! -= full(min[axis]! - TUCKED) ? TUCKED : 0;
      high[axis]! += full(max[axis]! + TUCKED) ? TUCKED : 0;
    }
    return { ...block, min: low, max: high } as unknown as Block;
  });
}

/**
 * L'ombre des pièces fines, puis celle des blocs, avec les objets d'où ils viennent, et
 * celle de la roche. D'une pente, le dessus suffit : seules ses faces à l'ombre en font.
 */
function shadeOf(
  fine: Zone | undefined,
  blocks: readonly Block[],
  owners: readonly number[],
  rock: Zone | null,
): Shade {
  const facesOf = ({ soil, corners, look, min }: Block): readonly number[] => {
    if (!corners || (soil && min[1] === -SLAB)) {
      // (au-dessus d'une cave, il en faut aussi le dessous)
      return corners ? CREASED : FACES;
    }
    // (trop raide : dans la roche)
    return look === "rock" ? [] : FOLDED;
  };
  const faces = blocks.map(facesOf);
  // (un objet s'en va avec son ombre : pas de face en plus pour lui)
  const lids = blocks.flatMap((block, n) => {
    const fixed = owners[n]! < 0;
    return fixed && isFloor(block)
      ? [lidOf(block)]
      : fixed
        ? linersOf(block)
        : [];
  });
  const [vertices, corners] = [fine?.count ?? 0, fine?.index.length ?? 0];
  const own = vertices + 8 * blocks.length;
  const last = own + 4 * lids.length;
  const total = faces.reduce(
    (sum, { length }) => sum + length,
    corners + LID.length * lids.length,
  );
  const places = new Float32Array(3 * (last + (rock?.count ?? 0)));
  const index = new Uint32Array(total + (rock?.index.length ?? 0));
  const spans = [...(fine?.spans ?? [])];
  places.set(fine?.places ?? []);
  index.set(fine?.index ?? []);
  let first = corners;
  lids.forEach((quad, n) => {
    const from = own + 4 * n;
    quad.forEach((spot, c) => places.set(spot, 3 * (from + c)));
    index.set(
      LID.map((c) => from + c),
      first,
    );
    first += LID.length;
  });
  blocks.forEach(({ min, max, rise, corners: tops }, n) => {
    const from = vertices + 8 * n;
    for (let c = 0; c < 8; c++) {
      const high = [c & 1, (c >> 1) & 1, c >> 2];
      // (le bord bas d'une rampe est au ras du sol)
      const foot = rise && high[rise[0] === "x" ? 0 : 2] === +(rise[1] === "-");
      places.set(
        high.map((up, k) => (up && !(k === 1 && foot) ? max : min)[k]!),
        3 * (from + c),
      );
      if (tops && high[1]) {
        places[3 * (from + c) + 1] = tops[high[0]! + 2 * high[2]!]!;
      }
    }
    index.set(
      faces[n]!.map((c) => from + c),
      first,
    );
    if (owners[n]! >= 0) {
      spans.push(owners[n]!, first, FACES.length);
    }
    first += faces[n]!.length;
  });
  if (rock) {
    places.set(rock.places, 3 * last);
    index.set(
      rock.index.map((c) => last + c),
      total,
    );
  }
  return { places, index, spans: Uint32Array.from(spans) };
}

/**
 * `now` : l'heure (ms), que la partie pure ne connaît pas ; `start` : quand on a commencé ;
 * `eras` : des univers en plus de ceux de la carte
 */
export function assemble(
  plan: Blueprint,
  kit: Kit,
  now: () => number,
  start = now(),
  eras: readonly Era[] = [],
): Assembly {
  const layout = layoutOf([...erasOf(plan), ...eras]);
  const lattice = new Lattice(plan);
  const read = now();
  const { blocks } = buildRoom(plan, lattice);
  const placed = placePieces(lattice);
  const zones = weld(placed, kit, ZONE, layout);
  const { ground, rock } = landOf(lattice);
  const [fine] = weld(
    placed.filter((one) => casts(lattice, one)),
    kit,
    Infinity,
  );
  const solid = blocks.filter(({ open, edge }) => !open && !edge);
  const owners = ownersOf(plan, shiftOf(lattice), solid);
  const land = rock ? [ground, rock] : [ground];
  const sampling = samplesOf([...zones, ...land], new Tracer(blocks));
  return {
    ...{ zones, layout, ground, rock, blocks, ...sampling },
    shade: shadeOf(fine, tuck(solid, owners), owners, rock),
    lamps: lampsOf(plan, shiftOf(lattice)),
    times: { read: read - start, weld: now() - read },
  };
}

interface Scene {
  readonly tracer: Tracer;
  readonly samples: Samples;
  readonly lamps: readonly Lamp[];
  readonly sun: Sun;
}
let scene: Scene | null = null;
let halfway: { readonly first: Float32Array; readonly cache: Cache } | null =
  null;
let kit: Kit | null = null;

/** Les tableaux de ces maillages, à donner sans les copier */
const buffersOf = (zones: readonly (Zone | null)[]) =>
  zones.flatMap((zone) =>
    zone
      ? [
          ...[zone.places, zone.normals, zone.uvs, zone.colors],
          ...[zone.index, zone.loose, zone.spans],
        ]
      : [],
  );

/** Fait un travail, et dit quels tableaux donner sans les copier */
export function work(
  job: Job,
  now: () => number,
): [result: unknown, transfer: ArrayBuffer[]] {
  switch (job.type) {
    case "model": {
      if (job.kit) {
        kit = readKit(job.kit);
      }
      const model = modelOf(job.plan, kit!, job.shown);
      const { zones, ground, rock, glow = [], soils } = model;
      const arrays = [
        ...buffersOf([...zones, ground, rock]),
        ...[...glow, ...(soils ? [soils.cells] : [])],
      ];
      return [model, arrays.map(({ buffer }) => buffer as ArrayBuffer)];
    }
    case "inspect":
      return [inspect(job.plan), []];
    case "repair": {
      const { plan, fault } = job;
      const next = fault ? repair(plan, fault) : repairAll(plan);
      // (rien à changer : la même carte, recopiée, aurait l'air d'une autre)
      return [next === plan ? null : next, []];
    }
    case "invent":
      return [invent(job.wish, job.seed), []];
    case "assemble": {
      const start = now();
      if (job.kit) {
        kit = readKit(job.kit);
      }
      const made = assemble(job.plan, kit!, now, start, job.eras);
      const { zones, ground, rock, shade, samples, of } = made;
      const arrays = [
        ...buffersOf([...zones, ground, rock]),
        ...[shade.places, shade.index, shade.spans, ...of],
        ...[samples.places, samples.normals, samples.coarse],
      ];
      return [made, arrays.map(({ buffer }) => buffer as ArrayBuffer)];
    }
    case "scene": {
      const { blocks, samples, lamps, sun } = job;
      scene = { tracer: new Tracer(blocks), samples, lamps, sun };
      return [null, []];
    }
    case "cache": {
      const { first } = job;
      halfway = { first, cache: cacheOf(scene!.samples, first) };
      return [null, []];
    }
    case "direct": {
      const { tracer, samples, lamps, sun } = scene!;
      const { from, to } = job;
      const out = direct(samples, tracer, lamps, sun, from, to);
      return [out, [out.buffer as ArrayBuffer]];
    }
    case "bounce": {
      const { tracer, samples } = scene!;
      const { first, cache } = halfway!;
      const { from, to } = job;
      const out = bounce(samples, tracer, cache, first, from, to);
      return [out, [out.buffer as ArrayBuffer]];
    }
  }
}
