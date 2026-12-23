import { BODY } from "./collide";
import { Cover, findCover } from "./cover";
import type { Block } from "./room";

export type Mode = "stand" | "crouch" | "slide" | "cover" | "roll";

/**
 * « S'accroupir » : un appui bref accroupit ou relève ; tenu en courant, il fait
 * glisser. « Couvert », près d'un obstacle : tenu il cache tout à fait, relâché il
 * laisse viser. Tirer caché relève le temps du tir. Bouger fait sortir.
 */
export interface Stance {
  mode: Mode;
  /** Depuis quand le bouton est tenu (s), 0 s'il est lâché */
  held: number;
  /** Accroupi par un appui bref : il le reste sans tenir le bouton */
  latched: boolean;
  /** Durée de la glissade ou de la roulade, et attente avant la suivante (s) */
  slid: number;
  rest: number;
  /** Roulade vers sa droite (1) ou sa gauche (-1) */
  side: -1 | 1;
  cover: Cover | null;
  /** À couvert, et entièrement caché */
  hidden: boolean;
  /** Joystick relâché depuis la mise à couvert : le prochain mouvement fait sortir */
  settled: boolean;
  /** Sorti en gardant le bouton tenu : il faut le relâcher pour y revenir */
  spent: boolean;
  /** Tir demandé à couvert, et temps restant à découvert pour lui (s) */
  trigger: boolean;
  exposed: number;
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
  /** Roulade de côté : durée de l'animation (design/roster/gags.py) et distance */
  rollTime: 0.75,
  rollLength: 3,
  rollDrop: 0.95,
  /** Il faut courir pour glisser */
  runUp: 4.5,
  /** Au-delà, l'appui n'est plus bref (s) */
  tap: 0.2,
  /** Temps passé à découvert pour un tir (s) */
  expose: 0.45,
} as const;

export const createStance = (): Stance => ({
  ...{ mode: "stand", held: 0, latched: false, slid: 0, rest: 0 },
  ...{
    side: 1,
    cover: null,
    hidden: false,
    settled: false,
    spent: false,
    trigger: false,
  },
  ...{ exposed: 0, drop: 0, leanX: 0, leanZ: 0 },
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
  readonly cover?: boolean;
  readonly fire?: boolean;
  readonly roll?: -1 | 0 | 1;
}

export function standUp(stance: Stance): void {
  stance.mode = "stand";
  stance.latched = false;
  stance.cover = null;
  stance.trigger = false;
  stance.exposed = 0;
}

/** À couvert, faux tant que l'obstacle gêne encore la ligne de tir */
export function clearShot(stance: Stance): boolean {
  const { cover, drop, leanX, leanZ } = stance;
  if (!cover) {
    return true;
  }
  const lean = Math.abs(leanX) + Math.abs(leanZ);
  const full = Math.abs(cover.leanX) + Math.abs(cover.leanZ);
  return BODY.eye - drop > cover.peek - 0.06 && lean >= full * 0.85;
}

/** Le tir part-il à ce pas ? À couvert, il attend que la ligne de tir soit libre. */
export function pullTrigger(stance: Stance, fire: boolean): boolean {
  if (!stance.cover) {
    return fire && stance.mode !== "roll";
  }
  const shoot = stance.trigger && clearShot(stance);
  if (shoot) {
    stance.trigger = false;
  }
  return shoot;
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
  stance.spent &&= wish.cover === true;
  if (stance.mode !== "cover" && wish.cover && !stance.spent && p.grounded) {
    takeCover(p, wish, blocks, moving);
  }
  if (stance.mode === "stand" && wish.roll && p.grounded) {
    stance.mode = "roll";
    stance.side = wish.roll;
    stance.slid = 0;
    const pace = (wish.roll * STANCE.rollLength) / STANCE.rollTime;
    p.vx = Math.cos(p.yaw) * pace;
    p.vz = -Math.sin(p.yaw) * pace;
  }
  if (stance.mode === "stand" && want && before === 0) {
    stance.mode = "crouch";
  }
  switch (stance.mode) {
    case "crouch":
      crouched(p, before, moving);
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
    case "roll":
      stance.slid += dt;
      if (stance.slid > STANCE.rollTime) {
        standUp(stance);
      }
      break;
    case "cover":
      stance.settled ||= !moving;
      if (!p.grounded || (moving && stance.settled)) {
        standUp(stance);
        stance.spent = true;
        break;
      }
      stance.exposed = Math.max(0, stance.exposed - dt);
      if (wish.fire) {
        stance.trigger = true;
        stance.exposed = STANCE.expose;
      }
  }
  const hidden = (want || wish.cover === true) && stance.exposed === 0;
  stance.hidden = stance.cover !== null && hidden;
  settle(stance, hidden, dt);
}

function crouched(p: Mover, before: number, moving: boolean): void {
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
  }
}

function takeCover(
  p: Mover,
  wish: Wish,
  blocks: readonly Block[],
  moving: boolean,
): void {
  const cover = findCover(p, blocks);
  if (cover && (!moving || towards(p, wish, cover))) {
    const { stance } = p;
    standUp(stance);
    stance.mode = "cover";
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
  } else if (mode === "roll") {
    // (il se relève sur la fin)
    drop = stance.slid < STANCE.rollTime * 0.8 ? STANCE.rollDrop : 0.4;
  } else if (mode === "crouch") {
    drop = STANCE.crouchDrop;
  }
  const out = cover && !hidden ? 1 : 0;
  const k = 1 - Math.exp(-14 * dt);
  stance.drop += (drop - stance.drop) * k;
  stance.leanX += ((cover?.leanX ?? 0) * out - stance.leanX) * k;
  stance.leanZ += ((cover?.leanZ ?? 0) * out - stance.leanZ) * k;
}
