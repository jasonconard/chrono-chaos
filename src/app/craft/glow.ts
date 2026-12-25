import { BRIGHT } from "./bake";
import { STOREY, isOpening } from "./blueprint";
import { shiftOf } from "./build-room";
import { HOLE, OPEN, SHUT, seamAt } from "./house-light";
import { lampsOf } from "./lamps";
import type { Lattice } from "./lattice";
import { outdoors, storeyAt } from "./storeys";
import { type Zone, fireOf } from "./weld";

/** Jusqu'où la lumière déborde par une porte ou une fenêtre, case après case */
const SPILL = [0.75, 0.5, 0.25] as const;
/** On juge un point un peu devant sa face : là où il est, et pas dans le mur (m) */
const AHEAD = 0.3;
/** Une face qui tourne le dos à la lampe reçoit encore la lumière des murs */
const AROUND = 0.2;

/**
 * Les cases qu'une lampe atteint, de l'une à l'autre, en s'éloignant toujours d'elle : sa
 * lumière ne contourne pas un plancher pour revenir l'éclairer d'en haut.
 */
class Reach {
  /** Pour chaque case, la première de ses lampes dans les listes ci-dessous ; 0 : aucune */
  readonly heads: Int32Array;
  readonly next = [0];
  readonly lamp = [0];
  readonly share = [0];
  private readonly wide: number;
  private readonly deep: number;
  private readonly tall: number;
  /** Au nord, à l'ouest et au-dessus de chaque case ; 0 : pas encore regardé */
  private readonly sides: Uint8Array;
  private readonly seen: Int32Array;
  private round = 0;
  /** La case de la lampe */
  private start: readonly [i: number, j: number, level: number] = [0, 0, 0];

  constructor(private readonly lattice: Lattice) {
    const { bounds, low, high } = lattice;
    this.wide = bounds.w + 2;
    this.deep = bounds.d + 2;
    // (un étage de plus : les façades montent plus haut que les salles)
    this.tall = high - low + 2;
    const count = this.wide * this.deep * this.tall;
    this.heads = new Int32Array(count);
    this.sides = new Uint8Array(3 * count);
    this.seen = new Int32Array(count);
  }

  /** La case d'un point, en mètres sur la grille ; -1 : loin de tout */
  at(x: number, y: number, z: number): number {
    const { bounds, low, relief } = this.lattice;
    const i = Math.floor(x - bounds.x) + 1;
    const j = Math.floor(z - bounds.z) + 1;
    const level =
      (relief.flat ? Math.floor(y / STOREY) : storeyAt(this.lattice, x, y, z)) -
      low;
    const { wide, deep, tall } = this;
    return i < 0 ||
      j < 0 ||
      i >= wide ||
      j >= deep ||
      level < 0 ||
      level >= tall
      ? -1
      : (level * deep + j) * wide + i;
  }

  /** Remplit sa salle, puis déborde un peu par les ouvertures */
  spread(lamp: number, from: number, reach: number): void {
    if (from < 0) {
      return;
    }
    const { seen } = this;
    const round = ++this.round;
    const room = [from];
    const edge: number[] = [];
    seen[from] = round;
    const start = (this.start = this.where(from));
    const near = (cell: number) => {
      const [i, j] = this.where(cell);
      return Math.hypot(i - start[0], j - start[1]) < reach + 1;
    };
    for (let k = 0; k < room.length; k++) {
      this.add(room[k]!, lamp, 1);
      this.around(room[k]!, (cell, side) => {
        if (seen[cell] !== round && near(cell)) {
          if (side === OPEN) {
            seen[cell] = round;
            room.push(cell);
          } else {
            edge.push(cell);
          }
        }
      });
    }
    let front = edge;
    for (const share of SPILL) {
      const further: number[] = [];
      for (const cell of front) {
        if (seen[cell] === round) {
          continue;
        }
        seen[cell] = round;
        this.add(cell, lamp, share);
        this.around(cell, (beyond, side) => {
          if (side === OPEN) {
            further.push(beyond);
          }
        });
      }
      front = further;
    }
  }

  private add(cell: number, lamp: number, share: number): void {
    this.next.push(this.heads[cell]!);
    this.lamp.push(lamp);
    this.share.push(share);
    this.heads[cell] = this.next.length - 1;
  }

  private where(cell: number): [i: number, j: number, level: number] {
    const { wide, deep } = this;
    const flat = cell % (wide * deep);
    return [
      ...([flat % wide, Math.floor(flat / wide)] as const),
      Math.floor(cell / (wide * deep)),
    ];
  }

  /** Les cases voisines, plus loin de la lampe, où l'on peut aller, et par quoi */
  private around(
    cell: number,
    visit: (cell: number, side: number) => void,
  ): void {
    const { wide, deep, tall } = this;
    const [i, j, level] = this.where(cell);
    const [fi, fj, from] = this.start;
    const floor = wide * deep;
    const go = (to: number, from: number, side: number) => {
      const kind = this.side(from, side);
      if (kind !== SHUT) {
        visit(to, kind);
      }
    };
    if (j > 0 && j <= fj) {
      go(cell - wide, cell, 0);
    }
    if (j < deep - 1 && j >= fj) {
      go(cell + wide, cell + wide, 0);
    }
    if (i > 0 && i <= fi) {
      go(cell - 1, cell, 1);
    }
    if (i < wide - 1 && i >= fi) {
      go(cell + 1, cell + 1, 1);
    }
    if (level < tall - 1 && level >= from) {
      go(cell + floor, cell, 2);
    }
    if (level > 0 && level <= from) {
      go(cell - floor, cell - floor, 2);
    }
  }

  /** Ce qu'il y a au nord (0), à l'ouest (1) ou au-dessus (2) d'une case */
  private side(cell: number, side: number): number {
    const known = this.sides[3 * cell + side]!;
    if (known !== 0) {
      return known;
    }
    const { lattice } = this;
    const [a, b, up] = this.where(cell);
    const i = a - 1 + lattice.bounds.x;
    const j = b - 1 + lattice.bounds.z;
    const level = up + lattice.low;
    let kind: number = SHUT;
    if (side === 2) {
      const shut =
        lattice.roofed(level, i, j) || lattice.cell(level + 1, i, j)?.floor;
      // (sous terre, rien autour des caves)
      kind = shut || (level < 0 && !lattice.cell(level, i, j)) ? SHUT : OPEN;
    } else {
      const { kind: joint, ...edge } = lattice.edge(
        ...([level, side === 0 ? "x" : "z", i, j] as const),
      );
      const buried = level < 0 && !(edge.a && edge.b);
      kind = buried || joint === "wall" ? SHUT : isOpening(joint) ? HOLE : OPEN;
    }
    const { houses } = lattice.plan;
    if (houses && kind !== SHUT) {
      kind = Math.max(kind, seamAt(houses, side as 0 | 1 | 2, i, j, level));
    }
    return (this.sides[3 * cell + side] = kind);
  }
}

/**
 * La lumière des lampes sur la maquette, en trois octets par sommet : sans ombres ni
 * rebonds, mais salle par salle. Elle suit chaque geste de l'éditeur ; la vraie se
 * calcule pour jouer (bake.ts). Comme elle, on range la racine : du détail dans le sombre.
 * Une salle au-dessus de `top`, posée sur un plateau qu'on voit, garde sa lumière pour elle.
 */
export function glowOf(
  zones: readonly Zone[],
  lattice: Lattice,
  top = Infinity,
): readonly Uint8Array[] {
  const out = zones.map(({ count }) => new Uint8Array(3 * count));
  const [dx, dz] = shiftOf(lattice);
  const lamps = lampsOf(lattice.plan, [dx, dz]).filter(({ x, y, z }) => {
    const [gx, gz] = [x - dx, z - dz];
    return (
      lattice.relief.flat ||
      storeyAt(lattice, gx, y, gz) <= top ||
      outdoors(lattice, Math.floor(gx), Math.floor(gz))
    );
  });
  if (lamps.length === 0) {
    return out;
  }
  const cells = new Reach(lattice);
  lamps.forEach(({ x, y, z, reach }, k) =>
    cells.spread(k, cells.at(x - dx, y, z - dz), reach),
  );
  const { heads, next, lamp, share } = cells;
  // (des tableaux plats : cette boucle passe sur tous les sommets, à chaque geste)
  const flat = Float64Array.from(
    lamps.flatMap(({ x, y, z, reach, power, color: [r, g, b] }) => [
      ...[x, y, z, reach * reach],
      ...[r, g, b].map((v) => (4 * power * v) / BRIGHT),
    ]),
  );
  zones.forEach(({ count, places, normals, index, loose }, at) => {
    const glow = out[at]!;
    const done = new Uint8Array(count);
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [index[t]!, index[t + 1]!, index[t + 2]!];
      if (done[a] && done[b] && done[c]) {
        continue;
      }
      // (le milieu du triangle : un coin tombe pile entre deux salles)
      const cell = cells.at(
        (places[3 * a]! + places[3 * b]! + places[3 * c]!) / 3 -
          dx +
          (AHEAD * normals[4 * a]!) / 127,
        (places[3 * a + 1]! + places[3 * b + 1]! + places[3 * c + 1]!) / 3 +
          (AHEAD * normals[4 * a + 1]!) / 127,
        (places[3 * a + 2]! + places[3 * b + 2]! + places[3 * c + 2]!) / 3 -
          dz +
          (AHEAD * normals[4 * a + 2]!) / 127,
      );
      const head = cell < 0 ? 0 : heads[cell]!;
      for (let k = 0; k < 3; k++) {
        const i = index[t + k]!;
        if (done[i]) {
          continue;
        }
        done[i] = 1;
        if (fireOf(loose[i]!) !== null) {
          // (une flamme s'éclaire d'elle-même)
          glow.fill(225, 3 * i, 3 * i + 3);
          continue;
        }
        let [red, green, blue] = [0, 0, 0];
        for (let n = head; n !== 0; n = next[n]!) {
          const l = 7 * lamp[n]!;
          const lx = flat[l]! - places[3 * i]!;
          const ly = flat[l + 1]! - places[3 * i + 1]!;
          const lz = flat[l + 2]! - places[3 * i + 2]!;
          const d2 = lx * lx + ly * ly + lz * lz;
          const far = flat[l + 3]!;
          if (d2 >= far) {
            continue;
          }
          const dot =
            normals[4 * i]! * lx +
            normals[4 * i + 1]! * ly +
            normals[4 * i + 2]! * lz;
          const facing =
            ((1 - AROUND) * dot) / (127 * Math.sqrt(d2) + 1e-6) + AROUND;
          if (facing <= 0) {
            continue;
          }
          const fade = 1 - d2 / far;
          const force = (share[n]! * facing * fade * fade) / (d2 + 1.6);
          red += force * flat[l + 4]!;
          green += force * flat[l + 5]!;
          blue += force * flat[l + 6]!;
        }
        if (red > 0) {
          glow[3 * i] = 255 * Math.sqrt(Math.min(1, red));
          glow[3 * i + 1] = 255 * Math.sqrt(Math.min(1, green));
          glow[3 * i + 2] = 255 * Math.sqrt(Math.min(1, blue));
        }
      }
    }
  });
  return out;
}
