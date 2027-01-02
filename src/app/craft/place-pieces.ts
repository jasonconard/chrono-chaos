import {
  type Circuit,
  FLIGHT,
  FREE_WALL,
  HALF,
  Joint,
  LEVELS,
  ROOF,
  SIDES,
  type House,
  STOREY,
  type Side,
  type Sign,
  type Thing,
  CLEAR,
  flightRect,
  isOpening,
} from "./blueprint";
import {
  LOWER,
  around,
  flightSides,
  nearBuilt,
  postsOf,
  ridgeOf,
  shiftOf,
  solidEnd,
} from "./build-room";
import { DROP, GONE, LOW, rawOf } from "./caps";
import { leafOwner, leavesOf } from "./doors";
import { type Dress, dressOf, indoors, onRoof, pierced } from "./dresses";
import { LAMPS } from "./lamps";
import { ceilingIn, heldBy, placeHouses, toppedOut } from "./place-houses";
import {
  type Axis,
  type Built,
  type Cell,
  GROUND,
  type Grid,
  Lattice,
  cutaway,
  each,
  sidesOf,
  walled,
} from "./lattice";
import { cornicePieces } from "./cornices";
import { rimPieces } from "./rim-pieces";
import { rimOf } from "./rims";
import { fenceDress, fenceKind, fencePieces } from "./fences";
import { tuftsOf } from "./grass";
import { SHAPES } from "./shapes";
import { storeyAt } from "./storeys";
import { isApart } from "./cars";
import { isExtra } from "./extras";

/** On garde ce qui est du côté négatif : a·x + b·y + c·z ≤ d, dans le repère de la pièce */
export type Plane = readonly [a: number, b: number, c: number, d: number];

/** Une pièce du kit, posée ; son repère : la face d'un mur regarde vers +z */
export interface Placed {
  readonly piece: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Degrés, autour de la verticale */
  readonly turn: number;
  readonly scale?: readonly [number, number, number];
  /** Son habillage ; nul pour un objet, déjà peint */
  readonly dress: Dress | null;
  /** Un mètre de décalage dans la matière, en large et en haut : les voisines se suivent */
  readonly shift?: readonly [number, number];
  readonly clip?: readonly Plane[];
  readonly image?: string;
  /** Pour une lampe, son circuit */
  readonly circuit?: Circuit;
  /** Le rang de l'objet d'où elle vient, dans `things` */
  readonly thing?: number;
  /** En l'air : le socle d'une façade devient un bandeau */
  readonly raised?: boolean;
  /** Vue de haut : les côtés où ce mur a une salle, et sa façon d'être coupé (caps.ts) */
  readonly sides?: number;
  /** Dehors, sur un terrain sculpté : vu de haut, rien ne la coupe */
  readonly outside?: true;
}

const LEFT: Plane = [-1, 0, 0, -HALF];
const below = (y: number): Plane => [0, 1, 0, y];
const above = (y: number): Plane => [0, -1, 0, -y];
const FACES: Readonly<Record<Side, number>> = {
  ...{ s: 0, e: 90, n: 180, w: 270 },
};
/** Les quarts autour d'un point : vers +x+z, puis +x-z, -x-z et -x+z */
const QUARTERS = [
  { turn: 0, dx: 0, dz: 0, arms: [0, 2] },
  { turn: 90, dx: 0, dz: -1, arms: [0, 3] },
  { turn: 180, dx: -1, dz: -1, arms: [1, 3] },
  { turn: 270, dx: -1, dz: 0, arms: [1, 2] },
] as const;
/** Les raccords autour d'un point, dans l'ordre d'`around` */
const armsAt = (
  i: number,
  j: number,
): readonly (readonly [Axis, number, number])[] => [
  ["x", i, j],
  ["x", i - 1, j],
  ["z", i, j],
  ["z", i, j - 1],
];
const odd = (n: number) => Math.abs(n % 2);
/** À combien de l'égout est le toit d'une salle, à cet endroit de sa largeur (vu à plat) */
const rise = (hall: Built, at: number): number => {
  const [from, wide] =
    ridgeOf(hall) === "x" ? [hall.z, hall.d] : [hall.x, hall.w];
  return Math.min(at - from, from + wide - at);
};
/** Jusqu'où un objet est accroché à un mur, depuis la ligne de la grille (m) */
const HOOK = 0.5;
/** Sous un mur, le bord d'un plancher avance comme son soubassement, de 21 cm */
const PROUD = [1, 1, 1.2] as const;

/**
 * La liste des pièces à souder pour dessiner une carte, dans le repère du monde. Elle
 * ne lit que la grille (lattice.ts), comme les blocs : on touche ce qu'on voit. `leaves` :
 * les battants aussi, fermés, ce qui se casse et les voitures ; en jeu, cela bouge et se dessine à part
 * (doors.ts, breakables.ts, cars.ts).
 */
export const placePieces = (lattice: Lattice, leaves = false): Placed[] =>
  settled(new Placer(lattice, postsOf(lattice), null, leaves));

/**
 * La même carte vue de haut à cet étage (model.ts) : sans rien au-dessus ni aucun toit,
 * ses murs fermés sur le dessus, et prêts à être coupés du côté de la caméra.
 */
export const placeCut = (lattice: Lattice, level: number): Placed[] =>
  settled(new Placer(cutaway(lattice, level), postsOf(lattice), level, true));

function settled(placer: Placer): Placed[] {
  placer.run();
  return shifted(placer);
}

function shifted({ lattice, placed }: Placer): Placed[] {
  const [dx, dz] = shiftOf(lattice);
  return placed.map((one) => ({ ...one, x: one.x + dx, z: one.z + dz }));
}

/** Un seul objet, avec sa chaîne s'il pend ; il n'a pas à être dans la carte */
export function placeThing(lattice: Lattice, thing: Thing): Placed[] {
  const placer = new Placer(lattice, [], null, false);
  placer.thing(thing, 0);
  return shifted(placer);
}

/** Une face d'un raccord : son genre, sa largeur, son côté, et ce qu'elle sépare */
interface Face {
  readonly kind: Joint;
  readonly long: number;
  /** Tournée vers le sud ou l'est */
  readonly near: boolean;
  readonly mine: Cell | null;
  readonly other: Cell | null;
  /** Vue de haut : les côtés où il y a une salle */
  readonly sides?: number;
}

class Placer {
  readonly placed: Placed[] = [];

  /** `cut` : l'étage qu'on regarde de haut ; nul pour la carte entière */
  constructor(
    readonly lattice: Grid,
    private readonly posts: ReturnType<typeof postsOf>,
    private readonly cut: number | null,
    /** Dessiner aussi les battants, et ce qui se casse */
    private readonly leaves: boolean,
  ) {}

  run(): void {
    const { plan, bounds, low, high, halls } = this.lattice;
    const { x, z, w, d } = bounds;
    const near = nearBuilt(this.lattice);
    for (let level = low; level <= high; level++) {
      for (let j = z; j <= z + d; j++) {
        for (let i = x; i <= x + w; i++) {
          if (!near(i, j)) {
            continue;
          }
          this.cell(level, i, j);
          this.edge(level, "x", i, j);
          this.edge(level, "z", i, j);
          this.node(level, i, j);
        }
      }
    }
    this.placed.push(...cornicePieces(this.lattice, this.cut !== null));
    halls.forEach((hall) => {
      if (this.cut === null) {
        this.beams(hall);
        this.roof(hall);
        this.front(hall);
      }
    });
    for (const { x, y, z } of this.posts) {
      const level = Math.round(y / STOREY);
      if (this.shows(y)) {
        const dress = this.porter(level, x, z);
        this.put("poteau", x, y, z, 0, dress, this.stump(level, x, z));
      }
    }
    for (const flight of plan.flights ?? []) {
      if (this.shows((flight.level ?? 0) * STOREY)) {
        this.flight(flight);
      }
    }
    this.placed.push(...placeHouses(plan, this.cut, this.leaves));
    plan.things?.forEach((thing, at) => {
      // (les figurants bougent : render/extras/)
      if (!isExtra(thing) && (this.leaves || !isApart(thing))) {
        this.thing(thing, at);
      }
    });
    plan.signs?.forEach((sign) => this.sign(sign));
    if (plan.ground && this.shows(0)) {
      this.fence();
      this.meadow();
    }
  }

  /** Un objet, et la chaîne qui le tient */
  thing(thing: Thing, at: number): void {
    const { piece, x, z, turn = 0, scale: s = 1 } = thing;
    const y = (thing.level ?? 0) * STOREY + (thing.y ?? 0);
    const house = this.houseAt(thing.level ?? 0, x, z);
    const { cut } = this;
    const lift = this.lift(x, z);
    // (dehors, la hauteur se compte depuis le sol ; vue d'une cave, une fosse ne se voit pas)
    const buried = cut !== null && cut < 0 && lift !== null && lift < 0;
    if (
      buried ||
      !this.shows(y - (lift ?? 0)) ||
      (house && cut !== null && toppedOut(house, y, cut))
    ) {
      return;
    }
    this.chain(thing, at);
    this.placed.push({
      ...{ piece, x, y, z, turn, scale: [s, s, s] },
      ...{ dress: null, circuit: thing.circuit, thing: at },
      ...(SHAPES[piece]
        ? {}
        : this.hooked(storeyAt(this.lattice, x, y, z), x, z)),
      ...(lift === null ? {} : { outside: true }),
    });
  }

  /** Vue de haut, la hauteur du terrain sculpté, dehors ; nul ailleurs */
  private lift(x: number, z: number): number | null {
    const { lattice, cut } = this;
    const soil = lattice.soilAt(Math.floor(x), Math.floor(z));
    return cut === null || soil === null ? null : lattice.relief.heightAt(x, z);
  }

  /** Vue de haut, ce qui commence au-dessus de l'étage regardé disparaît */
  private shows(y: number): boolean {
    return this.cut === null || y < (this.cut + 1) * STOREY - 0.05;
  }

  /** Accroché à un mur : il est coupé avec lui */
  private hooked(level: number, x: number, z: number): Partial<Placed> {
    if (this.cut === null) {
      return {};
    }
    const house = this.houseAt(level, x, z);
    if (house) {
      const sides = level === this.cut ? heldBy(house, level, x, z) : 0;
      return sides ? { sides } : {};
    }
    const wall = this.beside(level, x, z).find(({ kind }) => walled(kind));
    return wall ? { sides: wall.sides } : {};
  }

  /** Le bâtiment qui couvre ce point à cet étage */
  private houseAt(level: number, x: number, z: number): House | undefined {
    const at = this.lattice.houseAt(level, Math.floor(x), Math.floor(z));
    return at === null ? undefined : this.lattice.plan.houses?.[at];
  }

  /** Accroché plus haut que le mur, à une fausse façade qu'on ne montre pas */
  private bare(x: number, y: number, z: number): boolean {
    const level = Math.floor(y / STOREY + 1e-3);
    const wall = (at: number) =>
      this.beside(at, x, z).some(({ kind }) => walled(kind));
    if (this.cut === null || wall(level + 1)) {
      return false;
    }
    return wall(level)
      ? y - level * STOREY > FREE_WALL
      : this.beside(level, x, z).length === 0 && wall(level - 1);
  }

  /** Les raccords à portée de ce point, le plus proche d'abord */
  private beside(level: number, x: number, z: number) {
    return (["x", "z"] as const)
      .flatMap((axis) => {
        const [along, across] = axis === "x" ? [x, z] : [z, x];
        const [k, row] = [Math.floor(along), Math.round(across)];
        const [i, j] = axis === "x" ? [k, row] : [row, k];
        const edge = this.lattice.edge(level, axis, i, j);
        const far = Math.abs(across - row);
        return edge.kind !== "none" && far <= HOOK
          ? [{ far, kind: edge.kind, sides: sidesOf(axis, edge) }]
          : [];
      })
      .sort((one, two) => one.far - two.far);
  }

  /** Vue de haut, un poteau qui ne porte plus rien n'est qu'un repère au bord du sol */
  private stump(level: number, i: number, j: number): Partial<Placed> {
    const held = QUARTERS.some(({ dx, dz }) =>
      this.lattice.roofed(level, i + dx, j + dz),
    );
    if (this.cut === null || held) {
      return {};
    }
    this.put(
      "coupe-coin",
      i,
      level * STOREY + LOW,
      j,
      0,
      this.raw(level, i, j),
      {
        scale: [0.57, 1, 0.57],
      },
    );
    return { clip: [below(LOW)] };
  }

  private dressIn(cell: Cell | null): Dress | null {
    const hall = cell && this.lattice.halls[cell.hall];
    return hall ? dressOf(hall) : null;
  }

  /** Ce que montre un mur coupé à ce point */
  private raw(level: number, i: number, j: number): Dress {
    return rawOf(
      ...QUARTERS.map(({ dx, dz }) =>
        this.dressIn(this.lattice.cell(level, i + dx, j + dz)),
      ),
    );
  }

  /** Les murs qui arrivent à ce point */
  private arms(level: number, i: number, j: number) {
    return around(this.lattice, level, i, j).flatMap(({ edge, start }, at) =>
      solidEnd(edge, start)
        ? [{ at, edge, sides: sidesOf(at < 2 ? "x" : "z", edge) }]
        : [],
    );
  }

  /** Le mur continue tout droit, pareil : son dessus passe sans s'arrêter */
  private straight(level: number, i: number, j: number): boolean {
    const [one, two, ...more] = this.arms(level, i, j);
    return (
      !!one &&
      !!two &&
      more.length === 0 &&
      one.at >> 1 === two.at >> 1 &&
      one.sides === two.sides &&
      one.edge.kind === "wall" &&
      two.edge.kind === "wall"
    );
  }

  /** Le dessus d'un mètre de mur, ou d'une ouverture : celui-ci part avec son linteau */
  private lid(level: number, axis: Axis, i: number, j: number): void {
    const { kind, ...edge } = this.lattice.edge(level, axis, i, j);
    const raw = rawOf(...[edge.a, edge.b].map((one) => this.dressIn(one)));
    const flag = kind === "wall" ? DROP : GONE;
    const sides =
      level === this.cut ? sidesOf(axis, { kind, ...edge }) | flag : 0;
    const [x, z, turn] = axis === "x" ? [i, j, 0] : [i, j + 1, 90];
    const ends = [[i, j], axis === "x" ? [i + 1, j] : [i, j + 1]].map(
      ([ti, tj]) => this.corner(level, ti!, tj!),
    );
    const [left, right] = axis === "x" ? ends : ends.reverse();
    this.put("coupe", x, level * STOREY + FREE_WALL, z, turn, raw, {
      sides,
      clip: [
        ...(left ? [LEFT] : []),
        ...(right ? [[1, 0, 0, 1 - HALF] as const] : []),
      ],
    });
  }

  /** Un point où le dessus des murs a son propre carré */
  private corner(level: number, i: number, j: number): boolean {
    return this.arms(level, i, j).length > 0 && !this.straight(level, i, j);
  }

  /**
   * Le dessus d'un coin, une fois par sorte de mur qui y arrive : il tient tant que l'un
   * d'eux tient, et montre alors le bout de celui-là.
   */
  private lids(level: number, i: number, j: number): void {
    if (!this.corner(level, i, j)) {
      return;
    }
    const kinds = new Set(this.arms(level, i, j).map(({ sides }) => sides));
    const shown = level === this.cut;
    const y = level * STOREY;
    const raw = this.raw(level, i, j);
    for (const sides of kinds) {
      this.put("coupe-coin", i, y + FREE_WALL, j, 0, raw, {
        sides: shown ? sides | DROP : 0,
      });
      if (shown && kinds.size > 1) {
        this.put("coupe-bout", i, y, j, 0, raw, { sides });
      }
    }
  }

  /** La chaîne d'une lampe pendue, jusqu'au plafond */
  private chain(
    { piece, x, z, y = 0, level = 0, scale = 1 }: Thing,
    at: number,
  ): void {
    const hung = LAMPS[piece]?.hung;
    if (hung === undefined || y === 0) {
      return;
    }
    const [i, j] = [Math.floor(x), Math.floor(z)];
    let up = level;
    while (up <= this.lattice.high && !this.lattice.roofed(up, i, j)) {
      up++;
    }
    const from = level * STOREY + y + hung * scale;
    const house = this.houseAt(level, x, z);
    const roof = up <= this.lattice.high ? up * STOREY + CLEAR : null;
    const top = house ? ceilingIn(house, x, level * STOREY + y, z) : roof;
    if (top !== null && top - from > 0.03) {
      const dress = this.near(level, i, j);
      const long = [1, top - from, 1] as const;
      this.put("chaine", x, from, z, 0, dress, { scale: long, thing: at });
    }
  }

  private put(
    piece: string,
    x: number,
    y: number,
    z: number,
    turn: number,
    dress: Dress,
    more: Partial<Placed> = {},
  ): void {
    this.placed.push({ piece, x, y, z, turn, dress, ...more });
  }

  private hallOf(cell: Cell | null): Built | undefined {
    return cell ? this.lattice.halls[cell.hall] : undefined;
  }

  /** À l'air libre, ou sous un porche : le mur y montre sa façade */
  private outdoors(cell: Cell | null): boolean {
    const hall = this.hallOf(cell);
    return !hall || !!hall.roof || !!dressOf(hall).outside;
  }

  /** Une des salles qui touchent ce point */
  private around(level: number, i: number, j: number): Built | undefined {
    const cells = QUARTERS.map(({ dx, dz }) =>
      this.lattice.cell(level, i + dx, j + dz),
    );
    const inside = cells.find((cell) => !this.outdoors(cell));
    const some = inside ?? cells.find((cell) => this.hallOf(cell));
    return this.hallOf(some ?? null);
  }

  /** L'habillage d'une des salles qui touchent ce point ; à défaut, celui de la cave dessous */
  private near(level: number, i: number, j: number): Dress {
    const hall = this.around(level, i, j) ?? this.around(level - 1, i, j);
    return dressOf(hall ?? { dress: "" });
  }

  /** Celui d'un poteau : sans salle à son pied, celle qu'il porte */
  private porter(level: number, i: number, j: number): Dress {
    let hall = this.around(level, i, j);
    for (let up = level + 1; !hall && up <= LEVELS.high; up++) {
      hall = this.around(up, i, j);
    }
    return dressOf(hall ?? { dress: "" });
  }

  /** Rien n'arrête ce mur : ni plancher, ni toit, ni quoi que ce soit au-dessus */
  private free(level: number, axis: Axis, i: number, j: number): boolean {
    const [pi, pj] = axis === "x" ? [i, j - 1] : [i - 1, j];
    const { lattice } = this;
    return (
      !lattice.roofed(level, i, j) &&
      !lattice.roofed(level, pi, pj) &&
      !this.borne(level, axis, i, j)
    );
  }

  /** Un mur, des barreaux ou un garde-corps reposent sur ce raccord */
  private borne(level: number, axis: Axis, i: number, j: number): boolean {
    return this.lattice.edge(level + 1, axis, i, j).kind !== "none";
  }

  /** Le sol et le plafond d'une case, coupés au nu des murs */
  private cell(level: number, i: number, j: number): void {
    const { lattice } = this;
    const cell = lattice.cell(level, i, j);
    const hall = this.hallOf(cell);
    if (!hall) {
      return;
    }
    const shut = ({ kind }: { kind: Joint }) =>
      ["wall", "window", "glass", "curtain"].includes(kind);
    const clip: Plane[] = [];
    if (shut(lattice.edge(level, "z", i, j))) clip.push([-1, 0, 0, -HALF]);
    if (shut(lattice.edge(level, "z", i + 1, j)))
      clip.push([1, 0, 0, 1 - HALF]);
    if (shut(lattice.edge(level, "x", i, j))) clip.push([0, 0, -1, -HALF]);
    if (shut(lattice.edge(level, "x", i, j + 1)))
      clip.push([0, 0, 1, 1 - HALF]);
    const own = dressOf(hall);
    const dress = hall.roof && (own.flat ?? own.deck) ? onRoof(own) : own;
    const y = level * STOREY;
    const shift = [odd(i), odd(j)] as const;
    if (cell!.floor && !dress.bare) {
      this.put("sol", i, y, j, 0, dress, { clip, shift });
    }
    // (de haut, on ne voit jamais le dessous d'un plancher)
    if (lattice.roofed(level, i, j) && this.cut === null) {
      this.put("plafond", i, y, j, 0, dress, { clip, shift });
    }
  }

  /** Les deux faces d'un mètre de raccord, et ce qui borde un vide */
  private edge(level: number, axis: Axis, i: number, j: number): void {
    const { lattice } = this;
    const whole = lattice.edge(level, axis, i, j);
    const { kind, part, a, b } = whole;
    const [pi, pj] = axis === "x" ? [i, j - 1] : [i - 1, j];
    const y = level * STOREY;
    const cut = this.cut !== null;
    const sides = cut && walled(kind) ? sidesOf(axis, whole) : undefined;
    // (le côté sud ou est, puis le côté nord ou ouest)
    for (const near of [true, false]) {
      const [mine, other] = near ? [b, a] : [a, b];
      const [ci, cj] = near ? [i, j] : [pi, pj];
      const long = isOpening(kind) ? 2 : 1;
      const turn = axis === "x" ? (near ? 0 : 180) : near ? 90 : 270;
      const back = axis === "x" ? !near : near;
      const x = i + (axis === "x" && back ? long : 0);
      const z = j + (axis === "z" && back ? long : 0);
      const place = (piece: string, dress: Dress, more?: Partial<Placed>) =>
        this.put(piece, x, y, z, turn, dress, {
          shift: [long === 1 ? odd(axis === "x" ? x : z) : 0, 0],
          ...{ sides, ...more },
        });
      const roofed = lattice.roofed(level, ci, cj);
      // (vue de haut, une cave et une carte sans terrain se voient aussi de dehors)
      if (walled(kind) && part === 0 && (mine || level > 0 || cut)) {
        this.face(
          level,
          axis,
          i,
          j,
          { kind, long, near, mine, other, sides },
          place,
        );
      }
      // (autour d'une descente en plein terrain, il n'y a de salle qu'en dessous)
      const hall =
        this.hallOf(mine) ??
        this.hallOf(other) ??
        (kind === "rail" ? this.around(level - 1, i, j) : undefined);
      if (this.leaves && hall && near && kind === "swing" && part === 0) {
        const both = [other, mine].flatMap((cell) => this.hallOf(cell) ?? []);
        const dress = leafOwner(both.map(dressOf)) ?? dressOf(hall);
        for (const leaf of leavesOf(axis, i, j)) {
          this.put("battant", leaf.x, y, leaf.z, leaf.turn, dress, { sides });
        }
      }
      if (!hall || walled(kind)) {
        continue;
      }
      const dress = dressOf(hall);
      const bars = kind === "bars";
      const [oi, oj] = near ? [pi, pj] : [i, j];
      // Le bord d'un plancher : au-dessus de ce raccord, puis à ses pieds
      const borne = bars && this.borne(level, axis, i, j);
      if (!roofed && (borne || lattice.roofed(level, oi, oj))) {
        const clip = this.ends(axis, i, j, near, 1, (ti, tj) =>
          lattice.roofed(level, ti, tj),
        );
        const above = lattice.edge(level + 1, axis, i, j);
        place("rive", this.outdoors(mine) ? dress : indoors(dress), {
          ...{ clip, scale: walled(above.kind) ? PROUD : undefined },
        });
      }
      if (!mine?.floor && other?.floor && other.hall !== GROUND) {
        place("seuil", dress);
      }
      const hung = this.lattice.roofed(level, oi, oj);
      const porch = dressOf(this.hallOf(other) ?? hall).outside;
      if (!roofed && hung && porch && !bars) {
        place("frise", dress);
      }
      if (near && kind === "rail") {
        place("balustrade", dress);
      }
      if (near && kind === "parapet") {
        place("parapet", dress);
      }
      if (near && kind === "battlement") {
        place(part ? "merlon" : "creneau", dress);
      }
      if (near && bars) {
        place("cloture-fer", dress, {
          clip: this.free(level, axis, i, j) ? [below(FREE_WALL)] : [],
          ...(cut ? { sides: sidesOf(axis, whole) } : {}),
        });
      }
    }
    if (cut && walled(kind) && this.free(level, axis, i, j)) {
      this.lid(level, axis, i, j);
    } else if (walled(kind) && this.free(level, axis, i, j)) {
      const hall = this.hallOf(a) ?? this.hallOf(b);
      const [x, z, turn] = axis === "x" ? [i, j, 0] : [i, j + 1, 90];
      if (hall) {
        this.put("chaperon", x, y, z, turn, dressOf(hall));
      }
    }
  }

  /** Où un bord de plancher en croise un autre : il s'arrête à son nu */
  private ends(
    axis: Axis,
    i: number,
    j: number,
    near: boolean,
    long: number,
    full: (i: number, j: number) => boolean,
  ): Plane[] {
    const side = (k: number) => {
      const across = near ? 0 : -1;
      return axis === "x" ? full(i + k, j + across) : full(i + across, j + k);
    };
    const [before, after] = [side(-1), side(long)];
    // (vu de face, la gauche est vers l'ouest au sud, vers l'est au nord)
    const [left, right] =
      (axis === "x") === near ? [before, after] : [after, before];
    return [
      ...(left ? [LEFT] : []),
      ...(right ? [[1, 0, 0, long - HALF] as const] : []),
    ];
  }

  /** La face d'un mur, vue d'un côté */
  private face(
    level: number,
    axis: Axis,
    i: number,
    j: number,
    { kind, long, near, mine, other, sides }: Face,
    place: (piece: string, dress: Dress, more?: Partial<Placed>) => void,
  ): void {
    const { lattice } = this;
    // (sous terre, le dos d'un mur est comme son endroit)
    const out = this.outdoors(mine) && (!!mine || level >= 0);
    const owner =
      out && !this.outdoors(other)
        ? this.hallOf(other)
        : (this.hallOf(mine) ?? this.hallOf(other));
    if (!owner) {
      return;
    }
    // Un mur perpendiculaire, de ce côté : la face s'arrête contre lui
    const k = axis === "x" ? (near ? 2 : 3) : near ? 0 : 1;
    const arm = (ti: number, tj: number) => {
      const { edge, start } = around(lattice, level, ti, tj)[k];
      return (
        solidEnd(edge, start) &&
        (this.free(level, ...armsAt(ti, tj)[k]!) ? "low" : "tall")
      );
    };
    const [first, last] =
      axis === "x"
        ? [arm(i, j), arm(i + long, j)]
        : [arm(i, j), arm(i, j + long)];
    const [left, right] =
      (axis === "x") === near ? [first, last] : [last, first];
    const [ci, cj] = near ? [i, j] : axis === "x" ? [i, j - 1] : [i - 1, j];
    const roofed = lattice.roofed(level, ci, cj);
    const free = this.free(level, axis, i, j);
    const clip: Plane[] = [
      ...(left ? [LEFT] : []),
      ...(right ? [[1, 0, 0, long - HALF] as const] : []),
      ...(free ? [below(FREE_WALL)] : out && roofed ? [below(CLEAR)] : []),
    ];
    const names: Partial<Record<Joint, string>> = {
      ...{ wall: "", door: "-porte", swing: "-porte", arch: "-arche" },
      ...{ window: "-fenetre", glass: "-vitre", curtain: "-baie" },
    };
    const whole = dressOf(owner);
    const dress = kind === "wall" ? whole : pierced(whole);
    // (posée sur un plateau, une salle du premier touche le sol)
    const more = { clip, raised: level > 0 && mine?.hall !== GROUND };
    place((out ? "facade" : "mur") + names[kind], dress, more);
    // (contre un mur sans toit, elle reprend au-dessus de lui)
    if (out && !roofed && !free) {
      const strips: Plane[] = [
        ...(left === "low" ? [[1, 0, 0, HALF] as const] : []),
        ...(right === "low" ? [[-1, 0, 0, HALF - long] as const] : []),
      ];
      for (const strip of strips) {
        place("facade" + names[kind], dress, {
          ...{ ...more, clip: [strip, above(FREE_WALL)] },
        });
      }
    }
    if (!out && !roofed && !free) {
      for (let k = 0; k < long; k++) {
        place("bande", dress, {
          clip: clip.map(([a, b, c, d]) => [a, b, c, d - a * k] as const),
          ...this.along(axis, i, j, near, long, k),
        });
      }
    }
    const flank = (k: number) => {
      const [ti, tj] = axis === "x" ? [i + k, j] : [i, j + k];
      return lattice.edge(level, axis, ti, tj).kind === "wall";
    };
    const { shutter } = dress.paints;
    if (kind === "window" && out && shutter && flank(-1) && flank(2)) {
      // (coupés, il n'en resterait qu'un doigt)
      const shut = this.cut === null ? {} : { sides: sides! | GONE };
      place("volets", dress, { clip, ...shut });
    }
  }

  /** La k-ième case d'une face large de deux */
  private along(
    axis: Axis,
    i: number,
    j: number,
    near: boolean,
    long: number,
    k: number,
  ): { x: number; z: number } {
    const forward = (axis === "x") === near;
    const at = forward ? k : long - k;
    return axis === "x" ? { x: i + at, z: j } : { x: i, z: j + at };
  }

  /** Les angles sortants des murs, et les poteaux des bords */
  private node(level: number, i: number, j: number): void {
    const { lattice } = this;
    const y = level * STOREY;
    const ends = around(lattice, level, i, j);
    const solid = ends.map(({ edge, start }) => solidEnd(edge, start));
    const roofs = QUARTERS.map(({ dx, dz }) =>
      lattice.roofed(level, i + dx, j + dz),
    );
    if (solid.some(Boolean)) {
      const free =
        !roofs.some(Boolean) &&
        around(lattice, level + 1, i, j).every(
          ({ edge }) => edge.kind === "none",
        );
      const dress = this.near(level, i, j);
      const sides =
        this.cut === null
          ? undefined
          : this.arms(level, i, j).reduce((sum, arm) => sum | arm.sides, 0);
      let corner = false;
      QUARTERS.forEach(({ turn, dx, dz, arms }, k) => {
        if (solid[arms[0]] || solid[arms[1]]) {
          return;
        }
        corner = true;
        const cell = lattice.cell(level, i + dx, j + dz);
        const out = this.outdoors(cell) && (!!cell || level >= 0);
        if (!cell && level <= 0 && this.cut === null) {
          return;
        }
        const top = free ? FREE_WALL : roofs[k] ? CLEAR : STOREY;
        const own = this.hallOf(cell);
        this.put(
          ...([out ? "angle-facade" : "angle", i, y, j, turn] as const),
          out || !own ? dress : dressOf(own),
          { clip: [below(top)], sides },
        );
      });
      if (!free) {
        this.abut(level, i, j, sides);
      }
      if (free && this.cut !== null) {
        this.lids(level, i, j);
      } else if (free && corner) {
        this.put("chaperon-angle", i, y, j, 0, dress);
      }
      return;
    }
    const count = roofs.filter(Boolean).length;
    if (count === 1 && level >= 0) {
      // (le coin d'un plancher, du côté opposé à sa case ; sous terre, ce serait celui du terrain)
      const { turn } = QUARTERS[(roofs.indexOf(true) + 2) % 4]!;
      const above = around(lattice, level + 1, i, j);
      const under = above.some(({ edge }) => walled(edge.kind));
      const inside = QUARTERS.some(
        ({ dx, dz }) => !this.outdoors(lattice.cell(level, i + dx, j + dz)),
      );
      const edge = this.near(level, i, j);
      this.put("rive-angle", i, y, j, turn, inside ? indoors(edge) : edge, {
        scale: under ? [PROUD[2], 1, PROUD[2]] : undefined,
      });
    }
    if (this.posts.some((p) => p.x === i && p.z === j && p.y === y)) {
      return;
    }
    for (const kind of LOWER) {
      const [e, w, s, n] = ends.map(({ edge }) => edge.kind === kind);
      if (!e && !w && !s && !n) {
        continue;
      }
      const straight = (e && w && !s && !n) || (s && n && !e && !w);
      if (kind === "bars") {
        if (!straight) {
          this.ironPost(level, i, j, count > 0);
        }
        return;
      }
      if (kind === "battlement") {
        const full = ends.some(
          ({ edge }) => edge.kind === kind && edge.part === 1,
        );
        const piece = full ? "merlon-angle" : "creneau-angle";
        this.put(piece, i, y, j, 0, this.near(level, i, j));
        return;
      }
      if (kind === "parapet" ? !straight : !straight || (i + j) % 2 === 0) {
        const piece = kind === "rail" ? "potelet" : "parapet-angle";
        this.put(piece, i, y, j, 0, this.near(level, i, j));
      }
      return;
    }
  }

  /** Le coin d'une maison dont un mur sans toit prolonge la façade : il bute contre lui */
  private abut(level: number, i: number, j: number, sides?: number): void {
    const { lattice } = this;
    const at = armsAt(i, j);
    const ends = around(lattice, level, i, j).map(({ edge, start }, k) =>
      solidEnd(edge, start)
        ? this.free(level, ...at[k]!)
          ? "low"
          : "tall"
        : null,
    );
    const cells = QUARTERS.map(({ dx, dz }) =>
      lattice.cell(level, i + dx, j + dz),
    );
    const roofs = QUARTERS.map(({ dx, dz }) =>
      lattice.roofed(level, i + dx, j + dz),
    );
    const owner = this.hallOf(cells[roofs.indexOf(true)] ?? null);
    QUARTERS.forEach(({ turn, arms: [one, two] }, k) => {
      const both = [ends[one], ends[two]];
      if (
        ends.includes("tall") &&
        both.includes("low") &&
        !both.includes("tall") &&
        !roofs[k] &&
        this.outdoors(cells[k]!)
      ) {
        this.put(
          ...(["angle-facade", i, level * STOREY, j, turn] as const),
          owner ? dressOf(owner) : this.near(level, i, j),
          { clip: [below(STOREY)], sides },
        );
      }
    });
  }

  /** Le montant au bout d'une cloison de barreaux, ou là où elle tourne */
  private ironPost(level: number, i: number, j: number, roofed: boolean): void {
    const ends = around(this.lattice, level, i, j).map(({ edge }, at) => ({
      ...{ edge, axis: at < 2 ? ("x" as const) : ("z" as const) },
    }));
    const above = around(this.lattice, level + 1, i, j).some(
      ({ edge: { kind } }) => walled(kind) || kind === "bars",
    );
    const sides = ends
      .filter(({ edge }) => edge.kind === "bars")
      .reduce((sum, { edge, axis }) => sum | sidesOf(axis, edge), 0);
    this.put(
      ...(["poteau-fer", i, level * STOREY, j, 0] as const),
      this.near(level, i, j),
      {
        clip: roofed || above ? [] : [below(FREE_WALL)],
        ...(this.cut === null ? {} : { sides }),
      },
    );
  }

  /** Les poutres, tous les deux mètres, dans le sens de la petite largeur */
  private beams(hall: Built): void {
    const { x, z, w, d } = hall;
    const level = hall.level + hall.tall - 1;
    const { lattice } = this;
    // (un plafond lisse, un faux plafond : rien ne dépasse)
    if (!dressOf(hall).paints.beam) {
      return;
    }
    const across = w >= d;
    const [long, wide] = across ? [w, d] : [d, w];
    const own = (i: number, j: number) => {
      const cell = lattice.cell(level, i, j);
      return (
        !!cell && this.hallOf(cell) === hall && lattice.roofed(level, i, j)
      );
    };
    for (let k = 2; k < long - 1; k += 2) {
      for (let n = 0; n < wide; n++) {
        const [i, j] = across ? [x + k, z + n] : [x + n, z + k];
        const [pi, pj] = across ? [i - 1, j] : [i, j - 1];
        if (!own(i, j) || !own(pi, pj)) {
          continue;
        }
        const axis = across ? "x" : "z";
        const wall = (ti: number, tj: number) =>
          walled(lattice.edge(level, axis, ti, tj).kind);
        const [first, last] = across
          ? [wall(i, j), wall(i, j + 1)]
          : [wall(i, j), wall(i + 1, j)];
        const [left, right] = across ? [last, first] : [first, last];
        const clip: Plane[] = [
          ...(left ? [LEFT] : []),
          ...(right ? [[1, 0, 0, 1 - HALF] as const] : []),
        ];
        const at = across ? ([i, j + 1, 90] as const) : ([i, j, 0] as const);
        this.put(
          ...(["poutre", at[0], level * STOREY, at[1], at[2]] as const),
          ...([dressOf(hall), { clip, shift: [odd(n), 0] }] as const),
        );
      }
    }
  }

  /** Un toit à deux pentes, ses débords et ses pignons */
  private roof(hall: Built): void {
    const { x, z, w, d } = hall;
    if (hall.top === "flat") {
      const tarred = onRoof(dressOf(hall));
      const y = (hall.level + hall.tall) * STOREY;
      each(hall, (i, j) => {
        this.put("sol", i, y, j, 0, tarred, { shift: [odd(i), odd(j)] });
      });
    }
    if (hall.top !== "gable") {
      return;
    }
    const level = hall.level + hall.tall;
    const base = level * STOREY;
    const dress = dressOf(hall);
    const ridge = ridgeOf(hall);
    const [long, wide] = ridge === "x" ? [w, d] : [d, w];
    const taken = (i: number, j: number) => {
      const near = this.hallOf(this.lattice.cell(level, i, j));
      return !!near && near !== hall;
    };
    // Le repère d'une pente : le long du faîte, puis vers le haut
    const slopes: readonly Side[] = ridge === "x" ? ["s", "n"] : ["e", "w"];
    const side2 = ridge === "x" ? 1 : 0;
    for (const side of slopes) {
      const turn = FACES[side];
      const at = (m: number, up: number): readonly [number, number] => {
        switch (side) {
          case "s":
            return [x + m, z + d - up];
          case "n":
            return [x + w - m, z + up];
          case "e":
            return [x + w - up, z + d - m];
          default:
            return [x + up, z + m];
        }
      };
      /** La case voisine, au bas de la pente ou au bout du faîte */
      const beyond = (m: number, up: number) => {
        const [px, pz] = at(m + 0.5, up + 0.5);
        return taken(Math.floor(px), Math.floor(pz));
      };
      const add = (
        piece: string,
        m: number,
        up: number,
        more?: Partial<Placed>,
      ) => {
        const [px, pz] = at(m, up);
        const y = base + up * ROOF.slope;
        this.put(piece, px, y, pz, turn, dress, more);
      };
      const eave = (m: number) => side !== hall.front && !beyond(m, -1);
      for (let m = 0; m < long; m++) {
        if (eave(m)) {
          add("toit-bas", m, 0, { shift: [odd(m), 0] });
        }
        for (let n = 0; n < wide; n++) {
          add("toit", m, n / 2, { shift: [odd(m), 0] });
        }
      }
      for (const last of [false, true]) {
        const m = last ? long : 0;
        const name = last ? "e" : "o";
        const outer = last ? long : -1;
        const end = this.gable(hall, side, last);
        const bare = end === hall.front;
        const met = (up: number) => {
          const across = [0, 0.5].map((more) => at(m, up + more)[side2]);
          const [px, pz] = at(outer + 0.5, up + 0.25);
          return this.met(hall, end, Math.floor(px), Math.floor(pz), across);
        };
        // (contre une façade, le toit s'arrête à son nu)
        const clip: Plane[] = bare
          ? [last ? [1, 0, 0, HALF] : [-1, 0, 0, HALF]]
          : [];
        for (let n = 0; n < wide; n++) {
          if (!beyond(outer, n / 2) && !met(n / 2)) {
            add(`toit-cote-${name}`, m, n / 2, { clip });
          }
        }
        if (eave(last ? long - 1 : 0) && !beyond(outer, 0) && !met(0)) {
          add(`toit-coin-${name}`, m, 0, { clip });
        }
      }
    }
    const top = base + (ROOF.slope * wide) / 2;
    /** Au bout du faîte, de part et d'autre : une salle plus haute, où il n'entre pas, ou un toit aussi haut */
    const stopped = (m: number) =>
      [0, -1].some((off) => {
        const across = Math.floor((wide + off) / 2);
        const [i, j] =
          ridge === "x" ? [x + m, z + across] : [x + across, z + m];
        const end = (ridge === "x" ? ["w", "e"] : ["n", "s"])[+(m >= 0)];
        const crest = (ridge === "x" ? z : x) + wide / 2;
        return taken(i, j) || this.met(hall, end as Side, i, j, [crest]);
      });
    for (let m = -1; m <= long; m++) {
      if ((m < 0 || m === long) && stopped(m)) {
        continue;
      }
      // (vers le nord, une pièce va à l'envers : ses deux bouts s'échangent)
      const [start, end] = ridge === "x" ? [-1, long] : [long, -1];
      const clip: Plane[] = [
        ...(m === start ? [[-1, 0, 0, -0.58] as const] : []),
        ...(m === end ? [[1, 0, 0, 0.42] as const] : []),
      ];
      const [px, pz] =
        ridge === "x" ? [x + m, z + d / 2] : [x + w / 2, z + m + 1];
      this.put("faitage", px, top, pz, ridge === "x" ? 0 : 90, dress, { clip });
    }
    this.pignons(hall, long, wide, base, taken);
  }

  /**
   * Au bout du faîte (la case `i`, `j`) : un toit de même sens monte-t-il là au
   * moins aussi haut, à chaque point `across` de la largeur ? Le nôtre s'arrête
   * alors au bord commun : deux débords au même endroit scintilleraient.
   */
  private met(
    hall: Built,
    end: Side,
    i: number,
    j: number,
    across: readonly number[],
  ): boolean {
    const top = hall.level + hall.tall;
    const near = this.hallOf(this.lattice.cell(top - 1, i, j));
    return (
      near?.top === "gable" &&
      near.level + near.tall === top &&
      ridgeOf(near) === ridgeOf(hall) &&
      end !== hall.front &&
      across.every((at) => rise(near, at) > rise(hall, at) - 0.01)
    );
  }

  /** De quel côté de la salle est ce bout de pente */
  private gable(hall: Built, slope: Side, last: boolean): Side {
    const ends = { s: ["w", "e"], n: ["e", "w"], e: ["s", "n"], w: ["n", "s"] };
    return ends[slope][last ? 1 : 0] as Side;
  }

  /** Le triangle de mur au bout du toit : des façades coupées en biais */
  private pignons(
    hall: Built,
    long: number,
    wide: number,
    base: number,
    taken: (i: number, j: number) => boolean,
  ): void {
    const { x, z, w, d } = hall;
    const dress = dressOf(hall);
    const sides: readonly Side[] =
      ridgeOf(hall) === "x" ? ["w", "e"] : ["n", "s"];
    const peak = ROOF.eave + (ROOF.slope * wide) / 2;
    for (const side of sides) {
      for (let m = 0; m < wide; m++) {
        const spot = {
          s: [x + m, z + d, x + m, z + d],
          n: [x + w - m, z, x + w - m - 1, z - 1],
          e: [x + w, z + d - m, x + w, z + d - m - 1],
          w: [x, z + m, x - 1, z + m],
        }[side] as [number, number, number, number];
        const from = side === "e" || side === "n" ? wide - m - 1 : m;
        const start = (ridgeOf(hall) === "x" ? z : x) + from;
        const across = [0, 0.5, 1].map((more) => start + more);
        if (
          taken(spot[2], spot[3]) ||
          this.met(hall, side, spot[2], spot[3], across)
        ) {
          continue;
        }
        for (let up = 0; up < peak; up += STOREY) {
          const { slope, eave } = ROOF;
          const lift = eave - up;
          const clip: Plane[] = [
            [-slope, 1, 0, lift + slope * m],
            [slope, 1, 0, lift + slope * (wide - m)],
          ];
          this.put(
            ...(["facade", spot[0], base + up, spot[1], FACES[side]] as const),
            ...([dress, { clip, raised: true, shift: [odd(m), 0] }] as const),
          );
        }
      }
    }
  }

  /** La fausse façade d'une rue de western : plus haute au milieu */
  private front(hall: Built): void {
    const { front: side, x, z, w, d } = hall;
    if (!side) {
      return;
    }
    const wide = side === "n" || side === "s" ? w : d;
    const dress = dressOf(hall);
    const base = (hall.level + hall.tall) * STOREY;
    const high = 1.2;
    const rows = (m: number) =>
      m < 0 || m >= wide
        ? 0
        : m >= Math.floor(wide / 4) && m < Math.ceil((wide * 3) / 4)
          ? 2
          : 1;
    // (devant le nu du pignon, pour ne pas s'y confondre)
    const out = 0.03;
    const at = (m: number): readonly [number, number] =>
      ({
        s: [x + m, z + d + out] as const,
        n: [x + w - m, z - out] as const,
        e: [x + w + out, z + d - m] as const,
        w: [x - out, z + m] as const,
      })[side];
    // (elle cache un toit ; devant un étage, elle en boucherait les fenêtres)
    const above = hall.level + hall.tall;
    const taken = Array.from({ length: wide }, (_, m) => at(m + 0.5)).some(
      ([px, pz]) =>
        [-0.5, 0.5].some((off) => {
          const [dx, dz] = side === "n" || side === "s" ? [0, off] : [off, 0];
          return this.lattice.cell(
            ...([above, Math.floor(px + dx), Math.floor(pz + dz)] as const),
          );
        }),
    );
    if (taken) {
      return;
    }
    const turn = FACES[side];
    for (let m = 0; m < wide; m++) {
      const [px, pz] = at(m);
      for (let row = 0; row < rows(m); row++) {
        const shift = [odd(m), 0] as const;
        const y = base + row * high;
        this.put("fronton", px, y, pz, turn, dress, { shift });
      }
      this.put("corniche", px, base + rows(m) * high, pz, turn, dress);
    }
    for (let m = 0; m <= wide; m++) {
      const [low, top] = [rows(m - 1), rows(m)];
      if (low === top) {
        continue;
      }
      const [px, pz] = at(m);
      for (let row = Math.min(low, top); row < Math.max(low, top); row++) {
        // (le même bout, à l'endroit à gauche et retourné à droite)
        const scale = low < top ? undefined : ([-1, 1, 1] as const);
        const y = base + row * high;
        this.put("fronton-bout", px, y, pz, turn, dress, { scale });
      }
      const y = base + Math.max(low, top) * high;
      this.put("corniche-bout", px, y, pz, turn, dress);
    }
  }

  private flight(flight: NonNullable<Lattice["plan"]["flights"]>[number]) {
    const { to, level = 0 } = flight;
    const { x, z, w, d } = flightRect(flight);
    const { wide, long } = FLIGHT;
    const y = level * STOREY;
    const [px, pz, turn] = (
      {
        n: [x, z, 0],
        w: [x, z + wide, 90],
        s: [x + wide, z + long, 180],
        e: [x + long, z, 270],
      } as const
    )[to];
    const [one, two] = flightSides(this.lattice, flight);
    const [west, east] = to === "n" || to === "e" ? [one, two] : [two, one];
    // Comme la salle où il est ; en plein terrain, comme le palier où il arrive
    const [i, j] = {
      n: [x + 1, z] as const,
      s: [x + 1, z + d] as const,
      w: [x, z + 1] as const,
      e: [x + w, z + 1] as const,
    }[to];
    const hall =
      this.around(level, x + 1, z + 1) ?? this.around(level + 1, i, j);
    const dress = dressOf(hall ?? { dress: "" });
    this.put("escalier", px, y, pz, turn, dress);
    if (!west) {
      this.put("rampe-o", px, y, pz, turn, dress);
    }
    if (!east) {
      this.put("rampe-e", px, y, pz, turn, dress);
    }
  }

  private sign({ image, x, z, y, level = 0, to, wide, high }: Sign): void {
    const dress = this.near(level, Math.round(x), Math.round(z));
    const at = level * STOREY + y;
    if (this.shows(at) && !this.bare(x, at, z)) {
      this.put("panneau", x, at, z, FACES[to], dress, {
        ...{ image, scale: [wide, high, 1] },
        ...this.hooked(Math.floor(at / STOREY + 1e-3), x, z),
      });
    }
  }

  /** Les clôtures posées dans la carte, et ses herbes : dehors, rien ne les coupe */
  private meadow(): void {
    const { lattice, placed } = this;
    const dress = fenceDress(lattice.plan);
    for (const one of fencePieces(lattice)) {
      placed.push({ ...one, dress, outside: true });
    }
    for (const { era, shape, scale, ...at } of tuftsOf(lattice)) {
      const piece = `herbe:${era}:${shape}`;
      // (et de haut, plus grande : on doit voir où l'on en a peint)
      const k = this.cut === null ? scale : 1.5 * scale;
      const size = [k, k, k] as const;
      placed.push({ ...at, piece, scale: size, dress: null, outside: true });
    }
  }

  /** Le tour du terrain : la clôture, un peu en dehors, ou un autre bord (rim-pieces.ts) */
  private fence(): void {
    const { plan } = this.lattice;
    const { x, z, w, d } = plan.ground!;
    const [kind, dress] = [fenceKind(plan), fenceDress(plan)];
    const [n, s, west, e] = SIDES.map((side) => rimOf(plan, side) === "fence");
    const gap = 0.2;
    const post = (px: number, pz: number, turn: number) =>
      this.put(kind, px, 0, pz, turn, dress);
    for (let i = 0; i < w; i++) {
      if (n) post(x + i, z - gap, 0);
      if (s) post(x + i, z + d + gap, 0);
    }
    for (let j = 0; j < d; j++) {
      if (west) post(x - gap, z + j + 1, 90);
      if (e) post(x + w + gap, z + j + 1, 90);
    }
    this.placed.push(...rimPieces(this.lattice, this.cut === 0));
  }
}
