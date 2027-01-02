import {
  CLEAR,
  type House,
  type Joint,
  STOREY,
  type Thing,
  type Where,
  isOpening,
} from "./blueprint";
import { round, storey } from "./contents";
import { atop, footing, groundUnder, landIn } from "./earth";
import { parkedFull } from "./cars";
import { crowded, extraIn } from "./extras";
import { perchOn } from "./fences";
import { LAMPS } from "./lamps";
import { GROUND, type Lattice } from "./lattice";
import { type ObjectSpec, objectOf, tableOf } from "./objects";
import { type ThingRefusal, blockedBy, footless, tilted } from "./obstacles";
import {
  backsIn,
  cornersIn,
  houseOver,
  pansIn,
  roofIn,
  stepUnder,
} from "./house-walls";
import { type Pan, backs, cornersNear, pansNear, solidAt } from "./pans";
import type { Spot } from "./pick";
import { type Box, SHAPES } from "./shapes";
import { degrees, spin, spun, turnTo } from "./thing-box";

export type { ThingRefusal } from "./obstacles";

/** Ce qui a attiré l'objet */
export type Snap =
  "wall" | "middle" | "corner" | "ceiling" | "top" | "grid" | null;

export interface Settled {
  /** Place, hauteur et degrés à enregistrer */
  readonly thing: Thing;
  readonly snap: Snap;
  /** Le mur qui l'attire, d'un bout à l'autre (m) */
  readonly guide: { readonly from: Spot; readonly to: Spot } | null;
  readonly refused: ThingRefusal | null;
}

export interface Settling {
  /** Faux : il reste où est le doigt */
  readonly magnet: boolean;
  /** Degrés ; nul : l'aimant choisit */
  readonly turn: number | null;
  /** De combien on l'a monté ou descendu, depuis sa hauteur naturelle (m) */
  readonly lift: number;
  /** La hauteur qu'on regarde, depuis le sol de l'étage : ce qui s'accroche y va (m) */
  readonly look?: number;
  readonly scale?: number;
}

/** Le plus d'objets dans une carte : read.ts refuse au-delà */
export const MOST_THINGS = 2500;
/** De combien un mur attire ce qui s'y accroche, et ce qui s'y adosse (m) */
const REACH = { hung: 1.5, leans: 0.8, perch: 0.35 } as const;
/** À moins de cela du milieu d'un pan, on s'y met ; d'un coin, on s'y range (m) */
const [MIDDLE, CORNER] = [0.3, 0.5];
const INTO_CORNER = { snap: "corner", most: CORNER } as const;
/** Plus haut que cela, un meuble ne se met pas de lui-même devant une fenêtre (m) */
const SILL = 1.6;
/** Dans un bâtiment : ce qu'il lui faut de mur dans le dos, de là à là (m) */
const [LOW, UNDER] = [0.5, 0.9];
/** Ce qui se traverse tourne plus finement (degrés) */
const FINE = 15;
/** Il ne tourne que par quarts de tour, comme ses blocs ; une personne est aussi large de partout */
export const isSquare = (piece: string): boolean =>
  !!SHAPES[piece] && !extraIn(piece);
/** Un objet au mur : si près de sa hauteur habituelle, il y va ; sinon, de cran en cran (m) */
const [USUAL, NOTCH] = [0.15, 0.1];
/** Une marche du terrain : on se range d'un côté ou de l'autre (m) */
const LEDGE = 0.3;
/** Sur un meuble à peine plus grand que lui, un objet se centre (m) */
const SNUG = 0.3;

/** Une place possible, et ce qui l'y a mis */
interface Offer {
  readonly thing: Thing;
  readonly snap: Snap;
  readonly pan?: Pan;
  /** L'objet qui le porte */
  readonly on?: number;
  /** Rien ne le tient ici */
  readonly loose?: boolean;
}

const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));
const half = (value: number) => Math.round(value * 2) / 2;
/** Entre ces deux bords ; au milieu si la place est juste */
const snug = (value: number, low: number, high: number) =>
  high - low < SNUG ? (low + high) / 2 : clamp(value, low, high);

/** Ce qu'on tient : sa fiche, le doigt, et ses réglages */
class Held {
  private readonly scale: number;
  /** Le sens demandé, arrondi à ce que cet objet permet */
  private readonly turn: number | null;
  private readonly at: Where;
  private readonly look: number | null;
  /** Le bâtiment où est le doigt : il a ses propres murs */
  private readonly house: House | null;
  /** Le plancher sous le doigt, au-dessus du sol de l'étage (m) */
  private readonly step: number;

  constructor(
    private readonly lattice: Lattice,
    private readonly spec: ObjectSpec,
    at: Where,
    private readonly options: Settling,
    /** Son rang, s'il est déjà dans la carte ; -1 sinon */
    private readonly own: number,
  ) {
    const { scale = 1, turn } = options;
    this.scale = scale;
    const step = isSquare(spec.id) ? 90 : FINE;
    this.turn = turn === null ? null : degrees(Math.round(turn / step) * step);
    // (en haut d'un grand hall, un mur a ses propres fenêtres : celles de son étage)
    let { level } = at;
    let look = options.look ?? null;
    const [i, j] = [Math.floor(at.x), Math.floor(at.z)];
    const home = lattice.cell(level, i, j)?.hall;
    while (
      look !== null &&
      look > STOREY &&
      home !== undefined &&
      lattice.cell(level + 1, i, j)?.hall === home
    ) {
      level++;
      look -= STOREY;
    }
    this.look = look;
    this.at = { ...at, level };
    this.house = houseOver(lattice, this.at);
    this.step = lattice.stepAt(level, at.x, at.z) ?? 0;
  }

  /** Les places possibles, la meilleure d'abord */
  offers(): Offer[] {
    const { spec, options } = this;
    switch (spec.hold) {
      case "wall":
        return this.hung();
      case "corner":
        return this.corners();
      case "ceiling": {
        const under = this.under();
        return under ? [under] : spec.back ? this.hung() : [this.lost()];
      }
      case "top":
        return [this.top() ?? this.perch() ?? this.floor()];
      case "floor":
        return [
          ...(options.magnet && spec.leans ? this.walls(REACH.leans) : []),
          this.floor(),
          ...(options.magnet ? this.beside() : []),
          // (les murs d'un bâtiment ne sont pas sur la grille)
          ...(options.magnet && this.house ? [this.floor(false)] : []),
        ];
    }
  }

  private box(turn: number): Box {
    return spun(this.spec.box, turn, this.scale);
  }

  private put(x: number, z: number, y: number, turn: number): Thing {
    const { spec, at, scale } = this;
    return {
      ...{ piece: spec.id, x: round(x), z: round(z) },
      ...(at.level ? { level: at.level } : {}),
      ...(round(y) ? { y: round(y) } : {}),
      ...(turn ? { turn } : {}),
      ...(scale === 1 ? {} : { scale }),
    };
  }

  /** Debout : à ses pieds, ou plus haut si on l'a monté */
  private standing(x: number, z: number, turn: number): number {
    const { lattice, at, spec, scale, options } = this;
    const { level } = at;
    const bare =
      !lattice.relief.flat &&
      level === 0 &&
      lattice.homeAt(0, Math.floor(x), Math.floor(z)) === GROUND;
    // (en pente, il s'enfonce un peu au lieu de flotter)
    const step = bare
      ? footing(lattice.relief, { piece: spec.id, x, z, turn, scale })
      : stepUnder(lattice, { x, z, level }, this.box(turn));
    return step + (spec.up ?? 0) * scale + Math.max(0, options.lift);
  }

  /** La hauteur où il s'accroche : celle qu'on regarde ou, à défaut, la sienne */
  private hanging(usual = (this.spec.up ?? 0) + this.step): number {
    const { look, options } = this;
    if (look === null) {
      return usual + options.lift;
    }
    const [, low, , , high] = this.box(0);
    const y = look - (low + high) / 2;
    if (!options.magnet) {
      return y;
    }
    return Math.abs(y - usual) < USUAL ? usual : Math.round(y / NOTCH) * NOTCH;
  }

  /** Sous le doigt, ou à la demi-case la plus proche */
  private spot(magnet = this.options.magnet): readonly [number, number] {
    const { x, z } = this.at;
    return magnet ? [half(x), half(z)] : [x, z];
  }

  private floor(magnet = this.options.magnet): Offer {
    const [spot, turn] = [this.spot(magnet), this.turn ?? 0];
    return {
      thing: this.put(...spot, this.standing(...spot, turn), turn),
      snap: magnet ? "grid" : null,
    };
  }

  /** Au bord d'une falaise : tout entier d'un côté ou de l'autre, au plus près */
  private beside(): Offer[] {
    const { relief } = this.lattice;
    const [[x, z], turn] = [this.spot(), this.turn ?? 0];
    const [x0, , z0, x1, , z1] = this.box(turn);
    const [low, high] = relief.flat
      ? [0, 0]
      : groundUnder(relief, [x + x0, 0, z + z0, x + x1, 0, z + z1]);
    if (high - low < LEDGE) {
      return [];
    }
    /** Ses deux bords, chacun sur la ligne de la grille qu'il dépasse */
    const steps = (from: number, to: number) => [
      ...[0, Math.ceil(from) - from, Math.floor(to) - to],
    ];
    return steps(x + x0, x + x1)
      .flatMap((dx) => steps(z + z0, z + z1).map((dz) => [dx, dz] as const))
      .filter(([dx, dz]) => dx !== 0 || dz !== 0)
      .sort((a, b) => Math.hypot(...a) - Math.hypot(...b))
      .map(([dx, dz]) => ({
        thing: this.put(
          ...([x + dx, z + dz] as const),
          ...([this.standing(x + dx, z + dz, turn), turn] as const),
        ),
        snap: "grid",
      }));
  }

  /** Il lui faudrait un mur, un angle ou un plafond : on le montre là, refusé */
  private lost(): Offer {
    const { x, z } = this.at;
    const thing = this.put(x, z, Math.max(0, this.hanging()), this.turn ?? 0);
    return { thing, snap: null, loose: true };
  }

  /** Accroché à un mur ; sans l'aimant, sous le doigt, même devant une fenêtre */
  private hung(): Offer[] {
    const list = this.options.magnet ? this.walls(REACH.hung) : [];
    return list.length > 0
      ? list
      : [this.walls(REACH.hung, true)[0] ?? this.lost()];
  }

  /** Dos au mur ; `free` : là où est le doigt, quel que soit ce mur */
  private walls(reach: number, free = false): Offer[] {
    const hung = this.spec.hold !== "floor";
    const [x0, low, z0, x1, high, z1] = this.box(0);
    let y = Math.max(-low, this.hanging());
    const keep = (kind: Joint) => {
      if (!hung) {
        return kind === "window" || kind === "glass"
          ? high < SILL
          : kind !== "none" && !isOpening(kind);
      }
      return free
        ? kind === "wall" || isOpening(kind)
        : solidAt(kind, y + low, y + high);
    };
    // (un lit a son origine loin de sa tête)
    const depth = Math.max(...[x0, z0, x1, z1].map(Math.abs));
    const near = () =>
      this.near(reach + depth, keep, () => {
        if (free) {
          return null;
        }
        return hung ? [y + low, y + high] : [LOW, high < SILL ? UNDER : high];
      });
    let pans = near();
    const most = Math.min(...pans.map(({ top }) => top)) - high;
    if (hung && most < y) {
      // (redescendu sous le haut du mur, il peut arriver devant une porte)
      y = most;
      pans = near();
    }
    return pans
      .flatMap((pan) => this.along(pan, reach, hung, free))
      .sort((a, b) => a.far - b.far);
  }

  /** Les murs à portée : ceux de la salle, ou du bâtiment où est le doigt */
  private near(
    reach: number,
    keep: (kind: Joint) => boolean,
    range: () => readonly [number, number] | null,
  ): Pan[] {
    const { lattice, house, at } = this;
    return house
      ? pansIn(house, at, reach, range(), this.spec.hold !== "floor")
      : pansNear(lattice, at, reach, keep);
  }

  /** Les places le long d'un pan : au milieu ou dans un coin d'abord, puis sous le doigt */
  private along(
    pan: Pan,
    reach: number,
    hung: boolean,
    free: boolean,
  ): (Offer & { readonly far: number })[] {
    const { spec, at } = this;
    const { side, face, from, to, closed } = pan;
    // (ce qui s'accroche regarde toujours la pièce)
    const facing = turnTo(spec.back ?? "n", side);
    const turn = hung ? facing : (this.turn ?? facing);
    const box = this.box(turn);
    const across = side === "n" || side === "s";
    const [a, b] = across ? ([0, 2] as const) : ([2, 0] as const);
    const [near, wide] = [box[a], box[(a + 3) as 3 | 5]];
    const [finger, deep] = across ? [at.x, at.z] : [at.z, at.x];
    const first = side === "n" || side === "w";
    const line = face - (first ? box[b] : box[(b + 3) as 3 | 5]);
    const [low, last] = [from - near, to - wide];
    if (low > last) {
      return [];
    }
    const spot = clamp(finger, low, last);
    // (sortir l'objet du mur où il s'enfonce ne coûte rien)
    const gap = Math.max(0, first ? deep - line : line - deep);
    const far = Math.hypot(gap, spot - finger);
    if (far >= reach) {
      return [];
    }
    const high = hung ? clamp(this.hanging(), -box[1], pan.top - box[4]) : null;
    const offer = (k: number, snap: Snap) => {
      const [x, z] = across ? [k, line] : [line, k];
      const y = high ?? this.standing(x, z, turn);
      const behind = [
        ...([at.level, pan, [k + near, k + wide]] as const),
        [y + box[1], y + box[4]],
      ] as const;
      const held =
        !free ||
        (this.house
          ? backsIn(this.house, ...behind)
          : backs(this.lattice, ...behind));
      const thing = this.put(x, z, y, turn);
      return { ...{ thing, snap, pan, far }, loose: !held };
    };
    if (free) {
      return [offer(spot, "wall")];
    }
    const off = ({ k }: { readonly k: number }) => Math.abs(k - spot);
    const [best] = [
      { k: (low + last) / 2, snap: "middle" as const, most: MIDDLE },
      ...(closed[0] && !hung ? [{ k: low, ...INTO_CORNER }] : []),
      ...(closed[1] && !hung ? [{ k: last, ...INTO_CORNER }] : []),
    ]
      .filter((one) => off(one) < one.most)
      .sort((one, two) => off(one) - off(two));
    return [...(best ? [offer(best.k, best.snap)] : []), offer(spot, "wall")];
  }

  /** Dans un angle, à la même distance du haut du mur que sous un plafond */
  private corners(): Offer[] {
    const { spec, house, at } = this;
    const corners = house
      ? cornersIn(house, at, REACH.hung)
      : cornersNear(this.lattice, at, REACH.hung);
    const list = corners.map(({ x, z, turn, top }): Offer => {
      const [, low, , , high] = this.box(turn);
      const usual = (spec.up ?? 0) + top - CLEAR;
      const y = clamp(this.hanging(usual), -low, top - high);
      return { thing: this.put(x, z, y, turn), snap: "corner" };
    });
    return list.length > 0 ? list : [this.lost()];
  }

  /** Sous le plafond ; nul à l'air libre */
  private under(): Offer | null {
    const { lattice, spec, at, options, scale, house, step } = this;
    const [i, j] = [Math.floor(at.x), Math.floor(at.z)];
    let up = at.level;
    while (!house && lattice.cell(up, i, j) && !lattice.roofed(up, i, j)) {
      up++;
    }
    if (!house && !lattice.cell(up, i, j)) {
      return null;
    }
    const top = house ? roofIn(house, at) : (up - at.level) * STOREY + CLEAR;
    if (top === null) {
      return null;
    }
    const [, low, , , high] = this.box(0);
    const chain = LAMPS[spec.id]?.hung;
    // (sans chaîne, il touche le plafond ; dans un grand hall, on le voit d'en bas)
    const natural =
      chain === undefined
        ? top - high
        : up > at.level
          ? STOREY - high
          : (spec.up ?? 0) + step;
    const most = top - Math.max(high, (chain ?? 0) * scale);
    const y = clamp(natural + options.lift, -low, most);
    return {
      thing: this.put(...this.spot(), y, this.turn ?? 0),
      snap: "ceiling",
    };
  }

  /** Sur le meuble qui est sous le doigt, le plus haut s'il y en a deux */
  private top(): Offer | null {
    const { lattice, at, options, own } = this;
    const land = landIn(lattice.plan);
    let best: Offer | null = null;
    let highest = -Infinity;
    (lattice.plan.things ?? []).forEach((support, on) => {
      const spec = on === own ? undefined : objectOf(support.piece);
      const table = spec && tableOf(spec);
      if (!table) {
        return;
      }
      const { x, z, y = 0, level = 0, turn = 0, scale = 1 } = support;
      const [x0, high, z0, x1, , z1] = table;
      const above = y + high * scale;
      const top = level * STOREY + above;
      // (dans le repère du meuble, à sa taille)
      const [u, v] = spin((at.x - x) / scale, (at.z - z) / scale, -turn);
      const beside = u < x0 || u > x1 || v < z0 || v > z1;
      const here = storey(level, above - land(support)) === at.level;
      if (beside || top <= highest || !here) {
        return;
      }
      const wanted = this.turn ?? degrees(turn);
      const box = this.box(wanted - turn).map((side) => side / scale);
      const [a, b] = options.magnet
        ? [
            snug(u, x0 - box[0]!, x1 - box[3]!),
            snug(v, z0 - box[2]!, z1 - box[5]!),
          ]
        : [u, v];
      const [dx, dz] = spin(a * scale, b * scale, turn);
      const rise = top - at.level * STOREY + Math.max(0, options.lift);
      highest = top;
      best = { thing: this.put(x + dx, z + dz, rise, wanted), snap: "top", on };
    });
    return best;
  }

  /** Une bête, sur la clôture qui passe sous le doigt */
  private perch(): Offer | null {
    const { lattice, at, spec, options } = this;
    const able = options.magnet && extraIn(spec.id)?.kind === "beast";
    const perch = able ? perchOn(lattice, at, REACH.perch) : null;
    if (!perch || storey(0, perch.y) !== at.level) {
      return null;
    }
    const y = perch.y - at.level * STOREY + Math.max(0, options.lift);
    const thing = this.put(perch.x, perch.z, y, this.turn ?? 0);
    return { thing, snap: "top" };
  }
}

/** Pourquoi cette place ne va pas ; nul si elle va */
function refusal(
  lattice: Lattice,
  { thing, loose, on, snap }: Offer,
  { hold }: ObjectSpec,
  own: number,
): ThingRefusal | null {
  if (own < 0 && (lattice.plan.things?.length ?? 0) >= MOST_THINGS) {
    return "full";
  }
  const there = lattice.plan.things ?? [];
  if (crowded(there, thing.piece, own) || parkedFull(there, thing.piece, own)) {
    return "crowd";
  }
  if (loose) {
    return "wall";
  }
  const stands = snap !== "top" && (hold === "floor" || hold === "top");
  const tilt = stands ? tilted(lattice, thing) : null;
  if (tilt) {
    return tilt;
  }
  if (SHAPES[thing.piece]) {
    return blockedBy(lattice, thing, new Set([own, on ?? -1]));
  }
  return stands ? footless(lattice, thing) : null;
}

const guideOf = ({ side, face, from, to }: Pan): Settled["guide"] => {
  const at = (k: number): Spot => {
    const [along, across] = [round(k), round(face)];
    return side === "n" || side === "s"
      ? { x: along, z: across }
      : { x: across, z: along };
  };
  return { from: at(from), to: at(to) };
};

/** Comme `settleThing`, pour l'objet de rang `own` : il ne se gêne pas lui-même */
export function settleOwn(
  lattice: Lattice,
  own: number,
  piece: string,
  at: Where,
  options: Settling,
): Settled {
  const spec = objectOf(piece);
  if (!spec) {
    throw new Error(`Objet inconnu : ${piece}`);
  }
  let first: Settled | null = null;
  const held = new Held(lattice, spec, atop(lattice, at), options, own);
  for (const offer of held.offers()) {
    const refused = refusal(lattice, offer, spec, own);
    const { thing, snap, pan } = offer;
    const settled = { thing, snap, guide: pan ? guideOf(pan) : null, refused };
    if (refused === null) {
      return settled;
    }
    first ??= settled;
  }
  return first!;
}

/**
 * L'endroit où cet objet se pose, au plus près du doigt : contre un mur, dans un coin, sur
 * un meuble, sous le plafond, ou à la demi-case. S'il ne tient nulle part, il est montré
 * à la meilleure place, avec la raison.
 */
export const settleThing = (
  lattice: Lattice,
  piece: string,
  at: Where,
  options: Settling,
): Settled => settleOwn(lattice, -1, piece, at, options);

/** De combien cet objet a été monté ou descendu : à redonner pour le déplacer */
export function liftOf(lattice: Lattice, thing: Thing): number {
  const { piece, x, z, y = 0, level = 0, turn = 0, scale } = thing;
  const own = lattice.plan.things?.indexOf(thing) ?? -1;
  const { y: natural = 0 } = settleOwn(
    ...([lattice, own, piece, { x, z, level }] as const),
    { magnet: false, turn, lift: 0, scale },
  ).thing;
  return round(y - natural);
}
