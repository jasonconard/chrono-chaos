import {
  Blueprint,
  Cut,
  DECK,
  FLIGHT,
  Hall,
  House,
  Joint,
  type Place,
  Rect,
  STOREY,
  Side,
  Top,
  Wall,
  flightRect,
  isDoorway,
  isLow,
  isOpening,
} from "./blueprint";

import { isMerlon } from "./battlement";
import { brinkOf, topOf } from "./dresses";
import { houseVolume, stepIn } from "./house-list";
import { type Relief, isUpper, reliefOf } from "./relief";

/** Le terrain, à la place d'une salle */
export const GROUND = -1;

/** Le rang d'un bâtiment, là où l'on attend celui d'une salle */
export const houseHome = (at: number): number => -2 - at;

/** Une case d'un étage ; sans `floor`, un vide : hall de deux étages, trémie */
export interface Cell {
  readonly hall: number;
  readonly floor: boolean;
}

/** Une salle, et ce que l'appareil a décidé pour elle */
export interface Built extends Hall {
  readonly level: number;
  readonly tall: 1 | 2;
  readonly top: Top;
  /** Une terrasse, déduite du toit d'une salle */
  readonly roof?: true;
}

/** Un mètre de raccord, entre la case du nord ou de l'ouest et l'autre */
export interface Edge {
  readonly kind: Joint;
  /** La première ou la seconde moitié d'une ouverture ; d'un créneau, 1 : le plein */
  readonly part: 0 | 1;
  readonly a: Cell | null;
  readonly b: Cell | null;
}

/** Une ligne de la grille : `x` va vers l'est, `z` vers le sud */
export type Axis = "x" | "z";

interface Wish {
  readonly kind: Joint;
  readonly part: 0 | 1;
}

const NONE: Wish = { kind: "none", part: 0 };
const WALL: Wish = { kind: "wall", part: 0 };
const AFTER: Readonly<Record<Axis, readonly [Side, Side]>> = {
  ...{ x: ["s", "n"], z: ["e", "w"] },
};

/** Combien de cases prend une ouverture */
export const sizeOf = ({ kind, long }: Cut): number =>
  isOpening(kind) ? 2 : (long ?? 1);

/** Un côté de `long` cases, ouverture par ouverture ; le reste est un mur */
export function cutsOf(wall: Wall, long: number): readonly Cut[] {
  if (typeof wall !== "string") {
    return wall;
  }
  return isOpening(wall)
    ? [{ at: Math.floor((long - 2) / 2), kind: wall }]
    : [{ at: 0, kind: wall, long }];
}

/** Ce qu'une salle demande à cette case de ce côté ; nul : comme l'appareil veut */
function wish(wall: Wall | undefined, at: number, long: number): Wish | null {
  if (wall === undefined) {
    return null;
  }
  const cut = cutsOf(wall, long).find(
    (one) => at >= one.at && at < one.at + sizeOf(one),
  );
  return cut
    ? {
        kind: cut.kind,
        part: isOpening(cut.kind) && at > cut.at ? 1 : 0,
      }
    : WALL;
}

/**
 * Les salles rangées sur la grille, étage par étage : ce qu'il y a dans chaque case, et
 * ce que devient chaque mètre de raccord. Les blocs (build-room.ts) et le dessin
 * (place-pieces.ts) lisent tous les deux ceci, et ne se contredisent donc jamais.
 */
export class Lattice {
  /** Les salles, puis les terrasses */
  readonly halls: readonly Built[];
  readonly bounds: Rect;
  readonly low: number;
  readonly high: number;
  /** La hauteur du terrain */
  readonly relief: Relief;
  private readonly homes = new Map<number, number>();
  private readonly cells = new Map<number, Cell>();
  private readonly edges = new Map<number, Edge>();
  /** Les lignes par où l'on sort d'un escalier, en haut */
  private readonly exits = new Set<number>();
  /** Le tour des plateformes, à quai et à l'arrivée : ni balustrade ni muret */
  private readonly docks = new Set<number>();

  constructor(readonly plan: Blueprint) {
    const flights = plan.flights ?? [];
    const rects = [
      ...(plan.ground ? [plan.ground] : []),
      ...plan.halls,
      ...flights.map(flightRect),
    ];
    if (rects.length === 0) {
      rects.push({ x: 0, z: 0, w: 0, d: 0 });
    }
    const x = Math.min(...rects.map((r) => r.x));
    const z = Math.min(...rects.map((r) => r.z));
    this.bounds = {
      ...{ x, z },
      w: Math.max(...rects.map((r) => r.x + r.w)) - x,
      d: Math.max(...rects.map((r) => r.z + r.d)) - z,
    };
    this.relief = reliefOf(plan);
    this.halls = this.settle(plan.halls);
    this.plant(plan.houses ?? []);
    this.low = Math.min(0, ...this.halls.map(({ level }) => level));
    this.high = Math.max(
      ...this.halls.map(({ level, tall }) => level + tall - 1),
      ...(plan.houses ?? [])
        .map(houseVolume)
        .map(({ level, tall }) => level + tall - 1),
      Math.floor(this.relief.high / STOREY + 1e-6),
    );
    for (const flight of flights) {
      const level = (flight.level ?? 0) + 1;
      const hole = flightRect(flight);
      each(hole, (i, j) => {
        const cell = this.cell(level, i, j);
        if (cell) {
          this.cells.set(this.key(level, i, j), { ...cell, floor: false });
        }
      });
      const south = flight.to === "s" ? hole.z + hole.d : hole.z;
      const east = flight.to === "e" ? hole.x + hole.w : hole.x;
      const along: Axis = flight.to === "n" || flight.to === "s" ? "x" : "z";
      for (let k = 0; k < FLIGHT.wide; k++) {
        const [i, j] = along === "x" ? [hole.x + k, south] : [east, hole.z + k];
        this.exits.add(this.line(level, along, i, j));
      }
    }
    for (const { kind, end, ...place } of plan.gadgets ?? []) {
      if (kind === "platform" && end) {
        this.dock(place);
        this.dock(end);
      }
    }
    for (let level = this.low; level <= this.high; level++) {
      this.join(level, "x");
      this.join(level, "z");
      this.crenelate(level, "x");
      this.crenelate(level, "z");
    }
  }

  cell(level: number, i: number, j: number): Cell | null {
    return this.cells.get(this.key(level, i, j)) ?? null;
  }

  /**
   * Le bâtiment qui couvre cette case à cet étage. Dessous, le terrain continue : ses murs
   * ne sont pas des raccords, et la grille des salles ne le connaît pas autrement.
   */
  houseAt(level: number, i: number, j: number): number | null {
    return this.homes.get(this.key(level, i, j)) ?? null;
  }

  /** La salle de cette case, `GROUND`, ou son bâtiment (`houseHome`) ; nul : le vide */
  homeAt(level: number, i: number, j: number): number | null {
    const house = this.houseAt(level, i, j);
    return house === null
      ? (this.cell(level, i, j)?.hall ?? null)
      : houseHome(house);
  }

  /**
   * De combien on marche plus haut que le sol de l'étage : le plancher d'un bâtiment, ou le
   * relief du terrain. Nul s'il n'y en a pas (la trémie d'un escalier de bâtiment).
   */
  stepAt(level: number, x: number, z: number): number | null {
    const [i, j] = [Math.floor(x), Math.floor(z)];
    const at = this.houseAt(level, i, j);
    if (at !== null) {
      return stepIn(this.plan.houses![at]!, level, x, z);
    }
    const land = level === 0 && !this.relief.flat;
    return land && this.cell(0, i, j)?.hall === GROUND
      ? this.relief.heightAt(x, z)
      : 0;
  }

  /** L'étage d'un sol à cette hauteur : un plateau de 3 m est encore au rez-de-chaussée */
  levelAt(x: number, y: number, z: number): number {
    const step = this.open(x, z) ? this.relief.heightAt(x, z) : Infinity;
    return Math.abs(y - step) < 0.3 ? 0 : Math.round(y / STOREY);
  }

  /** À ciel ouvert au rez-de-chaussée, sur un terrain en relief */
  private open(x: number, z: number): boolean {
    return this.soilAt(Math.floor(x), Math.floor(z)) === 0;
  }

  /**
   * L'étage du terrain sculpté, dehors : 1 sur un plateau d'un étage, 0 ailleurs. Nul dans
   * une salle, un bâtiment, hors du terrain, ou sur une carte plate.
   */
  soilAt(i: number, j: number): 0 | 1 | null {
    if (this.relief.flat) {
      return null;
    }
    const level = isUpper(this.relief, i, j) ? 1 : 0;
    const out =
      this.cell(level, i, j)?.hall === GROUND &&
      this.houseAt(level, i, j) === null;
    return out ? level : null;
  }

  /** Cette case du terrain n'a pas de salle : ni au sol, ni taillée dans un plateau */
  earth(i: number, j: number): boolean {
    const { ground } = this.plan;
    const home = this.cell(0, i, j);
    return (
      !!ground &&
      inside({ x: i, z: j, w: 1, d: 1 }, ground) &&
      (home === null || home.hall === GROUND)
    );
  }

  /** Le raccord d'un mètre qui commence au point (i, j) et suit `axis` */
  edge(level: number, axis: Axis, i: number, j: number): Edge {
    return (
      this.edges.get(this.line(level, axis, i, j)) ?? {
        ...{ kind: "none", part: 0, a: null, b: null },
      }
    );
  }

  /** Il y a un plafond au-dessus de cette case */
  roofed(level: number, i: number, j: number): boolean {
    const cell = this.cell(level, i, j);
    const above = this.cell(level + 1, i, j);
    if (level <= 0 && isUpper(this.relief, i, j)) {
      return level < 0;
    }
    // (le terrain couvre une cave, mais un plateau n'est pas un plafond)
    if (above?.floor && (above.hall !== GROUND || level < 0)) {
      return true;
    }
    const hall = cell && this.halls[cell.hall];
    return (
      !!hall &&
      (hall.top === "gable" || hall.top === "flat") &&
      level === hall.level + hall.tall - 1
    );
  }

  private key(level: number, i: number, j: number): number {
    return (level + 2) * 1e6 + (i + 200) * 1e3 + (j + 200);
  }

  private line(level: number, axis: Axis, i: number, j: number): number {
    return this.key(level, i, j) * 2 + (axis === "x" ? 0 : 1);
  }

  /** Ouvre le tour de cette plateforme : on y monte et on en descend de partout */
  private dock({ x, z, level = 0 }: Place): void {
    const { wide } = DECK;
    const [i, j] = [x, z].map((v) => Math.round(v - wide / 2)) as [
      ...[number, number],
    ];
    for (let k = 0; k < wide; k++) {
      this.docks.add(this.line(level, "x", i + k, j));
      this.docks.add(this.line(level, "x", i + k, j + wide));
      this.docks.add(this.line(level, "z", i, j + k));
      this.docks.add(this.line(level, "z", i + wide, j + k));
    }
  }

  /** Range les bâtiments, qui ne partagent leurs cases avec personne */
  private plant(houses: readonly House[]): void {
    houses.forEach((house, at) => {
      const { level, tall, ...rect } = houseVolume(house);
      each(rect, (i, j) => {
        for (let up = level; up < level + tall; up++) {
          const key = this.key(up, i, j);
          const cell = this.cells.get(key);
          if (this.homes.has(key) || (cell && cell.hall !== GROUND)) {
            throw new Error(`Un bâtiment sur autre chose : ${i}, ${j}`);
          }
          this.homes.set(key, at);
        }
      });
    });
  }

  /** Range les salles, décide de leur toit, et ajoute les terrasses et le terrain */
  private settle(plans: readonly Hall[]): Built[] {
    plans.forEach(({ level = 0, tall = 1, ...hall }, at) =>
      each(hall, (i, j) => {
        for (let up = 0; up < tall; up++) {
          const key = this.key(level + up, i, j);
          if (this.cells.has(key)) {
            throw new Error(`Deux salles au même endroit : ${i}, ${j}`);
          }
          this.cells.set(key, { hall: at, floor: up === 0 });
        }
      }),
    );
    const { ground } = this.plan;
    if (ground) {
      each(ground, (i, j) => {
        const key = this.key(isUpper(this.relief, i, j) ? 1 : 0, i, j);
        if (!this.cells.has(key)) {
          this.cells.set(key, { hall: GROUND, floor: true });
        }
      });
    }
    const halls = plans.map((hall): Built => {
      const { level = 0, tall = 1 } = hall;
      let covered = level + tall <= 0;
      each(hall, (i, j) => {
        covered ||= this.cells.has(this.key(level + tall, i, j));
      });
      // (une cour garde son ciel : ce qui la surplombe n'y fait pas un plafond entier)
      const own = topOf(hall);
      const top =
        own === "open" || hall.top === "flat" || !covered ? own : "terrace";
      return { ...hall, level, tall, top };
    });
    const roofs: Built[] = [];
    halls.forEach((hall) => {
      const level = hall.level + hall.tall;
      if (hall.top !== "terrace" || level <= 0) {
        return;
      }
      const at = halls.length + roofs.length;
      let bare = false;
      each(hall, (i, j) => {
        const key = this.key(level, i, j);
        if (!this.cells.has(key)) {
          this.cells.set(key, { hall: at, floor: true });
          bare = true;
        }
      });
      if (bare) {
        const { x, z, w, d, dress, rim, finish } = hall;
        const facade = finish?.facade;
        roofs.push({
          ...{ x, z, w, d, dress, rim, level },
          ...(facade ? { finish: { facade } } : {}),
          ...{ tall: 1, top: "open", roof: true },
        });
      }
    });
    return [...halls, ...roofs];
  }

  /** Ce que cette salle veut de ce côté, à cette case */
  private asked(
    level: number,
    cell: Cell | null,
    side: Side,
    i: number,
    j: number,
  ): Wish | null {
    const hall = cell && this.halls[cell.hall];
    if (!hall) {
      return null;
    }
    const across = side === "n" || side === "s";
    return wish(
      (level === hall.level ? hall.walls : hall.upper)?.[side],
      across ? i - hall.x : j - hall.z,
      across ? hall.w : hall.d,
    );
  }

  /** Décide des raccords de toutes les lignes d'un étage qui suivent `axis` */
  private join(level: number, axis: Axis): void {
    const { x, z, w, d } = this.bounds;
    const [rows, long] = axis === "x" ? [d, w] : [w, d];
    for (let row = 0; row <= rows; row++) {
      const at = (k: number): [number, number] =>
        axis === "x" ? [x + k, z + row] : [x + row, z + k];
      const line: { a: Cell | null; b: Cell | null; want: Wish | null }[] = [];
      for (let k = 0; k < long; k++) {
        const [i, j] = at(k);
        const [pi, pj] = axis === "x" ? [i, j - 1] : [i - 1, j];
        const [a, b] = [this.cell(level, pi, pj), this.cell(level, i, j)];
        const [after, before] = AFTER[axis];
        const wants = [
          this.asked(level, a, after, pi, pj),
          this.asked(level, b, before, i, j),
        ].filter((one) => one !== null);
        const same = a?.hall === b?.hall;
        line.push({
          ...{ a, b },
          want: same
            ? this.within(a, b)
            : (wants.find(({ kind }) => kind !== "wall") ??
              wants[0] ??
              this.usual(a, b)),
        });
      }
      this.meet(line);
      line.forEach(({ a, b, want }, k) => {
        const [i, j] = at(k);
        const out = this.exits.has(this.line(level, axis, i, j));
        const { kind, part } = this.docked(
          allow(want ?? WALL, a, b, out),
          this.line(level, axis, i, j),
        );
        const next = line[part === 0 ? k + 1 : k - 1]?.want;
        // (la moitié d'une porte n'est pas une porte)
        const whole =
          !isOpening(kind) || (next?.kind === kind && next.part === 1 - part);
        if (a || b) {
          this.edges.set(this.line(level, axis, i, j), {
            ...(whole ? { kind, part } : WALL),
            ...{ a, b },
          });
        }
      });
    }
  }

  /** Les pleins et les creux de chaque bord crénelé, d'un coin au suivant */
  private crenelate(level: number, axis: Axis): void {
    const { x, z, w, d } = this.bounds;
    const [rows, long] = axis === "x" ? [d, w] : [w, d];
    const other = axis === "x" ? "z" : "x";
    for (let row = 0; row <= rows; row++) {
      const at = (k: number): [number, number] =>
        axis === "x" ? [x + k, z + row] : [x + row, z + k];
      const has = (k: number) =>
        k < long && this.edge(level, axis, ...at(k)).kind === "battlement";
      // (un autre raccord qui arrive là fait un coin)
      const turns = (k: number) => {
        const [i, j] = at(k);
        const [pi, pj] = axis === "x" ? [i, j - 1] : [i - 1, j];
        return [
          this.edge(level, other, i, j),
          this.edge(level, other, pi, pj),
        ].some(({ kind }) => kind !== "none");
      };
      for (let from = 0; from < long; from++) {
        if (!has(from)) {
          continue;
        }
        let to = from + 1;
        while (has(to) && !turns(to)) {
          to++;
        }
        for (let k = from; k < to; k++) {
          const line = this.line(level, axis, ...at(k));
          const part = isMerlon(k - from, to - from) ? 1 : 0;
          this.edges.set(line, { ...this.edges.get(line)!, part });
        }
        from = to - 1;
      }
    }
  }

  private docked(want: Wish, line: number): Wish {
    return isLow(want.kind) && this.docks.has(line) ? NONE : want;
  }

  /** Dans une même salle : rien, sauf autour d'une trémie */
  private within(a: Cell | null, b: Cell | null): Wish {
    return a && b && a.floor !== b.floor ? { kind: "rail", part: 0 } : NONE;
  }

  /** Sans réglage ; nul quand deux salles se touchent et doivent s'ouvrir */
  private usual(a: Cell | null, b: Cell | null): Wish | null {
    const [one, two] = [a, b].map((cell) =>
      cell ? this.halls[cell.hall] : undefined,
    );
    // (au bord du terrain, ou d'une terrasse à l'autre)
    if ((!one && !two) || (one?.roof && two?.roof)) {
      return NONE;
    }
    if (one && two) {
      return a!.floor && b!.floor ? null : WALL;
    }
    const roof = one?.roof ? one : two?.roof ? two : null;
    return roof ? { kind: brinkOf(roof), part: 0 } : WALL;
  }

  /** Ouvre au milieu chaque suite de cases où deux mêmes salles se touchent */
  private meet(
    line: { a: Cell | null; b: Cell | null; want: Wish | null }[],
  ): void {
    for (let from = 0; from < line.length; from++) {
      const { a, b, want } = line[from]!;
      if (want) {
        continue;
      }
      let to = from;
      while (
        line[to] &&
        !line[to]!.want &&
        line[to]!.a!.hall === a!.hall &&
        line[to]!.b!.hall === b!.hall
      ) {
        to++;
      }
      const long = to - from;
      const kind = long >= 4 ? "arch" : "door";
      const first = from + Math.floor((long - 2) / 2);
      for (let k = from; k < to; k++) {
        const open = long >= 2 && (k === first || k === first + 1);
        line[k]!.want = open ? { kind, part: k === first ? 0 : 1 } : WALL;
      }
      from = to - 1;
    }
  }
}

/** Mure ce qui ne mène nulle part, et borde ce qui donne sur le vide */
function allow(want: Wish, a: Cell | null, b: Cell | null, out: boolean): Wish {
  const passes = isDoorway(want.kind) || want.kind === "none";
  if (out && (a || b)) {
    return passes ? want : NONE;
  }
  // (au bord du terrain, c'est la clôture qui arrête)
  const fenced = (a ?? b)?.hall === GROUND && !(a && b);
  if (!passes || fenced || (a && b && a.floor === b.floor)) {
    return want;
  }
  return want.kind === "none" && (a?.floor || b?.floor)
    ? { kind: "rail", part: 0 }
    : WALL;
}

/** Un mur, percé ou non */
export const walled = (kind: Joint) => kind === "wall" || isOpening(kind);

/** De quels côtés d'un raccord il y a une salle : 1 nord, 2 sud, 4 ouest, 8 est */
export const sidesOf = (axis: Axis, { a, b }: Edge): number => {
  const [before, after] = axis === "x" ? [1, 2] : [4, 8];
  const room = (cell: Cell | null) => !!cell && cell.hall !== GROUND;
  return (room(a) ? before : 0) | (room(b) ? after : 0);
};

/** Ce qu'il faut savoir d'une grille pour la dessiner */
export type Grid = Pick<
  Lattice,
  | ("plan" | "bounds" | "low" | "high" | "halls")
  | ("cell" | "edge" | "roofed" | "houseAt" | "relief" | "earth" | "soilAt")
>;

/**
 * La même grille vue de haut, à cet étage : rien au-dessus, et plus aucun toit. Les murs
 * que rien ne couvre s'arrêtent alors d'eux-mêmes à la hauteur d'un mur libre.
 */
export function cutaway(lattice: Lattice, level: number): Grid {
  const { plan, bounds, halls, low, relief } = lattice;
  return {
    ...{ plan, bounds, halls, low, high: Math.min(level, lattice.high) },
    ...{ relief, earth: (i, j) => lattice.earth(i, j) },
    soilAt: (i, j) => lattice.soilAt(i, j),
    cell: (at, i, j) => (at > level ? null : lattice.cell(at, i, j)),
    edge: (at, axis, i, j) =>
      at > level
        ? { kind: "none", part: 0, a: null, b: null }
        : lattice.edge(at, axis, i, j),
    roofed: (at, i, j) =>
      at < level &&
      // (sous un plateau d'un étage, il n'y a que de la terre, puis la cave)
      (at <= 0 && isUpper(relief, i, j)
        ? at < 0
        : !!lattice.cell(at + 1, i, j)?.floor),
    houseAt: (at, i, j) => lattice.houseAt(at, i, j),
  };
}

/** Ces deux rectangles ont au moins une case en commun */
export const crosses = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.z < b.z + b.d && b.z < a.z + a.d;

/** Le premier rectangle est tout entier dans le second */
export const inside = (a: Rect, b: Rect): boolean =>
  a.x >= b.x && a.z >= b.z && a.x + a.w <= b.x + b.w && a.z + a.d <= b.z + b.d;

/** Toutes les cases d'un rectangle */
export function each(
  { x, z, w, d }: Rect,
  visit: (i: number, j: number) => void,
): void {
  for (let j = z; j < z + d; j++) {
    for (let i = x; i < x + w; i++) {
      visit(i, j);
    }
  }
}
