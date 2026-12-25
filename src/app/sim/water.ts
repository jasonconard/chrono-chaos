import { plunge, pusherOf } from "./abyss";
import type { Player } from "./player";
import type { Room } from "./room";
import type { World, WorldEvent } from "./world";

export const WATER = {
  /** Plus d'eau que cela ralentit (m), à cette part de la vitesse */
  wade: 0.08,
  pace: 0.7,
  /** Autant au-dessus des pieds, on se noie (m) */
  drown: 1.2,
} as const;

/** Entre deux pas qui éclaboussent (m) */
const STRIDE = 1.2;

type Pond = Pick<Room, "waters">;

/** Combien d'eau il y a au-dessus de ces pieds (m) ; 0 hors de l'eau */
export function depthAt(
  { waters }: Pond,
  x: number,
  y: number,
  z: number,
): number {
  if (!waters) {
    return 0;
  }
  for (const one of waters) {
    if (x >= one.x0 && x < one.x1 && z >= one.z0 && z < one.z1) {
      return Math.max(0, one.y - y);
    }
  }
  return 0;
}

/** Où se pose ce qui tombe là : dans une eau où l'on se noie, il flotte */
export function afloat(room: Pond, x: number, y: number, z: number): number {
  const deep = depthAt(room, x, y, z);
  return deep > WATER.drown ? y + deep : y;
}

/**
 * Regarde s'il a les pieds dans l'eau. Un saut n'en sort pas : on y retombe aussi lent
 * qu'on est parti. Rend la profondeur.
 */
export function soak(room: Pond, body: Player): number {
  const deep = depthAt(room, body.x, body.y, body.z);
  body.wet = deep > WATER.wade || (body.wet && !body.grounded);
  return deep;
}

/** Les pieds dans l'eau : plus lent, sans glissade ni roulade, même commencée */
export function hamper(body: Player): void {
  if (!body.wet) {
    return;
  }
  const { stance } = body;
  body.pace *= WATER.pace;
  body.laden = true;
  if (stance.mode === "slide") {
    stance.mode = "crouch";
  } else if (stance.mode === "roll") {
    stance.mode = "stand";
  }
}

/** Les éclaboussures, vues par chacun ; les noyades, chez l'hôte seulement */
export function watchWater(
  world: World,
  emit: (event: WorldEvent) => void,
): void {
  const { room, fighters, mirror } = world;
  if (!room.waters) {
    return;
  }
  for (const who of fighters) {
    const { body } = who;
    const { x, z, wet, aloft, grounded } = body;
    const deep = soak(room, body);
    const under = deep > WATER.wade;
    body.aloft = !under && !grounded;
    const walked = Math.hypot(x - body.wakeX, z - body.wakeZ) > STRIDE;
    if (under && (aloft || !wet || (grounded && walked))) {
      body.wakeX = x;
      body.wakeZ = z;
      emit({ type: "splash", who, hard: aloft });
    }
    if (who.alive && deep > WATER.drown && !mirror) {
      emit(plunge(world, who, pusherOf(who), true));
    }
  }
}
