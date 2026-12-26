import { BODY, Body, cramped, moveBody } from "./collide";
import type { Block, Spot } from "./room";
import {
  STANCE,
  Stance,
  createStance,
  standUp,
  startVault,
  stepStance,
  stepVault,
} from "./stance";

/** Un déplacement demandé : clavier, doigt, manette, réseau ou bot */
export interface MoveInput {
  /** -1 à 1 : vers la droite, vers l'avant */
  moveX: number;
  moveY: number;
  /** Regard absolu (rad) : 0 vers -z, positif vers la gauche ; puis vers le haut */
  yaw: number;
  pitch: number;
  jump: boolean;
  /** Tenu. Absent : jamais accroupi */
  crouch?: boolean;
  /** Tenu. Absent : jamais à couvert */
  cover?: boolean;
  fire?: boolean;
  /** Roulade vers sa droite (1) ou sa gauche (-1) : les bots seulement */
  roll?: -1 | 0 | 1;
}

export interface Player extends Body {
  yaw: number;
  pitch: number;
  /** Retard des yeux sur le corps après une marche (m) */
  eyeLag: number;
  /** Temps depuis le sol, et depuis la dernière demande de saut (s) */
  airTime: number;
  jumpAge: number;
  readonly stance: Stance;
  /** Emporté par une explosion, jusqu'au sol (shove.ts) */
  flung: boolean;
  /** Lancé par un tremplin : il suit son vol, sans se diriger (pads.ts) */
  thrown: boolean;
  /** Le bout de téléporteur où il se tient : il faut en sortir pour repartir ; -1 : aucun */
  pad: number;
  /** Ce qu'il porte le ralentit, le virus l'accélère (1 : normal) */
  pace: number;
  /** Chargé : ni glissade ni roulade */
  laden?: boolean;
  /** Les pieds dans l'eau, saut compris ; en l'air au-dessus d'elle ou du sol (water.ts) */
  wet: boolean;
  aloft: boolean;
  /** Sa dernière éclaboussure (m) */
  wakeX: number;
  wakeZ: number;
  /** Sa taille du moment, et le plafond de ses yeux (m) : le Colosse (colossus.ts) */
  grown?: number;
  lid?: number;
}

export const MOVE = {
  speed: 6.5,
  accel: 65,
  airAccel: 20,
  /** Soufflé, il se dirige à peine */
  flungAccel: 5,
  gravity: 20,
  /** 1,05 m de haut */
  jump: Math.sqrt(2 * 20 * 1.05),
  /** Indulgences : sauter juste après un bord, ou juste avant d'atterrir (s) */
  coyote: 0.1,
  buffer: 0.12,
  maxPitch: 1.5,
} as const;

/** Ce que pèsent les choses dans cette arène (1 : comme partout ailleurs) */
export const heftIn = ({ gravity }: { readonly gravity?: number }): number =>
  (gravity ?? MOVE.gravity) / MOVE.gravity;

export const createPlayer = ({ x, y, z, yaw }: Spot): Player => ({
  ...{ x, y, z, yaw, vx: 0, vy: 0, vz: 0, pitch: 0 },
  ...{ grounded: true, eyeLag: 0, airTime: 0, jumpAge: Infinity },
  ...{ flung: false, thrown: false, pad: -1 },
  pace: 1,
  ...{ wet: false, aloft: false, wakeX: 0, wakeZ: 0 },
  stance: createStance(),
});

export const clampPitch = (pitch: number): number =>
  Math.min(MOVE.maxPitch, Math.max(-MOVE.maxPitch, pitch));

export const eyeHeight = (p: Player): number =>
  p.y +
  Math.min(
    (BODY.eye - p.stance.drop) * (p.grown ?? 1) - p.eyeLag,
    p.lid ?? Infinity,
  );

/** Les yeux, d'où partent aussi les tirs. Écrits dans `out`. */
export function eyeOf<T extends { x: number; y: number; z: number }>(
  p: Player,
  out: T,
): T {
  out.x = p.x + p.stance.leanX;
  out.y = eyeHeight(p);
  out.z = p.z + p.stance.leanZ;
  return out;
}

export function stepPlayer(
  p: Player,
  input: MoveInput,
  blocks: readonly Block[],
  dt: number,
  gravity: number = MOVE.gravity,
): void {
  p.yaw = input.yaw;
  p.pitch = clampPitch(input.pitch);
  if (p.stance.mode === "vault") {
    stepVault(p, dt);
    p.eyeLag *= Math.exp(-14 * dt);
    return;
  }
  duck(p, blocks);
  stepStance(p, input, blocks, dt);
  if (!p.thrown) {
    steer(p, input, dt);
  }

  // (dans une gaine, on ne saute pas)
  p.jumpAge = input.jump && !p.stance.pinned ? 0 : p.jumpAge + dt;
  p.airTime = p.grounded ? 0 : p.airTime + dt;
  if (p.jumpAge <= MOVE.buffer && p.airTime <= MOVE.coyote) {
    p.jumpAge = p.airTime = Infinity;
    if (vaults(p, input, blocks)) {
      stepVault(p, dt);
      return;
    }
    p.vy = MOVE.jump;
    p.grounded = false;
    standUp(p.stance);
  }
  if (!p.grounded) {
    p.vy -= gravity * dt;
  }

  p.flung &&= !p.grounded;
  const speed = Math.hypot(p.vx, p.vz);
  const climbed = moveBody(p, blocks, dt);
  if (p.thrown) {
    land(p, speed);
  }
  // (une rampe monte peu à chaque pas : les yeux la suivent sans retard)
  if (Math.abs(climbed) > 0.1) {
    p.eyeLag += climbed;
  }
  // (un obstacle haut se franchit d'un mouvement plus lent qu'une marche)
  p.eyeLag *= Math.exp(-(Math.abs(p.eyeLag) > 0.25 ? 9 : 14) * dt);
}

/** Un vol finit pile à l'arrivée, ou contre un mur : il reprend alors la main */
function land(p: Player, speed: number): void {
  if (p.grounded) {
    p.vx = p.vz = 0;
  }
  const bumped = Math.hypot(p.vx, p.vz) < speed - 0.01;
  p.thrown = !p.grounded && !bumped;
}

/** Accroupi, il passe sous un plafond bas, et ne s'y relève pas */
function duck(p: Player, blocks: readonly Block[]): void {
  const { stance } = p;
  const small = stance.mode === "crouch" || stance.mode === "slide";
  stance.pinned = small && cramped(p, blocks);
  p.height = small ? BODY.low : BODY.height;
}

/** Vers où il va ; immobile, là où il regarde */
function vaults(
  p: Player,
  { moveX, moveY, yaw }: MoveInput,
  blocks: readonly Block[],
): boolean {
  const still = Math.hypot(moveX, moveY) < 0.3;
  const [right, front] = still ? [0, 1] : [moveX, moveY];
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  return startVault(
    p,
    right * cos - front * sin,
    -right * sin - front * cos,
    blocks,
  );
}

/** Rapproche la vitesse de celle demandée, moins vite en l'air */
function steer(p: Player, input: MoveInput, dt: number): void {
  const { mode, cover } = p.stance;
  if (mode === "slide" || mode === "roll") {
    return;
  }
  if (cover) {
    // Rejoint sa place contre l'obstacle
    const x = cover.x - p.x;
    const z = cover.z - p.z;
    const pace = Math.min(12, 4 / Math.max(1e-6, Math.hypot(x, z)));
    p.vx = x * pace;
    p.vz = z * pace;
    return;
  }
  const { moveX, moveY, yaw } = input;
  const speed = (mode === "crouch" ? STANCE.crouchSpeed : MOVE.speed) * p.pace;
  const scale = speed / Math.max(1, Math.hypot(moveX, moveY));
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const dx = (moveX * cos - moveY * sin) * scale - p.vx;
  const dz = (-moveX * sin - moveY * cos) * scale - p.vz;
  const gap = Math.hypot(dx, dz);
  const accel = p.grounded
    ? MOVE.accel
    : p.flung
      ? MOVE.flungAccel
      : MOVE.airAccel;
  const change = accel * dt;
  const t = gap <= change ? 1 : change / gap;
  p.vx += dx * t;
  p.vz += dz * t;
}
