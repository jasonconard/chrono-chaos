import { BODY, type Body } from "./collide";
import type { Fighter } from "./fighter";
import { nearby } from "./nearby";
import type { Player } from "./player";
import type { Block } from "./room";
import { type World, type WorldEvent, hurt } from "./world";

/** Le mode Colosse : un géant contre tous, et qui l'abat prend sa place */
export const GIANT = {
  size: 1.4,
  health: 450,
  /** À quelle allure il marche, et le temps qu'il met à grandir (s) */
  pace: 0.9,
  grow: 0.8,
  /** Le premier est tiré au sort (s) ; tombé tout seul, il a un héritier (s) */
  wait: 6,
  heir: 3,
  /** À peine grand, il ne craint rien (s) */
  safe: 1.2,
  /** Ce que rapporte une victime, en secondes de règne */
  kill: 5,
  /** Il bouscule qui le touche : jusqu'où (m), à quelle force, et tous les combien (s) */
  reach: 1.3,
  blow: 34,
  beat: 0.9,
} as const;

/** Le sommet du crâne d'un adulte debout, et ce qu'il en reste voûté */
const CROWN = 1.92;
const STOOP = 0.63;
/** Il voit venir un linteau d'aussi loin (s de marche) */
const AHEAD = 0.22;
/** Entre ses yeux et le plafond (m) */
const LID = 0.14;

/** Qui règne ; nul en attendant le premier, ou un héritier */
export interface Reign {
  who: Fighter | null;
  /** Avant le prochain tirage au sort (s) */
  wait: number;
  /** Ses victimes déjà comptées */
  kills: number;
}

export type ColossusEvent =
  /** `from` : celui qu'il vient d'abattre */
  { type: "crown"; who: Fighter; from: Fighter | null };

type Emit = (event: WorldEvent) => void;

export const createReign = (mode: string): Reign | null =>
  mode === "colossus" ? { who: null, wait: GIANT.wait, kills: 0 } : null;

/** Tous redeviennent petits, du même côté */
export function resetReign({ reign, fighters }: World): void {
  if (reign) {
    Object.assign(reign, { who: null, wait: GIANT.wait, kills: 0 });
    fighters.forEach(humble);
  }
}

/** Personne n'a rien à gagner à blesser un petit : ils sont tous du même camp */
function humble(who: Fighter): void {
  who.giant = false;
  who.camp = 0;
}

/** Il grandit, et prend la place de l'autre */
export function enthrone(reign: Reign, who: Fighter): void {
  if (reign.who) {
    humble(reign.who);
  }
  Object.assign(reign, { who, kills: who.kills });
  who.giant = true;
  who.camp = 1;
  who.health = GIANT.health;
  who.safe = GIANT.safe;
  who.clawing = GIANT.beat;
  who.gag = null;
}

function crown(
  reign: Reign,
  who: Fighter,
  from: Fighter | null,
  emit: Emit,
): void {
  enthrone(reign, who);
  emit({ type: "crown", who, from });
}

/** Chez un invité : tombé, il redevient petit ; l'hôte dira qui règne ensuite */
export function echoReign({ reign }: World): void {
  if (reign?.who && !reign.who.alive) {
    humble(reign.who);
    reign.who = null;
  }
}

export function stepReign(world: World, dt: number, emit: Emit): void {
  const { reign, fighters, rng } = world;
  if (!reign) {
    return;
  }
  const { who } = reign;
  if (who?.alive) {
    who.points += dt + (who.kills - reign.kills) * GIANT.kill;
    reign.kills = who.kills;
    trample(world, who, dt, emit);
    return;
  }
  if (who) {
    // (tombé en emportant quelqu'un : ses victimes comptent encore)
    who.points += (who.kills - reign.kills) * GIANT.kill;
    humble(who);
    Object.assign(reign, { who: null, wait: GIANT.heir });
    const { killer } = who;
    if (killer && killer !== who && killer.alive) {
      crown(reign, killer, who, emit);
    }
    return;
  }
  reign.wait -= dt;
  const ready = fighters.filter(({ alive }) => alive);
  if (reign.wait <= 0 && ready.length > 0) {
    const next = ready[Math.floor(rng() * ready.length)]!;
    crown(reign, next, null, emit);
  }
}

/** Trop près, on se fait bousculer */
function trample(world: World, who: Fighter, dt: number, emit: Emit): void {
  who.clawing = Math.max(0, who.clawing - dt);
  if (who.clawing > 0) {
    return;
  }
  const { x, y, z } = who.body;
  const prey = world.fighters.find(
    ({ alive, safe, giant, body }) =>
      alive &&
      !giant &&
      safe <= 0 &&
      Math.hypot(body.x - x, body.z - z) < GIANT.reach &&
      Math.abs(body.y - y) < 1.5,
  );
  if (prey) {
    who.clawing = GIANT.beat;
    emit({ type: "claw", by: who, who: prey });
    hurt(world, prey, who, "torso", "R", GIANT.blow / who.strength, emit);
  }
}

/** La hauteur libre au-dessus de ses pieds, ici et là où il va (m) */
export function headroom(
  { x, y, z, vx, vz }: Body,
  blocks: readonly Block[],
): number {
  const over = (k: number) =>
    roofAt(x + vx * AHEAD * k, y, z + vz * AHEAD * k, blocks);
  return Math.min(over(0), over(0.5), over(1));
}

function roofAt(
  x: number,
  y: number,
  z: number,
  blocks: readonly Block[],
): number {
  let free = Infinity;
  for (const { min, max } of nearby(blocks, x, z)) {
    const nx = Math.min(max[0], Math.max(min[0], x));
    const nz = Math.min(max[2], Math.max(min[2], z));
    // (un muret ou une marche n'est pas un plafond)
    const roof = min[1] - y;
    if (roof > BODY.low - 0.1 && Math.hypot(x - nx, z - nz) < BODY.radius) {
      free = Math.min(free, roof);
    }
  }
  return free;
}

/**
 * Le Colosse garde la largeur et la hauteur de tout le monde pour les murs : il passe donc
 * partout. C'est son corps qui s'adapte : voûté sous un linteau, plus petit s'il le faut.
 */
export function stretch(
  body: Player,
  giant: boolean,
  blocks: readonly Block[],
  dt: number,
): void {
  if (!giant) {
    if (body.grown) {
      body.grown = Math.max(1, body.grown - dt / GIANT.grow);
      body.lid = undefined;
      body.stance.stoop = false;
    }
    return;
  }
  const free = headroom(body, blocks);
  const grown = body.grown ?? 1;
  const { stance } = body;
  const crouched = stance.mode === "crouch";
  // (il se redresse seulement s'il y a vraiment la place)
  const slack = stance.stoop ? 0.1 : 0;
  stance.stoop = !crouched && free < CROWN * GIANT.size + slack;
  const tall = CROWN * (stance.stoop || crouched ? STOOP : 1);
  const goal = Math.min(GIANT.size, Math.max(1, free / tall));
  const speed = ((GIANT.size - 1) / GIANT.grow) * dt;
  body.grown =
    goal < grown
      ? Math.max(goal, grown - speed * 8)
      : Math.min(goal, grown + speed);
  body.lid = roofAt(body.x, body.y, body.z, blocks) - LID;
}
