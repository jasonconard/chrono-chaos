import type { DoorSpot } from "../sim/doors";
import type { Block, Room } from "../sim/room";
import type { TrapSpot } from "../sim/trap";
import {
  type Blueprint,
  CLEAR,
  type Gadget,
  type GadgetKind,
  HALF,
  type Place,
  type Rect,
  SLAB,
  STOREY,
  type Side,
  flightRect,
  isDoorway,
} from "./blueprint";
import type { Lattice } from "./lattice";
import { DESK, HUNG, LEAF, YAW } from "./works";

/** Le lustre qui tombe : son bas au-dessus du sol, sa chaîne, et ce qu'il écrase (m) */
export const WHEEL = {
  ...{ low: 2.3, high: 3.9, chain: 0.45, radius: 1.2 },
} as const;
/** La tourelle : du milieu à sa place et à son pied, la hauteur du canon et du pied (m) */
export const MOUNT = { arm: 0.55, gun: 1.15, foot: 0.8, wide: 0.5 } as const;

/** La pièce que remplit un plafond piégé, et les passages qu'une grille y ferme */
export interface Chamber extends Rect {
  readonly level: number;
  readonly gates: readonly DoorSpot[];
}

/**
 * La pièce où l'on est, si un plafond peut y descendre : fermée de partout, d'un seul étage,
 * couverte, et sans escalier. Nul sinon. Ses mètres sont ceux de la carte.
 */
export function chamberAt(
  lattice: Lattice,
  { x, z, level = 0 }: Place,
): Chamber | null {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const home = lattice.cell(level, i, j);
  const hall = home && lattice.halls[home.hall];
  if (!hall || hall.roof || hall.tall > 1 || hall.level !== level) {
    return null;
  }
  const stairs = (lattice.plan.flights ?? []).some(
    (flight) =>
      (flight.level ?? 0) === level && overlaps(flightRect(flight), hall),
  );
  const cells = Array.from({ length: hall.w * hall.d }, (_, k) => [
    hall.x + (k % hall.w),
    hall.z + Math.floor(k / hall.w),
  ]) as [number, number][];
  const whole = cells.every(
    ([a, b]) =>
      lattice.cell(level, a, b)?.floor === true && lattice.roofed(level, a, b),
  );
  if (stairs || !whole) {
    return null;
  }
  const gates: DoorSpot[] = [];
  for (const [along, long, rows] of [
    ["x", hall.w, [hall.z, hall.z + hall.d]],
    ["z", hall.d, [hall.x, hall.x + hall.w]],
  ] as const) {
    for (const row of rows) {
      for (let k = 0; k < long; k++) {
        const [a, b] = along === "x" ? [hall.x + k, row] : [row, hall.z + k];
        const { kind, part } = lattice.edge(level, along, a, b);
        if (kind === "none" || kind === "rail" || kind === "parapet") {
          return null;
        }
        if (isDoorway(kind) && part === 0) {
          gates.push({
            ...(along === "x" ? { x: a + 1, z: b } : { x: a, z: b + 1 }),
            ...{ y: level * STOREY, along, wide: LEAF.wide, high: LEAF.high },
            ...{ hinge: 1, into: 1 },
          });
        }
      }
    }
  }
  const { w, d } = hall;
  return { x: hall.x, z: hall.z, w, d, level, gates };
}

const overlaps = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.z < b.z + b.d && b.z < a.z + a.d;

/** Le plafond d'où pend un lustre ici, et son sol (m) ; nul : rien où l'accrocher */
export function hookAt(
  lattice: Lattice,
  { x, z, level = 0 }: Place,
): {
  readonly floor: number;
  readonly top: number;
  readonly tall: 1 | 2;
} | null {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const cell = lattice.cell(level, i, j);
  const hall = cell && lattice.halls[cell.hall];
  if (!hall || !cell.floor || !lattice.roofed(level + hall.tall - 1, i, j)) {
    return null;
  }
  const floor = level * STOREY;
  return { floor, top: floor + hall.tall * STOREY - SLAB, tall: hall.tall };
}

/** Le pied de la tourelle et sa place, en mètres de la carte */
export function mountOf({ x, z, to = "n" }: Place & { readonly to?: Side }) {
  const yaw = YAW[to];
  const [dx, dz] = [-Math.sin(yaw) * MOUNT.arm, -Math.cos(yaw) * MOUNT.arm];
  const tidy = (v: number) => Math.round(v * 1000) / 1000;
  return {
    yaw,
    gun: { x: tidy(x + dx), z: tidy(z + dz) },
    seat: { x: tidy(x - dx), z: tidy(z - dz) },
  };
}

/** Le bureau d'un ordinateur, contre son mur : un vrai meuble */
function deskOf(
  { x, z, level = 0, to = "n" }: Gadget,
  dx: number,
  dz: number,
): Block {
  const [ux, uz] = [-Math.sin(YAW[to]), -Math.cos(YAW[to])].map(Math.round) as [
    ...[number, number],
  ];
  const { wide, deep, high } = DESK;
  const y = level * STOREY;
  // (il part du mur, et s'étale le long)
  const [mx, mz] = [x + dx + (ux * deep) / 2, z + dz + (uz * deep) / 2];
  const [a, b] = ux === 0 ? [wide / 2, deep / 2] : [deep / 2, wide / 2];
  return {
    ...{ look: "crate", hidden: true },
    min: [mx - a, y, mz - b],
    max: [mx + a, y + high, mz + b],
  };
}

type Surprises = Pick<Room, "turret" | "chandelier" | "trap">;

/** La tourelle, le lustre et le plafond piégé d'une carte, à leur place dans l'arène */
export function surprisesOf(
  { gadgets = [], wires = [] }: Blueprint,
  lattice: Lattice,
  [dx, dz]: readonly [number, number],
  pickups: Room["pickups"],
): Surprises & { readonly feet: readonly Block[] } {
  const first = (kind: GadgetKind): Gadget | undefined =>
    gadgets.find((one) => one.kind === kind);
  const [gun, wheel, slab] = [
    ...[first("turret"), first("lustre"), first("ceiling")],
  ] as const;
  const found: { -readonly [K in keyof Surprises]: Surprises[K] } = {};
  const feet: Block[] = [];
  if (gun) {
    const { level = 0 } = gun;
    const { yaw, gun: pivot, seat } = mountOf(gun);
    const y = level * STOREY + (lattice.stepAt(level, gun.x, gun.z) ?? 0);
    const [gx, gz] = [pivot.x + dx, pivot.z + dz];
    found.turret = {
      ...{ x: seat.x + dx, y, z: seat.z + dz, yaw },
      gun: [gx, y + MOUNT.gun, gz],
    };
    const half = MOUNT.wide / 2;
    feet.push({
      ...{ look: "crate", hidden: true },
      min: [gx - half, y, gz - half],
      max: [gx + half, y + MOUNT.foot, gz + half],
    });
  }
  for (const one of gadgets.filter(({ kind }) => kind === "computer")) {
    feet.push(deskOf(one, dx, dz));
  }
  const hook = wheel && hookAt(lattice, wheel);
  if (wheel && hook) {
    const { floor, top, tall } = hook;
    found.chandelier = {
      ...{ x: wheel.x + dx, z: wheel.z + dz, floor, top },
      hung: floor + (tall > 1 ? WHEEL.high : WHEEL.low),
      ...{ radius: WHEEL.radius, chain: WHEEL.chain },
    };
  }
  const room = slab && chamberAt(lattice, slab);
  if (slab && room) {
    const y = room.level * STOREY;
    const min = [room.x + HALF + dx, y, room.z + HALF + dz] as const;
    const max = [
      room.x + room.w - HALF + dx,
      y + CLEAR,
      room.z + room.d - HALF + dz,
    ] as const;
    const wired = wires.some((wire) => "to" in wire && wire.to === slab.id);
    const trap: TrapSpot = {
      // (sans fil, l'arme de la pièce le déclenche)
      pickup: wired
        ? -1
        : pickups.findIndex(
            (one) =>
              Math.abs(one.y - y) < 1 &&
              one.x > min[0] &&
              one.x < max[0] &&
              one.z > min[2] &&
              one.z < max[2],
          ),
      ...{ min, max },
      gates: room.gates.map((gate) => ({
        ...gate,
        ...{ x: gate.x + dx, z: gate.z + dz },
      })),
      pulley: { x: slab.x + dx, y: y + HUNG.ceiling, z: slab.z + dz },
    };
    found.trap = trap;
  }
  return { ...found, feet };
}
