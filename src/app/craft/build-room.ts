import { Masonry } from "../sim/masonry";
import type { CarSpot } from "../sim/cars";
import type { PaneSpot } from "../sim/glass";
import { Block, Room, facing } from "../sim/room";
import { BOW, PAIR, SLING, REVOLVER } from "../sim/weapon";
import {
  ARCH_TOP,
  Blueprint,
  CLEAR,
  FLIGHT,
  FREE_WALL,
  Flight,
  HALF,
  OPENINGS,
  MERLON,
  PARAPET,
  RAIL,
  ROOF,
  SLAB,
  STOREY,
  Thing,
  flightRect,
  isOpening,
  type Era,
  type Joint,
} from "./blueprint";
import { DRESSES, outsideLook } from "./dresses";
import { mainLand } from "./earth";
import { fenceBlocks } from "./fences";
import { houseRect, housed } from "./house-list";
import { type Cell, Edge, GROUND, type Grid, Lattice } from "./lattice";
import { ashore, rimBlocks, voidsOf } from "./rims";
import { type Box, SHAPES } from "./shapes";
import { propsIn } from "./breakables";
import { carsIn } from "./cars";
import { surprisesOf } from "./surprises";
import { worksOf } from "./works";

type Point = readonly [x: number, y: number, z: number];
type Look = Block["look"];

/** Une bande de la grille vue de profil : ce qui est plein, au-dessus du plancher */
interface Profile {
  readonly look: Look;
  readonly solid: readonly (readonly [low: number, high: number])[];
  readonly open?: true;
}

/** Jusqu'où la terre descend sous la cave, et sous une carte sans cave (m) */
const DEEP = 0.6;
/** On meurt en tombant dans le vide, d'autant sous le plus bas (m) */
const VOID = 6;
/** Une gravité faible : on saute à trois mètres, et un bot saute d'un étage (m/s², m) */
const LIGHT = { gravity: 7, leap: 4.2 } as const;
/** La main courante d'un escalier : son épaisseur et sa hauteur (m) */
export const HANDRAIL = { thick: 0.12, high: 0.9 } as const;
/** La demi-épaisseur d'un poteau de porche (m) */
export const POST = 0.1;

/** Une ligne de la grille et l'intervalle qui la suit : 0,35 m de mur, 0,65 m de case */
const bandLow = (k: number) =>
  k % 2 === 0 ? k / 2 - HALF : (k - 1) / 2 + HALF;

/** Des rectangles de cases pareilles, le moins possible */
function tile<T>(
  wide: number,
  deep: number,
  at: (a: number, b: number) => T | null,
): { a: number; b: number; w: number; d: number; what: T }[] {
  const grid: (T | null)[] = [];
  for (let b = 0; b < deep; b++) {
    for (let a = 0; a < wide; a++) {
      grid.push(at(a, b));
    }
  }
  const found: { a: number; b: number; w: number; d: number; what: T }[] = [];
  for (let b = 0; b < deep; b++) {
    for (let a = 0; a < wide; a++) {
      const what = grid[b * wide + a];
      if (what === null || what === undefined) {
        continue;
      }
      let w = 1;
      while (a + w < wide && grid[b * wide + a + w] === what) {
        w++;
      }
      let d = 1;
      const same = (row: number) => {
        for (let k = 0; k < w; k++) {
          if (grid[row * wide + a + k] !== what) {
            return false;
          }
        }
        return true;
      };
      while (b + d < deep && same(b + d)) {
        d++;
      }
      for (let row = b; row < b + d; row++) {
        grid.fill(null, row * wide + a, row * wide + a + w);
      }
      found.push({ a, b, w, d, what });
    }
  }
  return found;
}

/** Les pièces pleines d'un raccord d'un mètre ; nulles s'il n'y a rien */
function profileOf(edge: Edge, tall: boolean, look: Look): Profile | null {
  const { kind, part } = edge;
  const top = tall ? CLEAR : FREE_WALL;
  if (isOpening(kind)) {
    const { low, high } = OPENINGS[kind];
    const solid = [[high, top] as const];
    return { look, solid: low > 0 ? [[0, low], ...solid] : solid };
  }
  switch (kind) {
    case "wall":
      return { look, solid: [[0, top]] };
    case "parapet":
      return { look, solid: [[0, PARAPET]] };
    case "battlement":
      return { look, solid: [[0, part ? MERLON : PARAPET]] };
    case "rail":
      return { look: "plank", solid: [[0, RAIL]], open: true };
    case "bars":
      return { look: "plank", solid: [[0, top]], open: true };
    case "none":
      return null;
  }
}

/** Les quatre raccords autour d'un point de la grille, et par quel bout ils y touchent */
export function around(lattice: Grid, level: number, i: number, j: number) {
  return [
    { edge: lattice.edge(level, "x", i, j), start: true },
    { edge: lattice.edge(level, "x", i - 1, j), start: false },
    { edge: lattice.edge(level, "z", i, j), start: true },
    { edge: lattice.edge(level, "z", i, j - 1), start: false },
  ] as const;
}

/** Sans mur à cet endroit, ce qui l'emporte sur le reste, du plus haut au plus bas */
export const LOWER = ["bars", "battlement", "parapet", "rail"] as const;

/** Ce raccord est plein jusqu'à ce bout : un mur, ou le montant d'une ouverture */
export const solidEnd = ({ kind, part }: Edge, start: boolean): boolean =>
  kind === "wall" || (isOpening(kind) && start === (part === 0));

/** Les blocs d'une carte faite de modules, sans jamais deux au même endroit */
class Builder {
  private readonly m = new Masonry();
  private readonly wide: number;
  private readonly deep: number;

  constructor(private readonly lattice: Lattice) {
    this.wide = 2 * lattice.bounds.w + 1;
    this.deep = 2 * lattice.bounds.d + 1;
  }

  /** Tout, sauf les objets */
  shell(): Shell {
    const { lattice } = this;
    const { plan, low, high } = lattice;
    const walls: Block[] = [];
    for (let level = low; level <= high + 1; level++) {
      walls.push(...this.slabs(level));
      if (level <= high) {
        walls.push(...this.storey(level));
      }
    }
    stack(walls).forEach((block) => this.m.put(block));
    this.posts();
    this.roofs();
    plan.flights?.forEach((flight) => this.flight(flight));
    const { relief } = lattice;
    const bottom = Math.min(low * STOREY, relief.low) - DEEP;
    this.border(bottom);
    const homes = (plan.houses ?? []).map(housed);
    const land = relief.flat
      ? []
      : relief.blocks(bottom, (i, j) => this.baseOf(i, j, bottom));
    const walled = ashore([...this.m.blocks, ...land], plan);
    return {
      walled: [...walled, ...homes.flatMap(({ blocks }) => blocks)],
      around: [...this.rails, ...fenceBlocks(lattice), ...this.outside],
      panes: [...panesOf(lattice), ...homes.flatMap(({ panes }) => panes)],
    };
  }

  /** D'où part le terrain ici : du plafond d'une cave, ou de tout en bas */
  private baseOf(i: number, j: number, bottom: number): number | null {
    const { lattice } = this;
    // (la trémie d'un escalier de cave est un trou)
    if (!lattice.earth(i, j) || lattice.cell(0, i, j)?.floor === false) {
      return null;
    }
    return lattice.cell(-1, i, j) ? -SLAB : bottom;
  }

  /** Le relief s'occupe de toute cette bande : pas de dalle, et rien dessous sans cave */
  private landed(level: number, a: number, b: number): boolean {
    const { lattice } = this;
    const { x, z } = lattice.bounds;
    if (lattice.relief.flat || level > 1) {
      return false;
    }
    for (const i of a % 2 ? [(a - 1) / 2] : [a / 2 - 1, a / 2]) {
      for (const j of b % 2 ? [(b - 1) / 2] : [b / 2 - 1, b / 2]) {
        const cave = level < 0 && lattice.cell(-1, x + i, z + j);
        const hall = lattice.cell(1, x + i, z + j)?.hall ?? GROUND;
        const upper = level === 1 && hall !== GROUND;
        if (!lattice.earth(x + i, z + j) || cave || upper) {
          return false;
        }
      }
    }
    return true;
  }

  /** Tout ce qu'une bande touche, de 1 à 4 cases */
  private cells(level: number, a: number, b: number) {
    const { x, z } = this.lattice.bounds;
    const list = [];
    for (const i of a % 2 ? [(a - 1) / 2] : [a / 2 - 1, a / 2]) {
      for (const j of b % 2 ? [(b - 1) / 2] : [b / 2 - 1, b / 2]) {
        list.push({
          cell: this.lattice.cell(level, x + i, z + j),
          under: this.lattice.roofed(level - 1, x + i, z + j),
        });
      }
    }
    return list;
  }

  private box(
    { a, b, w, d }: { a: number; b: number; w: number; d: number },
    low: number,
    high: number,
    look: Look,
    open?: true,
  ): Block {
    const { x, z } = this.lattice.bounds;
    return {
      look,
      min: [x + bandLow(a), low, z + bandLow(b)],
      max: [x + bandLow(a + w), high, z + bandLow(b + d)],
      hidden: true,
      ...(open ? { open } : {}),
    };
  }

  private lookOf(hall: number): Look {
    return hall === GROUND ? "sand" : outsideLook(this.lattice.halls[hall]!);
  }

  /** Le plancher de cet étage, qui est aussi le plafond du dessous */
  private slabs(level: number): Block[] {
    const floor = level * STOREY;
    const lowest = level === this.lattice.low;
    const thick = lowest ? DEEP : SLAB;
    const looks = tile(this.wide, this.deep, (a, b) => {
      if (this.landed(level, a, b)) {
        return null;
      }
      const near = this.cells(level, a, b);
      const cell = near.find(({ cell }) => cell?.floor && cell.hall !== GROUND);
      const earth = near.some(({ cell }) => cell?.floor);
      if (cell) {
        return level < 0 ? "stone" : "plank";
      }
      if (earth) {
        return "sand";
      }
      // (sous un vide : rien, sauf la terre ou le haut d'un mur)
      const kept = near.some(({ under }) => under) || this.rises(level, a, b);
      return lowest || kept ? (level <= 0 ? "stone" : "plank") : null;
    });
    return looks.map((one) =>
      this.box(one, floor - thick, floor, one.what as Look),
    );
  }

  /** Un mur monte jusqu'à ce qui repose dessus, garde-corps compris, sans plancher à côté */
  private rises(level: number, a: number, b: number): boolean {
    const { low } = this.lattice;
    return level > low && this.any(level, a, b) && this.any(level - 1, a, b);
  }

  private any(level: number, a: number, b: number): boolean {
    return this.profile(level, a, b) !== null;
  }

  /** Les murs d'un étage, avec leurs portes et leurs fenêtres */
  private storey(level: number): Block[] {
    const known = new Map<string, Profile>();
    const parts = tile(this.wide, this.deep, (a, b) => {
      const profile = this.profile(level, a, b);
      if (!profile) {
        return null;
      }
      const key = JSON.stringify(profile);
      known.set(key, profile);
      return key;
    });
    const floor = level * STOREY;
    return parts.flatMap((one) => {
      const { look, solid, open } = known.get(one.what)!;
      return solid.map(([low, high]) =>
        this.box(one, floor + low, floor + high, look, open),
      );
    });
  }

  /** Ce qu'il y a de plein dans une bande, entre deux planchers */
  private profile(level: number, a: number, b: number): Profile | null {
    const { lattice } = this;
    const { x, z } = lattice.bounds;
    if (
      level > lattice.high ||
      level < lattice.low ||
      (level < 0 && this.landed(level, a, b))
    ) {
      return null;
    }
    const near = this.cells(level, a, b);
    const looked = near.find(({ cell }) => cell && cell.hall !== GROUND)?.cell;
    if (!looked) {
      // (sous terre, tout est plein)
      const earth: Profile = { look: "stone", solid: [[0, CLEAR]] };
      return level < 0 ? earth : null;
    }
    if (a % 2 && b % 2) {
      return null;
    }
    const look = level < 0 ? "stone" : this.lookOf(looked.hall);
    const tall = this.capped(level, a, b);
    if (a % 2 || b % 2) {
      const edge = lattice.edge(
        ...([level, a % 2 ? "x" : "z"] as const),
        x + Math.floor(a / 2),
        z + Math.floor(b / 2),
      );
      return profileOf(edge, tall, look);
    }
    const ends = around(lattice, level, x + a / 2, z + b / 2);
    if (ends.some(({ edge, start }) => solidEnd(edge, start))) {
      return { look, solid: [[0, tall ? CLEAR : FREE_WALL]] };
    }
    for (const { edge } of ends) {
      const profile = isOpening(edge.kind) && profileOf(edge, tall, look);
      if (profile) {
        // (une arche est un peu plus haute au milieu)
        const [last, ...rest] = [...profile.solid].reverse();
        return edge.kind === "arch"
          ? { ...profile, solid: [...rest, [ARCH_TOP, last![1]]] }
          : profile;
      }
    }
    for (const kind of LOWER) {
      const same = ends.filter(({ edge }) => edge.kind === kind);
      const found = same.find(({ edge }) => edge.part === 1) ?? same[0];
      if (found) {
        return profileOf(found.edge, tall, look);
      }
    }
    return null;
  }

  /** Quelque chose repose sur ce mur : un plancher, un toit ou un autre mur */
  private capped(level: number, a: number, b: number): boolean {
    const { x, z } = this.lattice.bounds;
    if (this.cells(level + 1, a, b).some(({ under }) => under)) {
      return true;
    }
    const above = around(
      ...([this.lattice, level + 1] as const),
      ...([x + Math.floor(a / 2), z + Math.floor(b / 2)] as const),
    );
    return above.some(({ edge }) => edge.kind !== "none");
  }

  /** Les poteaux d'un porche : là où le plafond n'a pas de mur pour le porter */
  private posts(): void {
    for (const { x, y, z } of postsOf(this.lattice)) {
      this.m.put({
        ...{ look: "plank", hidden: true },
        min: [x - POST, y, z - POST],
        max: [x + POST, y + CLEAR, z + POST],
      });
    }
  }

  private roofs(): void {
    for (const hall of this.lattice.halls) {
      if (hall.top !== "gable") {
        continue;
      }
      const { x, z, w, d } = hall;
      const base = (hall.level + hall.tall) * STOREY;
      const along = ridgeOf(hall);
      const half = (along === "x" ? d : w) / 2;
      const top = base + ROOF.eave + ROOF.slope * half;
      const ramp = (min: Point, max: Point, rise: Block["rise"]) =>
        this.m.put({ look: "plank", hidden: true, min, max, rise });
      if (along === "x") {
        ramp([x, base, z], [x + w, top, z + half], "z+");
        ramp([x, base, z + half], [x + w, top, z + d], "z-");
      } else {
        ramp([x, base, z], [x + half, top, z + d], "x+");
        ramp([x + half, base, z], [x + w, top, z + d], "x-");
      }
    }
  }

  private flight(flight: Flight): void {
    const { to, level = 0 } = flight;
    const { x, z, w, d } = flightRect(flight);
    const [low, high] = [level * STOREY, (level + 1) * STOREY];
    const north = to === "n" || to === "s";
    const [one, two] = flightSides(this.lattice, flight);
    const min: [number, number, number] = [x, low, z];
    const max: [number, number, number] = [x + w, high, z + d];
    const k = north ? 0 : 2;
    min[k] += one ? HALF : 0;
    max[k] -= two ? HALF : 0;
    const rise = { n: "z-", s: "z+", w: "x-", e: "x+" } as const;
    this.m.put({
      ...{ look: level < 0 ? "stone" : "plank", hidden: true },
      ...{ min, max, rise: rise[to] },
    });
    // La main courante, mètre par mètre : on tire entre ses barreaux
    for (const [wall, side] of [
      [one, 0],
      [two, 1],
    ] as const) {
      for (let step = 0; !wall && step < FLIGHT.long; step++) {
        const from = low + step * FLIGHT.step;
        const up = to === "s" || to === "e";
        const run = up ? step : FLIGHT.long - 1 - step;
        const across = side ? max[k] - HANDRAIL.thick : min[k];
        const [a, b] = north
          ? [
              [across, z + run],
              [across + HANDRAIL.thick, z + run + 1],
            ]
          : [
              [x + run, across],
              [x + run + 1, across + HANDRAIL.thick],
            ];
        this.rails.push({
          ...{ look: "plank", hidden: true, open: true },
          min: [a![0]!, from, a![1]!],
          max: [b![0]!, from + FLIGHT.step + HANDRAIL.high, b![1]!],
        });
      }
    }
  }

  private readonly rails: Block[] = [];
  private readonly outside: Block[] = [];

  /** Le bord du monde (rims.ts) ; sans terrain, une assise d'un mètre autour des salles */
  private border(bottom: number): void {
    const { plan, bounds } = this.lattice;
    if (plan.ground) {
      this.outside.push(...rimBlocks(plan, bottom));
      return;
    }
    // (un rebord au-dessus du vide : personne n'y va)
    const { x, z, w, d } = bounds;
    const sand = (min: Point, max: Point) => {
      if (max[0] > min[0] && max[2] > min[2]) {
        const edge = "beyond" as const;
        this.outside.push({ look: "sand", hidden: true, min, max, edge });
      }
    };
    const [x0, z0, x1, z1] = [x - 1, z - 1, x + w + 1, z + d + 1];
    const [far, near] = [z + d + HALF, z - HALF];
    sand([x0, bottom, z0], [x1, 0, near]);
    sand([x0, bottom, far], [x1, 0, z1]);
    sand([x0, bottom, near], [x - HALF, 0, far]);
    sand([x + w + HALF, bottom, near], [x1, 0, far]);
  }
}

/** Réunit les blocs posés l'un sur l'autre qui ont la même forme et la même matière */
function stack(blocks: readonly Block[]): Block[] {
  const columns = new Map<string, Block[]>();
  for (const block of blocks) {
    const { min, max, look, open } = block;
    const key = [min[0], min[2], max[0], max[2], look, open].join();
    const column = columns.get(key) ?? [];
    column.push(block);
    columns.set(key, column);
  }
  return [...columns.values()].flatMap((column) => {
    const done: Block[] = [];
    for (const block of column.sort((a, b) => a.min[1] - b.min[1])) {
      const last = done.at(-1);
      if (last && Math.abs(last.max[1] - block.min[1]) < 1e-6) {
        const max = [last.max[0], block.max[1], last.max[2]] as const;
        done[done.length - 1] = { ...last, max };
      } else {
        done.push(block);
      }
    }
    return done;
  });
}

/** Les blocs des objets solides, tournés par quarts de tour, entre ces murs */
function thingsIn(
  { things = [] }: Blueprint,
  walls: readonly Block[],
): readonly Block[] {
  const m = new Masonry();
  for (const thing of things) {
    const shape = SHAPES[thing.piece];
    if (!shape) {
      continue;
    }
    const { hull, boxes } = shape;
    const place = (box: Box): [Point, Point] => settle(box, thing);
    if (hull) {
      m.hollow(...place(hull), boxes.map(place));
    } else {
      for (const box of boxes) {
        m.fill("plank", ...place(box));
      }
    }
  }
  // (un mur rogne un objet posé trop près)
  return m.trim(walls).blocks;
}

/** Dans quel sens va le faîte : le long du plus grand côté */
export const ridgeOf = ({ w, d }: { w: number; d: number }): "x" | "z" =>
  w >= d ? "x" : "z";

/** Un escalier a-t-il un mur à l'ouest (ou au nord), et à l'est (ou au sud) ? */
export function flightSides(
  lattice: Grid,
  flight: Flight,
): readonly [boolean, boolean] {
  const { x, z } = flightRect(flight);
  const level = flight.level ?? 0;
  const north = flight.to === "n" || flight.to === "s";
  const walled = (line: number) => {
    for (let k = 0; k < FLIGHT.long; k++) {
      const { kind } = north
        ? lattice.edge(level, "z", line, z + k)
        : lattice.edge(level, "x", x + k, line);
      if (kind !== "none" && kind !== "rail") {
        return true;
      }
    }
    return false;
  };
  const from = north ? x : z;
  return [walled(from), walled(from + FLIGHT.wide)];
}

/**
 * Les cases à moins de deux mètres d'une salle, d'un escalier ou d'un bâtiment. Ailleurs,
 * du terrain nu : ni mur, ni plafond, ni bord, rien à y chercher à chaque geste.
 */
export function nearBuilt(
  { plan, bounds, halls }: Pick<Lattice, "plan" | "bounds" | "halls">,
  reach = 2,
): (i: number, j: number) => boolean {
  const [wide, deep] = [bounds.w + 1, bounds.d + 1];
  const near = new Uint8Array(wide * deep);
  const { flights = [], houses = [] } = plan;
  const all = [...halls, ...flights.map(flightRect), ...houses.map(houseRect)];
  for (const { x, z, w, d } of all) {
    const [i, j] = [x - bounds.x - reach, z - bounds.z - reach];
    const [from, to] = [Math.max(0, i), Math.min(wide, i + w + 2 * reach + 1)];
    for (
      let b = Math.max(0, j);
      b < Math.min(deep, j + d + 2 * reach + 1);
      b++
    ) {
      near.fill(1, b * wide + from, b * wide + Math.max(from, to));
    }
  }
  return (i, j) => near[(j - bounds.z) * wide + i - bounds.x] === 1;
}

/** Au plus entre deux poteaux d'un porche (cases) */
const SPAN = 3;

/** Les pieds des poteaux qui portent un plafond sans mur */
export function postsOf(
  lattice: Lattice,
): { x: number; y: number; z: number }[] {
  const { x, z, w, d } = lattice.bounds;
  const found: { x: number; y: number; z: number }[] = [];
  const near = nearBuilt(lattice);
  for (let level = lattice.low; level <= lattice.high; level++) {
    const held = new Set<string>();
    const post = (i: number, j: number) => {
      const key = `${i},${j}`;
      const solid = around(lattice, level, i, j).some(({ edge, start }) =>
        solidEnd(edge, start),
      );
      if (!held.has(key) && !solid) {
        found.push({ x: i, y: level * STOREY, z: j });
      }
      held.add(key);
    };
    for (const axis of ["x", "z"] as const) {
      const [rows, long] = axis === "x" ? [d, w] : [w, d];
      for (let row = 0; row <= rows; row++) {
        const at = (k: number): [number, number] =>
          axis === "x" ? [x + k, z + row] : [x + row, z + k];
        // (ouvert, avec un plafond d'un seul côté)
        const bare = (k: number) => {
          const [i, j] = at(k);
          if (!near(i, j)) {
            return false;
          }
          const { kind, a, b } = lattice.edge(level, axis, i, j);
          if ((kind !== "none" && kind !== "rail") || (!a && !b)) {
            return false;
          }
          const [pi, pj] = axis === "x" ? [i, j - 1] : [i - 1, j];
          return (
            lattice.roofed(level, i, j) !== lattice.roofed(level, pi, pj) &&
            (a?.hall !== b?.hall || kind === "none")
          );
        };
        for (let k = 0; k < long; k++) {
          if (!bare(k)) {
            continue;
          }
          let end = k;
          while (end < long && bare(end)) {
            end++;
          }
          const count = Math.max(1, Math.round((end - k) / SPAN));
          for (let n = 0; n <= count; n++) {
            post(...at(k + Math.round(((end - k) * n) / count)));
          }
          k = end;
        }
      }
    }
  }
  return found;
}

/** Une boîte de l'objet, à sa place : par quarts de tour, elle reste droite */
export function settle(
  [x0, y0, z0, x1, y1, z1]: Box,
  { x, z, y = 0, level = 0, turn = 0, scale = 1 }: Thing,
): [Point, Point] {
  const quarter = ((Math.round(turn / 90) % 4) + 4) % 4;
  const spin = (a: number, b: number): [number, number] =>
    [
      [a, b] as [number, number],
      [b, -a] as [number, number],
      [-a, -b] as [number, number],
      [-b, a] as [number, number],
    ][quarter]!;
  const [ax, az] = spin(x0, z0);
  const [bx, bz] = spin(x1, z1);
  const floor = level * STOREY + y;
  const at = (v: number, k: number) => k + v * scale;
  return [
    [at(Math.min(ax, bx), x), at(y0, floor), at(Math.min(az, bz), z)],
    [at(Math.max(ax, bx), x), at(y1, floor), at(Math.max(az, bz), z)],
  ];
}

const FIRST = [PAIR, BOW, SLING, REVOLVER];

/** L'appareil d'une carte : ce qui ne dépend pas des objets */
interface Shell {
  readonly walled: readonly Block[];
  /** Les rampes d'escalier et le bord du monde */
  readonly around: readonly Block[];
  readonly panes: NonNullable<Room["panes"]>;
}

/** Il se garde : une retouche ne change que les objets (`refitted`, dans obstacles.ts) */
const shells = new WeakMap<Lattice["halls"], Shell>();

function shellOf(lattice: Lattice): Shell {
  let shell = shells.get(lattice.halls);
  if (!shell) {
    shell = new Builder(lattice).shell();
    shells.set(lattice.halls, shell);
  }
  return shell;
}

/** Une arène ordinaire, tirée d'une carte faite de modules ; son milieu est à l'origine */
export function buildRoom(plan: Blueprint, lattice = new Lattice(plan)): Room {
  const { walled, around, panes } = shellOf(lattice);
  const [dx, dz] = shiftOf(lattice);
  const { relief } = lattice;
  // (un objet s'enfonce un peu dans une pente : elle ne le rogne pas)
  const walls = walled.filter(({ soil }) => !soil);
  const blocks = [...thingsIn(plan, walls), ...walled, ...around].map(
    (block): Block => ({
      ...block,
      min: [block.min[0] + dx, block.min[1], block.min[2] + dz],
      max: [block.max[0] + dx, block.max[1], block.max[2] + dz],
    }),
  );
  const at = ({ x, z, level = 0 }: { x: number; z: number; level?: number }) =>
    ({
      x: x + dx,
      y: level * STOREY + (lattice.stepAt(level, x, z) ?? 0),
      z: z + dz,
    }) as const;
  const spawns = plan.spawns.map((place) => {
    const { x, y, z } = at(place);
    return facing(x, y, z);
  });
  const upstairs = lattice.halls.some(
    ({ level, roof }) => !roof && level !== 0,
  );
  const areas = [...(plan.areas ?? [])].sort((a, b) => a.rank - b.rank);
  const [one, two] = [...(plan.bases ?? [])].sort((a, b) => a.camp - b.camp);
  const { gates = [], mood } = plan;
  const land = mainLand(lattice);
  const pickups = byTurns(plan.arms).map((arm) => ({
    ...at(arm),
    gives: FIRST[arm.slot - 2]!,
  }));
  const { feet, ...surprises } = surprisesOf(plan, lattice, [dx, dz], pickups);
  const shifted = ({ min, max }: CarSpot["body"]): CarSpot["body"] => ({
    min: [min[0] + dx, min[1], min[2] + dz],
    max: [max[0] + dx, max[1], max[2] + dz],
  });
  const cars = carsIn(plan).map((car): CarSpot => ({
    ...{ ...car, x: car.x + dx, z: car.z + dz },
    ...{ body: shifted(car.body), engine: shifted(car.engine) },
  }));
  return {
    id: "craft",
    blocks: [...blocks, ...feet],
    home: (x, y, z) => {
      const level = Math.round(y / STOREY);
      const [i, j] = [Math.floor(x - dx), Math.floor(z - dz)];
      const cell = lattice.cell(level, i, j);
      // (un plateau qui couvre presque toute la carte : c'est lui, le sol)
      if (land !== 0 && Math.abs(y - land) < 0.01 && lattice.earth(i, j)) {
        return true;
      }
      // (sur un terrain, on ne commence pas enfermé dans une grande cave)
      const starts = level === 0 || !plan.ground;
      return starts && !!cell?.floor && Math.abs(y - level * STOREY) < 0.01;
    },
    spawn: spawns[0] ?? facing(0, 0, 0),
    spawns,
    targets: [],
    pickups,
    kits: plan.kits?.map((kit) => ({ ...at(kit), gives: kit.gives })),
    props: propsIn(plan).map((prop) => ({
      ...prop,
      x: prop.x + dx,
      z: prop.z + dz,
    })),
    ...(cars.length > 0 ? { cars } : {}),
    panes: panes.map((pane) => ({
      ...pane,
      x: pane.x + dx,
      z: pane.z + dz,
    })),
    ...(upstairs ? { climb: 0.5 } : {}),
    ...(plan.ground && voidsOf(plan).length === 0
      ? {}
      : { abyss: Math.min(lattice.low * STOREY, relief.low) - VOID }),
    ...(relief.waters.length > 0
      ? {
          waters: relief.waters.map(({ x0, z0, x1, z1, y }) => ({
            ...{ x0: x0 + dx, z0: z0 + dz, x1: x1 + dx, z1: z1 + dz, y },
          })),
        }
      : {}),
    // (sans la zone A, le sablier n'a pas de place)
    ...(areas[0]?.rank === 0 ? { areas: areas.map(at) } : {}),
    ...(one && two ? { bases: [at(one), at(two)] as const } : {}),
    ...(gates.length > 0
      ? { hordes: [{ from: 1, line: "Ils arrivent", spots: gates.map(at) }] }
      : {}),
    ...(mood?.gravity === "low" ? LIGHT : {}),
    ...(mood?.weather === "sand" ? { storms: true as const } : {}),
    ...(plan.gadgets?.length ? { works: worksOf(plan, lattice) } : {}),
    ...surprises,
  };
}

/** De la grille au monde : le milieu de la carte à l'origine, sans quitter les mètres ronds */
export function shiftOf({
  bounds: { x, z, w, d },
}: Pick<Grid, "bounds">): [number, number] {
  return [-Math.round(x + w / 2), -Math.round(z + d / 2)];
}

/** Le jeu distribue les armes du set à tour de rôle : une de chaque, puis on recommence */
function byTurns(arms: Blueprint["arms"]): Blueprint["arms"] {
  const slots = ([2, 3, 4, 5] as const).map((slot) =>
    arms.filter((arm) => arm.slot === slot),
  );
  const rounds = Math.max(0, ...slots.map(({ length }) => length));
  return Array.from({ length: rounds }, (_, i) =>
    slots.flatMap((list) => list[i] ?? list[i % list.length] ?? []),
  ).flat();
}

/** Ce qui porte une vitre ; celle d'une baie tient tant qu'on ne tire pas dessus */
const GLAZED: Readonly<Partial<Record<Joint, Partial<PaneSpot>>>> = {
  ...{ window: {}, glass: {}, curtain: { firm: true, bare: true } },
};

/** Les univers dont les vitres ont un aspect à elles, ou une de leurs formes ; le premier l'emporte */
const GLAZIERS: readonly {
  readonly era: Era;
  readonly form?: string;
  readonly window: PaneSpot["look"];
  readonly bay: PaneSpot["look"];
}[] = [
  { era: "castle", window: "lead", bay: "stain" },
  { era: "manor", window: "sash", bay: "iron" },
  { era: "alley", window: "hung", bay: "shop" },
  { era: "planet", form: "vaisseau", window: "eye", bay: "ribs" },
  { era: "planet", window: "slit", bay: "truss" },
  { era: "karaoke", window: "slide", bay: "front" },
];

/** Une salle d'un de ces univers d'un côté de ce raccord : ses vitres sont à elle */
const lookOf = (
  lattice: Lattice,
  curtain: boolean,
  cells: readonly (Cell | null)[],
): Pick<PaneSpot, "look"> => {
  const dresses = cells.map((cell) => {
    const hall = cell && lattice.halls[cell.hall];
    return hall && DRESSES[hall.dress];
  });
  const found = GLAZIERS.find(({ era, form }) =>
    dresses.some((one) => one?.era === era && (!form || one?.form === form)),
  );
  return found ? { look: curtain ? found.bay : found.window } : {};
};

/** Un carreau dans chaque fenêtre, chaque vitre et chaque baie */
function panesOf(lattice: Lattice): NonNullable<Room["panes"]>[number][] {
  const { x, z, w, d } = lattice.bounds;
  const panes: NonNullable<Room["panes"]>[number][] = [];
  for (let level = lattice.low; level <= lattice.high; level++) {
    for (const along of ["x", "z"] as const) {
      for (let j = z; j <= z + d; j++) {
        for (let i = x; i <= x + w; i++) {
          const { kind, part, a, b } = lattice.edge(level, along, i, j);
          const glazed = GLAZED[kind];
          if (!glazed || !isOpening(kind) || part === 1) {
            continue;
          }
          const { low, high } = OPENINGS[kind];
          panes.push({
            ...{ along, wide: 2 - 2 * HALF, high: high - low },
            y: level * STOREY + (low + high) / 2,
            ...glazed,
            ...lookOf(lattice, kind === "curtain", [a, b]),
            ...(along === "x" ? { x: i + 1, z: j } : { x: i, z: j + 1 }),
          });
        }
      }
    }
  }
  return panes;
}
