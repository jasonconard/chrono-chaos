import { BODY } from "./collide";
import { Cover, findCover } from "./cover";
import type { Block } from "./room";

export type Mode = "stand" | "crouch" | "slide" | "cover";

/**
 * Un seul bouton : un appui bref accroupit ou relève ; tenu en courant, il fait
 * glisser ; tenu près d'un obstacle, il met à couvert. À couvert, tenu il cache tout
 * à fait, relâché il laisse viser. Bouger fait sortir.
 */
export interface Stance {
  mode: Mode;
  /** Depuis quand le bouton est tenu (s), 0 s'il est lâché */
  held: number;
  /** Accroupi par un appui bref : il le reste sans tenir le bouton */
  latched: boolean;
  /** Durée de la glissade, et attente avant la suivante (s) */
  slid: number;
  rest: number;
  cover: Cover | null;
  /** Joystick relâché depuis la mise à couvert : le prochain mouvement fait sortir */
  settled: boolean;
  /** Combien les yeux descendent et se décalent (m), en douceur */
  drop: number;
  leanX: number;
  leanZ: number;
}

export const STANCE = {
  crouchSpeed: 2.8,
  crouchDrop: 0.6,
  slideDrop: 0.85,
  /** Vitesse au départ (m/s), freinage (m/s²) et durée (s) */
  slideSpeed: 9.5,
  slideBrake: 6,
  slideTime: 0.8,
  slideRest: 0.5,
  /** Il faut courir pour glisser */
  runUp: 4.5,
  /** Au-delà, l'appui n'est plus bref (s) */
  tap: 0.2,
  /** Temps d'appui avant de se mettre à couvert (s) */
  hold: 0.15,
} as const;

export const createStance = (): Stance => ({
  ...{ mode: "stand", held: 0, latched: false, slid: 0, rest: 0 },
  ...{ cover: null, settled: false, drop: 0, leanX: 0, leanZ: 0 },
});

interface Mover {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  vx: number;
  vz: number;
  readonly yaw: number;
  readonly grounded: boolean;
  readonly stance: Stance;
}

interface Wish {
  readonly moveX: number;
  readonly moveY: number;
  readonly crouch?: boolean;
}

export function standUp(stance: Stance): void {
  stance.mode = "stand";
  stance.latched = false;
  stance.cover = null;
}

/** Choisit la posture pour ce pas, avant le déplacement */
export function stepStance(
  p: Mover,
  wish: Wish,
  blocks: readonly Block[],
  dt: number,
): void {
  const { stance } = p;
  const want = wish.crouch === true;
  const before = stance.held;
  stance.held = want ? before + dt : 0;
  stance.rest = Math.max(0, stance.rest - dt);
  const moving = Math.hypot(wish.moveX, wish.moveY) > 0.3;
  if (stance.mode === "stand" && want && before === 0) {
    stance.mode = "crouch";
  }
  switch (stance.mode) {
    case "crouch":
      crouched(p, wish, blocks, before, moving);
      break;
    case "slide":
      stance.slid += dt;
      brake(p, dt);
      if (!want) {
        standUp(stance);
      } else if (
        stance.slid > STANCE.slideTime ||
        Math.hypot(p.vx, p.vz) < STANCE.crouchSpeed
      ) {
        stance.mode = "crouch";
      }
      break;
    case "cover":
      stance.settled ||= !moving;
      if (!p.grounded || (moving && stance.settled)) {
        standUp(stance);
      }
  }
  settle(stance, want, dt);
}

function crouched(
  p: Mover,
  wish: Wish,
  blocks: readonly Block[],
  before: number,
  moving: boolean,
): void {
  const { stance } = p;
  const { held } = stance;
  if (held === 0) {
    if (before > 0) {
      stance.latched = !stance.latched && before < STANCE.tap;
    }
    if (!stance.latched) {
      standUp(stance);
    }
    return;
  }
  if (!p.grounded) {
    return;
  }
  const speed = Math.hypot(p.vx, p.vz);
  if (moving && speed > STANCE.runUp && stance.rest === 0) {
    stance.mode = "slide";
    stance.latched = false;
    stance.slid = 0;
    stance.rest = STANCE.slideTime + STANCE.slideRest;
    const boost = Math.max(1, STANCE.slideSpeed / speed);
    p.vx *= boost;
    p.vz *= boost;
    return;
  }
  const cover = held >= STANCE.hold ? findCover(p, blocks) : null;
  if (cover && (!moving || towards(p, wish, cover))) {
    stance.mode = "cover";
    stance.latched = false;
    stance.cover = cover;
    stance.settled = !moving;
  }
}

/** Le joystick pousse-t-il vers cette place ? */
function towards(p: Mover, { moveX, moveY }: Wish, cover: Cover): boolean {
  const sin = Math.sin(p.yaw);
  const cos = Math.cos(p.yaw);
  const x = moveX * cos - moveY * sin;
  const z = -moveX * sin - moveY * cos;
  const dx = cover.x - p.x;
  const dz = cover.z - p.z;
  const gap = Math.hypot(dx, dz);
  return gap < 0.1 || (x * dx + z * dz) / gap > 0.3;
}

function brake(p: Mover, dt: number): void {
  const speed = Math.hypot(p.vx, p.vz);
  const keep =
    speed > 0 ? Math.max(0, 1 - (STANCE.slideBrake * dt) / speed) : 0;
  p.vx *= keep;
  p.vz *= keep;
}

/** Amène doucement les yeux à leur place */
function settle(stance: Stance, hidden: boolean, dt: number): void {
  const { mode, cover } = stance;
  let drop = 0;
  if (cover) {
    drop = BODY.eye - (hidden ? cover.hide : cover.peek);
  } else if (mode === "slide") {
    drop = STANCE.slideDrop;
  } else if (mode === "crouch") {
    drop = STANCE.crouchDrop;
  }
  const out = cover && !hidden ? 1 : 0;
  const k = 1 - Math.exp(-14 * dt);
  stance.drop += (drop - stance.drop) * k;
  stance.leanX += ((cover?.leanX ?? 0) * out - stance.leanX) * k;
  stance.leanZ += ((cover?.leanZ ?? 0) * out - stance.leanZ) * k;
}
