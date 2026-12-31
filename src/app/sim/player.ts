import { BODY, Body, cramped, moveBody, upright } from "./collide";
import { hopTo } from "./jumps";
import type { Holds } from "./ledge";
import type { Block, Spot } from "./room";
import {
  STANCE,
  Stance,
  createStance,
  standUp,
  startLedge,
  startVault,
  stepStance,
  stepVault,
} from "./stance";
import { VAULT } from "./vault";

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
  /** Il veut monter dessus, pas passer par-dessus : les bots seulement */
  hoist?: boolean;
  /** Il saute par-dessus un vide, et retombe là : les bots seulement */
  fly?: Landing | null;
}

/** Où finit un saut de bot ; `rail` : il chevauche d'abord la rambarde devant lui */
export interface Landing {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly rail?: boolean;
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
  /** Il a rappuyé en chevauchant ; et le temps qu'il lui reste pour le faire (s) */
  keen: boolean;
  spring: number;
  /** Projeté par ce second appui, jusqu'au sol : il garde son élan */
  bounding: boolean;
  /** Emporté par une explosion, jusqu'au sol (shove.ts) */
  flung: boolean;
  /** Lancé par un tremplin : il suit son vol, sans se diriger (pads.ts) */
  thrown: boolean;
  /** Parti d'un tremplin, d'un souffle ou d'un téléporteur : ce vol-là ne blesse pas */
  soft: boolean;
  /** Un bot chevauche une rambarde : il s'élancera vers là de l'autre côté */
  beyond?: Landing | null;
  /** Il touche le sol à ce pas : à cette vitesse (m/s) ; 0 sinon (falls.ts) */
  fell: number;
  /** Vers où regarde la surface qui la porte, si ce n'est pas le sol (widow.ts) */
  up?: { readonly x: number; readonly y: number; readonly z: number } | null;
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
  /** Projeté par-dessus un obstacle, il se dirige sans perdre son élan */
  boundAccel: 6,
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

/** La hauteur d'un saut ici (m) */
export const jumpIn = ({ gravity }: { readonly gravity?: number }): number =>
  MOVE.jump ** 2 / (2 * (gravity ?? MOVE.gravity));

export const createPlayer = ({ x, y, z, yaw }: Spot): Player => ({
  ...{ x, y, z, yaw, vx: 0, vy: 0, vz: 0, pitch: 0 },
  ...{ grounded: true, eyeLag: 0, airTime: 0, jumpAge: Infinity },
  ...{ keen: false, spring: 0, bounding: false },
  ...{ flung: false, thrown: false, soft: false, fell: 0, pad: -1 },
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
  /** Où l'on peut s'agripper ; sans lui, partout où la place le permet */
  known: Holds | null = null,
): void {
  p.yaw = input.yaw;
  p.pitch = clampPitch(input.pitch);
  p.fell = 0;
  if (p.stance.mode === "vault") {
    cross(p, input, blocks, dt, gravity);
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
  p.spring = Math.max(0, p.spring - dt);
  if (p.jumpAge === 0 && p.spring > 0) {
    bound(p, input);
  } else if (input.fly && input.jump && p.grounded) {
    p.jumpAge = p.airTime = Infinity;
    if (!input.fly.rail) {
      hop(p, input.fly, gravity);
    } else if (vaults(p, input, blocks)) {
      p.beyond = input.fly;
      stepVault(p, dt);
      return;
    }
  } else if (p.jumpAge <= MOVE.buffer && p.airTime <= MOVE.coyote) {
    p.jumpAge = p.airTime = Infinity;
    if (!input.hoist && vaults(p, input, blocks)) {
      p.keen = false;
      stepVault(p, dt);
      return;
    }
    p.vy = MOVE.jump;
    p.grounded = false;
    standUp(p.stance);
  } else if (p.jumpAge <= MOVE.buffer && grips(p, input, blocks, known)) {
    p.jumpAge = Infinity;
    stepVault(p, dt);
    return;
  }
  if (!p.grounded) {
    p.vy -= gravity * dt;
  }

  p.flung &&= !p.grounded;
  p.bounding &&= !p.grounded;
  const speed = Math.hypot(p.vx, p.vz);
  const down = p.grounded ? 0 : -p.vy;
  const climbed = moveBody(p, blocks, dt);
  if (p.grounded) {
    p.fell = p.soft ? 0 : Math.max(0, down);
    p.soft = false;
  }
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

/** Vers où il va ; immobile, là où il regarde. Longueur 1, ou presque */
function wayOf({ moveX, moveY, yaw }: MoveInput): readonly [number, number] {
  const far = Math.hypot(moveX, moveY);
  const [right, front] = far < 0.3 ? [0, 1] : [moveX / far, moveY / far];
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  return [right * cos - front * sin, -right * sin - front * cos];
}

const vaults = (
  p: Player,
  input: MoveInput,
  blocks: readonly Block[],
): boolean => startVault(p, ...wayOf(input), blocks);

/** En l'air, un nouvel appui face à un rebord : il s'y agrippe, s'il ne s'en éloigne pas */
function grips(
  p: Player,
  input: MoveInput,
  blocks: readonly Block[],
  known: Holds | null,
): boolean {
  if (p.grounded || p.flung || p.thrown) {
    return false;
  }
  const { yaw } = input;
  const [x, z] = [-Math.sin(yaw), -Math.cos(yaw)];
  const [goX, goZ] = wayOf(input);
  return goX * x + goZ * z > -0.1 && startLedge(p, x, z, blocks, known);
}

/** Il passe l'obstacle ; un second appui le projette plus loin, une fois la tête libre */
function cross(
  p: Player,
  input: MoveInput,
  blocks: readonly Block[],
  dt: number,
  gravity: number,
): void {
  const { stance } = p;
  const rail = !stance.vault?.up;
  p.keen ||= rail && input.jump && stance.slid > VAULT.deaf;
  // (en se hissant, l'appui attend d'être debout)
  p.jumpAge = input.jump && !rail ? 0 : p.jumpAge + dt;
  const over = stepVault(p, dt);
  if (p.beyond) {
    if (over) {
      hop(p, p.beyond, gravity);
      p.beyond = null;
    }
    return;
  }
  if (!rail) {
    return;
  }
  const off = stance.slid >= VAULT.time * VAULT.push && upright(p, blocks);
  if (p.keen && (over || off)) {
    bound(p, input);
  } else if (over) {
    p.spring = VAULT.late;
  }
}

/** Un bot s'élance par-dessus un vide : il suit son vol jusque-là */
function hop(p: Player, to: Landing, gravity: number): void {
  const { vx, vy, vz } = hopTo(p, to, jumpIn({ gravity }), gravity);
  standUp(p.stance);
  p.jumpAge = p.airTime = Infinity;
  Object.assign(p, { vx, vy, vz, grounded: false, thrown: true });
}

/** Il pousse sur l'obstacle, vers là où il va si ce n'est pas en arrière */
function bound(p: Player, input: MoveInput): void {
  const speed = Math.hypot(p.vx, p.vz) || 1;
  let [x, z] = [p.vx / speed, p.vz / speed];
  const [goX, goZ] = wayOf(input);
  if (goX * x + goZ * z > 0.5) {
    [x, z] = [goX, goZ];
  }
  standUp(p.stance);
  p.vx = x * VAULT.bound;
  p.vz = z * VAULT.bound;
  p.vy = VAULT.lift;
  p.grounded = p.keen = false;
  p.bounding = true;
  p.spring = 0;
  p.jumpAge = p.airTime = Infinity;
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
      : p.bounding
        ? MOVE.boundAccel
        : MOVE.airAccel;
  const change = accel * dt;
  const t = gap <= change ? 1 : change / gap;
  p.vx += dx * t;
  p.vz += dz * t;
}
