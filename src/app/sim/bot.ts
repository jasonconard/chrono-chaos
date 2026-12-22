import { BODY } from "./collide";
import type { Fighter } from "./fighter";
import { LEVELS, Level } from "./level";
import type { Nav } from "./nav";
import { eyeHeight } from "./player";
import { castRay } from "./ray";
import type { Block } from "./room";
import type { PlayerInput } from "./world";
import type { Rng } from "./rng";

/** Ce qui ne change pas avec la difficulté (voir level.ts) */
export const BOT = {
  /** Part de la vitesse du joueur */
  speed: 0.55,
  /** Temps pour que la visée s'installe (s) */
  settle: 2.5,
  /** Rotation la plus rapide (rad/s) */
  turn: 5.5,
  sight: 30,
  /** Demi-angle de vue ; de près, il entend venir */
  view: 1.9,
  hearing: 4,
  near: 3.5,
  far: 8.5,
  think: 0.2,
  /** Temps à chercher quelqu'un perdu de vue (s) */
  memory: 4,
} as const;

/** Où viser au-dessus des pieds (m) : varié, pour voir toutes les réactions */
const AIM_AT = [1.15, 1.15, 1.2, 1.2, 0.5, 0.5, 0.1, 1.68];

export interface Brain {
  readonly rng: Rng;
  readonly path: number[];
  /** Prochaine case du chemin */
  at: number;
  think: number;
  enemy: Fighter | null;
  visible: boolean;
  lastX: number;
  lastZ: number;
  lost: number;
  /** Depuis quand l'adversaire est en vue (s) */
  seen: number;
  react: number;
  pause: number;
  aimAt: number;
  /** Phase du tremblement de la visée */
  wobble: number;
  strafe: number;
  strafeFor: number;
  hop: boolean;
  /** Pour s'apercevoir qu'on est coincé */
  markX: number;
  markZ: number;
  markFor: number;
}

const between = (rng: Rng, [a, b]: readonly [number, number]) =>
  a + (b - a) * rng();

export const createBrain = (rng: Rng): Brain => ({
  ...{ rng, path: [], at: 0, think: rng() * BOT.think, enemy: null },
  ...{ visible: false, lastX: 0, lastZ: 0, lost: Infinity, seen: 0 },
  ...{ react: 0, pause: 0, aimAt: 1.15, wobble: rng() * 9 },
  ...{ strafe: 1, strafeFor: 0, hop: false },
  ...{ markX: Infinity, markZ: Infinity, markFor: 0 },
});

/** Oublie tout : après une réapparition */
export function resetBrain(brain: Brain): void {
  Object.assign(brain, createBrain(brain.rng));
}

/** Ce que voit un bot */
export interface Surroundings {
  readonly fighters: readonly Fighter[];
  readonly blocks: readonly Block[];
  readonly nav: Nav;
  readonly level: Level;
}

/** Décide des commandes d'un bot pour ce pas, comme un joueur le ferait */
export function driveBot(
  bot: Fighter,
  brain: Brain,
  around: Surroundings,
  dt: number,
  out: PlayerInput,
): void {
  const { body } = bot;
  out.moveX = out.moveY = 0;
  out.jump = out.fire = out.reload = false;
  out.yaw = body.yaw;
  out.pitch = body.pitch;
  brain.think -= dt;
  brain.lost += dt;
  brain.pause -= dt;
  brain.wobble += dt;
  if (brain.think <= 0) {
    brain.think += BOT.think;
    look(bot, brain, around);
  }
  const { enemy } = brain;
  if (enemy && brain.visible) {
    fight(bot, enemy, brain, around, dt, out);
  } else {
    brain.seen = 0;
    out.reload = bot.weapon.ammo < 4;
    travel(bot, brain, around.nav, dt, out);
  }
}

/** Choisit l'adversaire visible le plus proche */
function look(bot: Fighter, brain: Brain, around: Surroundings): void {
  let best: Fighter | null = null;
  let least: number = BOT.sight;
  for (const other of around.fighters) {
    if (other === bot || !other.alive || other.safe > 0) {
      continue;
    }
    const gap = Math.hypot(
      other.body.x - bot.body.x,
      other.body.z - bot.body.z,
    );
    // (il garde sa cible plutôt que d'hésiter entre deux)
    const weight =
      gap * (other === brain.enemy ? 0.7 : 1) * (other.human ? 0.75 : 1);
    if (weight < least && sees(bot, other, gap, around.blocks)) {
      least = weight;
      best = other;
    }
  }
  brain.visible = best !== null;
  if (!best) {
    return;
  }
  if (best !== brain.enemy || brain.lost > 1) {
    brain.react = between(brain.rng, LEVELS[around.level].react);
    brain.seen = 0;
  }
  brain.enemy = best;
  brain.lost = 0;
  brain.lastX = best.body.x;
  brain.lastZ = best.body.z;
  brain.path.length = 0;
}

function sees(
  bot: Fighter,
  other: Fighter,
  gap: number,
  blocks: readonly Block[],
): boolean {
  const { body } = bot;
  // (un joueur caché derrière une caisse ne se voit pas)
  const { stance } = other.body;
  const x = other.body.x + stance.leanX - body.x;
  const y = eyeHeight(other.body) - 0.15 - eyeHeight(body);
  const z = other.body.z + stance.leanZ - body.z;
  const off = Math.abs(wrap(Math.atan2(-x, -z) - body.yaw));
  const alert = gap < BOT.hearing || bot.hurtAge < 1;
  if (off > BOT.view && !alert) {
    return false;
  }
  const far = Math.hypot(x, y, z);
  if (far < 0.1) {
    return true;
  }
  const ray = {
    ...{ x: body.x, y: eyeHeight(body), z: body.z },
    ...{ dx: x / far, dy: y / far, dz: z / far },
  };
  return !castRay(ray, blocks, [], far);
}

function fight(
  bot: Fighter,
  enemy: Fighter,
  brain: Brain,
  around: Surroundings,
  dt: number,
  out: PlayerInput,
): void {
  const { rng, wobble } = brain;
  const { body } = bot;
  brain.seen += dt;
  brain.react -= dt;
  const { drop: low, leanX, leanZ } = enemy.body.stance;
  const high = brain.aimAt / BODY.eye;
  const x = enemy.body.x + leanX * high - body.x;
  const z = enemy.body.z + leanZ * high - body.z;
  const gap = Math.hypot(x, z);
  const skill = LEVELS[around.level];
  const [wild, calm] = skill.error;
  const error = calm + (wild - calm) * Math.max(0, 1 - brain.seen / BOT.settle);
  const goalYaw = Math.atan2(-x, -z) + Math.sin(wobble * 2.3) * error;
  const drop = enemy.body.y + brain.aimAt - low * high - eyeHeight(body);
  const goalPitch =
    Math.atan2(drop, gap) + Math.sin(wobble * 3.1 + 2) * error * 0.6;
  const left = turnTo(body.yaw, goalYaw, dt, out);
  out.pitch += clamp(goalPitch - body.pitch, BOT.turn * 0.6 * dt);

  if (brain.react <= 0 && brain.pause <= 0 && Math.abs(left) < 0.08) {
    out.fire = true;
    brain.pause = between(rng, skill.pause);
    brain.aimAt = AIM_AT[Math.floor(rng() * AIM_AT.length)]!;
  }

  brain.strafeFor -= dt;
  if (brain.strafeFor <= 0) {
    brain.strafeFor = 0.6 + rng() * 1.2;
    brain.strafe = rng() < 0.2 ? 0 : rng() < 0.5 ? -1 : 1;
    brain.hop = rng() < 0.12;
  }
  out.jump = brain.hop;
  brain.hop = false;
  const ahead = gap > BOT.far ? 1 : gap < BOT.near ? -1 : 0;
  // (jamais dans un mur ni dans le vide)
  const sin = Math.sin(body.yaw);
  const cos = Math.cos(body.yaw);
  const free = (right: number, front: number) =>
    around.nav.straight(
      ...([body.x, body.z] as const),
      body.x + (right * cos - front * sin) * 0.9,
      body.z + (-right * sin - front * cos) * 0.9,
    );
  if (brain.strafe !== 0 && !free(brain.strafe, 0)) {
    brain.strafe = free(-brain.strafe, 0) ? -brain.strafe : 0;
  }
  out.moveX = brain.strafe * BOT.speed;
  out.moveY = ahead !== 0 && free(0, ahead) ? ahead * BOT.speed : 0;
  const pace = Math.hypot(out.moveX, out.moveY);
  if (pace > BOT.speed) {
    out.moveX *= BOT.speed / pace;
    out.moveY *= BOT.speed / pace;
  }
}

/** Va là où l'adversaire a disparu, sinon se promène */
function travel(
  bot: Fighter,
  brain: Brain,
  nav: Nav,
  dt: number,
  out: PlayerInput,
): void {
  const { body } = bot;
  const { path } = brain;
  if (brain.at >= path.length || path.length === 0) {
    const chase = brain.enemy !== null && brain.lost < BOT.memory;
    brain.enemy = null;
    const cell = chase ? -1 : nav.anywhere(brain.rng);
    const x = chase ? brain.lastX : nav.x(cell);
    const z = chase ? brain.lastZ : nav.z(cell);
    nav.path(body.x, body.z, x, z, path);
    brain.at = Math.min(1, path.length);
    brain.markFor = 0;
  }
  if (brain.at >= path.length) {
    return;
  }
  // Coupe les virages : la case la plus lointaine atteignable tout droit
  for (let i = Math.min(path.length - 1, brain.at + 5); i > brain.at; i--) {
    if (nav.straight(body.x, body.z, nav.x(path[i]!), nav.z(path[i]!))) {
      brain.at = i;
      break;
    }
  }
  const cell = path[brain.at]!;
  const x = nav.x(cell) - body.x;
  const z = nav.z(cell) - body.z;
  if (Math.hypot(x, z) < 0.3) {
    brain.at++;
  }
  const left = turnTo(body.yaw, Math.atan2(-x, -z), dt, out);
  out.pitch += clamp(-body.pitch, 2 * dt);
  // (il ralentit pour tourner)
  out.moveY = BOT.speed * Math.max(0.15, Math.cos(left));

  brain.markFor -= dt;
  if (brain.markFor <= 0) {
    const moved = Math.hypot(body.x - brain.markX, body.z - brain.markZ);
    if (moved < 0.4) {
      out.jump = true;
      path.length = 0;
    }
    brain.markFor = 1;
    brain.markX = body.x;
    brain.markZ = body.z;
  }
}

/** Tourne vers `goal` sans dépasser la vitesse d'un poignet ; rend ce qui reste */
function turnTo(
  yaw: number,
  goal: number,
  dt: number,
  out: PlayerInput,
): number {
  const left = wrap(goal - yaw);
  out.yaw = yaw + clamp(left * Math.min(1, 12 * dt), BOT.turn * dt);
  return left;
}

const clamp = (v: number, max: number) => Math.min(max, Math.max(-max, v));

const wrap = (angle: number) =>
  angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2));
