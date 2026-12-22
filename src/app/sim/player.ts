import { BODY, Body, moveBody } from "./collide";
import type { Block, Spot } from "./room";

/** Ce qu'un joueur demande pour un pas : clavier, doigt, manette, réseau ou bot */
export interface PlayerInput {
  /** -1 à 1 : vers la droite, vers l'avant */
  moveX: number;
  moveY: number;
  /** Regard absolu (rad) : 0 vers -z, positif vers la gauche ; puis vers le haut */
  yaw: number;
  pitch: number;
  jump: boolean;
}

export interface Player extends Body {
  yaw: number;
  pitch: number;
  /** Retard des yeux sur le corps après une marche (m) */
  eyeLag: number;
  /** Temps depuis le sol, et depuis la dernière demande de saut (s) */
  airTime: number;
  jumpAge: number;
}

export const MOVE = {
  speed: 6.5,
  accel: 65,
  airAccel: 20,
  gravity: 20,
  /** 1,05 m de haut */
  jump: Math.sqrt(2 * 20 * 1.05),
  /** Indulgences : sauter juste après un bord, ou juste avant d'atterrir (s) */
  coyote: 0.1,
  buffer: 0.12,
  maxPitch: 1.5,
} as const;

export const createPlayer = ({ x, y, z, yaw }: Spot): Player => ({
  ...{ x, y, z, yaw, vx: 0, vy: 0, vz: 0, pitch: 0 },
  ...{ grounded: true, eyeLag: 0, airTime: 0, jumpAge: Infinity },
});

export const clampPitch = (pitch: number): number =>
  Math.min(MOVE.maxPitch, Math.max(-MOVE.maxPitch, pitch));

export const eyeHeight = (p: Player): number => p.y + BODY.eye - p.eyeLag;

export function stepPlayer(
  p: Player,
  input: PlayerInput,
  blocks: readonly Block[],
  dt: number,
): void {
  p.yaw = input.yaw;
  p.pitch = clampPitch(input.pitch);
  steer(p, input, dt);

  p.jumpAge = input.jump ? 0 : p.jumpAge + dt;
  p.airTime = p.grounded ? 0 : p.airTime + dt;
  if (p.jumpAge <= MOVE.buffer && p.airTime <= MOVE.coyote) {
    p.vy = MOVE.jump;
    p.grounded = false;
    p.jumpAge = p.airTime = Infinity;
  }
  if (!p.grounded) {
    p.vy -= MOVE.gravity * dt;
  }

  const climbed = moveBody(p, blocks, dt);
  // (une rampe monte peu à chaque pas : les yeux la suivent sans retard)
  if (Math.abs(climbed) > 0.1) {
    p.eyeLag += climbed;
  }
  p.eyeLag *= Math.exp(-14 * dt);
}

/** Rapproche la vitesse de celle demandée, moins vite en l'air */
function steer(p: Player, input: PlayerInput, dt: number): void {
  const { moveX, moveY, yaw } = input;
  const scale = MOVE.speed / Math.max(1, Math.hypot(moveX, moveY));
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const dx = (moveX * cos - moveY * sin) * scale - p.vx;
  const dz = (-moveX * sin - moveY * cos) * scale - p.vz;
  const gap = Math.hypot(dx, dz);
  const change = (p.grounded ? MOVE.accel : MOVE.airAccel) * dt;
  const t = gap <= change ? 1 : change / gap;
  p.vx += dx * t;
  p.vz += dz * t;
}
