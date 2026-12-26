import { BODY } from "./collide";
import { Door, DoorSpot, block, createDoors } from "./doors";
import type { Fighter } from "./fighter";
import type { Ray } from "./ray";
import type { Block, Room } from "./room";
import { World, WorldEvent, hurt } from "./world";

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Une pièce qui se referme sur celui qui décroche une arme */
export interface TrapSpot {
  /** Laquelle des armes de l'arène (`Room.pickups`) */
  readonly pickup: number;
  /** La pièce : le bas du plafond est à `max[1]` */
  readonly min: Block["min"];
  readonly max: Block["max"];
  /** Des grilles : elles arrêtent les corps, ni les balles ni les regards */
  readonly gates: readonly DoorSpot[];
  /** La poulie au mur : un tir la bloque */
  readonly pulley: Point;
  /** Où fuit un bot pris dedans ; sans issue, il tire sur la poulie */
  readonly out?: Point;
}

export const TRAP = {
  /** Le temps de trouver la sortie (s) */
  time: 8,
  /** Où le plafond s'arrête avant de tomber d'un coup (m), et le temps de sa chute (s) */
  low: BODY.height + 0.05,
  slam: 0.2,
  floor: 0.35,
  /** Temps en bas, puis pour remonter (s) */
  down: 1.5,
  rise: 4,
  damage: 1000,
  /** Écart pardonné autour de la poulie (m) */
  ease: 0.35,
  /** Ce qu'il faut à un bot pour comprendre (s) */
  dawn: 1.2,
} as const;

export interface Trap {
  readonly spot: TrapSpot;
  readonly gates: readonly Door[];
  /** Armé, il descend, il tombe, il est en bas, il remonte */
  mode: "set" | "fall" | "slam" | "down" | "rise";
  /** Le bas du plafond (m) */
  y: number;
  /** Depuis quand il est dans cet état (s) */
  since: number;
  /** Qui a décroché l'arme */
  by: Fighter | null;
}

type Emit = (event: WorldEvent) => void;

export const createTrap = ({ trap }: Room): Trap | null =>
  trap
    ? {
        ...{ spot: trap, gates: createDoors(trap.gates) },
        ...{ mode: "set", y: trap.max[1], since: 0, by: null },
      }
    : null;

export function resetTrap(trap: Trap | null): void {
  if (trap) {
    Object.assign(trap, { mode: "set", y: trap.spot.max[1], since: 0 });
    trap.by = null;
    trap.gates.forEach((gate) => {
      gate.open = true;
      gate.turn = 1;
    });
  }
}

const shut = ({ gates }: Trap, on: boolean) =>
  gates.forEach((gate) => (gate.open = !on));

function enter(trap: Trap, mode: Trap["mode"]): void {
  trap.mode = mode;
  trap.since = 0;
}

const inRoom = ({ min, max }: TrapSpot, { x, y, z }: Point): boolean =>
  x > min[0] &&
  x < max[0] &&
  z > min[2] &&
  z < max[2] &&
  y > min[1] - 0.5 &&
  y < max[1];

/** Pris dedans, le plafond descend */
export const caught = (trap: Trap | null, { body }: Fighter): boolean =>
  trap?.mode === "fall" && inRoom(trap.spot, body);

/** L'arme est décrochée ; `by` l'a voulu */
export function spring(trap: Trap, by: Fighter): void {
  enter(trap, "fall");
  trap.y = trap.spot.max[1];
  trap.by = by;
  shut(trap, true);
}

/** Cette arme-là vient d'être prise. L'hôte seul en décide. */
export function pickTrap(
  { trap, mirror }: World,
  at: number,
  by: Fighter,
  emit: Emit,
): void {
  if (trap && !mirror && at === trap.spot.pickup && trap.mode === "set") {
    spring(trap, by);
    emit({ type: "spring", by });
  }
}

export function free(trap: Trap): void {
  enter(trap, "rise");
  shut(trap, false);
}

/** Un tir est passé par là, avant de s'arrêter à `far` mètres : touche-t-il la poulie ? */
export function tryPulley(
  { trap, mirror, match }: World,
  by: Fighter,
  ray: Ray,
  far: number,
  emit: Emit,
): void {
  if (trap?.mode !== "fall" || mirror || match?.over) {
    return;
  }
  const { x, y, z } = trap.spot.pulley;
  const [px, py, pz] = [x - ray.x, y - ray.y, z - ray.z];
  const t = px * ray.dx + py * ray.dy + pz * ray.dz;
  const gap = Math.hypot(px - ray.dx * t, py - ray.dy * t, pz - ray.dz * t);
  // (elle dépasse du mur : la balle s'arrête juste derrière)
  if (t > 0 && t <= far + TRAP.ease && gap <= TRAP.ease) {
    free(trap);
    emit({ type: "free", by });
  }
}

export function stepTrap(world: World, dt: number, emit: Emit): void {
  const { trap } = world;
  if (!trap || trap.mode === "set") {
    return;
  }
  const { spot } = trap;
  const high = spot.max[1];
  trap.since += dt;
  if (trap.mode === "fall") {
    const k = Math.min(1, trap.since / TRAP.time);
    trap.y = high + (TRAP.low + spot.min[1] - high) * k;
    if (k === 1) {
      enter(trap, "slam");
    }
  } else if (trap.mode === "slam") {
    const k = Math.min(1, trap.since / TRAP.slam);
    trap.y = spot.min[1] + TRAP.low + (TRAP.floor - TRAP.low) * k;
    if (k === 1) {
      enter(trap, "down");
      crush(world, trap, emit);
    }
  } else if (trap.mode === "down") {
    if (trap.since >= TRAP.down) {
      enter(trap, "rise");
    }
  } else {
    trap.y = Math.min(high, trap.y + ((high - TRAP.floor) / TRAP.rise) * dt);
    // (on n'entre pas sous un plafond trop bas)
    shut(trap, trap.y < spot.min[1] + TRAP.low);
    if (trap.y === high) {
      enter(trap, "set");
    }
  }
}

function crush(world: World, { spot, by }: Trap, emit: Emit): void {
  emit({ type: "slam" });
  for (const who of world.fighters) {
    if (!world.mirror && who.alive && inRoom(spot, who.body)) {
      hurt(
        ...([world, who, by ?? who, "head", "R", TRAP.damage] as const),
        ...([emit, "crush"] as const),
      );
    }
  }
}

/** Les grilles et le plafond arrêtent les corps */
export function pen(trap: Trap | null, body: Fighter["body"]): void {
  if (!trap || trap.mode === "set") {
    return;
  }
  block(trap.gates, body);
  const top = trap.y - BODY.height;
  if (body.y > top && inRoom(trap.spot, body)) {
    body.y = Math.max(trap.spot.min[1], top);
    body.vy = Math.min(0, body.vy);
  }
}
