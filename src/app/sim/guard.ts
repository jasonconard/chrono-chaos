import type { Belief } from "./belief";
import { type Brain, createBrain, follow, resetBrain } from "./bot";
import { facesDoor } from "./doors";
import type { Fighter } from "./fighter";
import type { Rng } from "./rng";
import { type Sights, fan, sightOf, wrap } from "./senses";
import type { Nav } from "./nav";
import type { PlayerInput } from "./world";
import { eyeOf } from "./player";

export const GUARD = {
  /** Il réfléchit cinq fois par seconde, chacun son tour (s) */
  think: 0.2,
  /** La jauge : à partir de là il va voir, puis il est sûr */
  ...{ odd: 0.35, sure: 1 },
  /** Elle redescend (par seconde) : tranquille, puis quand il se méfie */
  ...{ calms: 0.3, broods: 0.12 },
  /** Elle monte plus vite quand il cherche, et après une alerte */
  ...{ keen: 1.5, wary: 1.4 },
  /** Son pas, de 0 à 1 : en ronde, quand il va voir, quand il fouille, quand il court */
  ...{ stroll: 0.34, stalk: 0.42, hunt: 0.62, rush: 0.95 },
  /** Il s'arrête à chaque bout de sa ronde ; moins longtemps s'il se méfie (s) */
  ...{ stop: 2.6, brisk: 1.2 },
  /** Surpris, il regarde d'abord ; sur place, il cherche des yeux (s) */
  ...{ stare: 0.8, peer: 2.4, glance: 0.9 },
  /** Il ne va pas voir plus longtemps, et il fouille autant (s) */
  ...{ errand: 16, search: 26 },
  /** Rien de nouveau depuis : il cesse de fouiller, ou il oublie son doute (s) */
  ...{ quiet: 8, forgets: 30 },
  /** Avant que son appel parte, et sans vous voir avant de redescendre (s) */
  ...{ radio: 1.6, lose: 7 },
  /** Il vous croit encore là où il vous a vu, le temps de cligner des yeux (s) */
  blink: 0.5,
  /** Il parle à un collègue jusque-là (m) */
  talk: 8,
  /** Il voit un collègue à terre, ou une porte qui a bougé (m) */
  ...{ body: 14, door: 9 },
  /** Rayons pour regarder son cône */
  rays: 51,
  /** Il tourne la tête (rad/s), et de combien il la balance en regardant autour (rad) */
  ...{ turn: 3.2, sweep: 0.95 },
  /** Absorbé par ce qu'il fait, il ne la bouge presque pas (rad) */
  rapt: 0.2,
} as const;

/** Tranquille, intrigué, en recherche, en alerte */
export type Mood = "calm" | "curious" | "search" | "alert";

interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Un arrêt ; `yaw` : à son poste, il regarde toujours par là (rad) */
export interface Stop extends Place {
  readonly yaw?: number;
  /** Il s'y attarde plus que d'habitude (s) */
  readonly wait?: number;
  /** Absorbé (ses clés, l'eau des bains) : il ne regarde pas autour de lui */
  readonly rapt?: boolean;
}

/** Une ronde : ses arrêts, qu'il refait en boucle */
export type Round = readonly Stop[];

export interface Guard {
  readonly fighter: Fighter;
  readonly round: Round;
  /** L'arrêt où il va */
  leg: number;
  mood: Mood;
  /** Depuis quand (s) */
  since: number;
  /** De 0, il n'a rien vu, à 1, il est sûr */
  gauge: number;
  /** Ce qu'elle gagne par seconde en ce moment ; 0 : il ne vous voit pas */
  rate: number;
  /** Depuis qu'il vous a vu (s) */
  unseen: number;
  /** Il a vu quelque chose de net, ou ce n'est pas la première fois */
  stirred: boolean;
  /** Il y a déjà eu une alerte : jusqu'à la fin, il se méfie */
  wary: boolean;
  /** Avant que son appel parte (s) ; négatif : c'est fait */
  radio: number;
  /** Assommé, encore ce temps (s) ; un collègue l'a trouvé */
  nap: number;
  found: boolean;
  /** Il porte un casque : la première balle dans la tête ne fait que l'emporter */
  helmet: boolean;
  readonly belief: Belief;
  /** Où porte son regard, d'un bord à l'autre du cône (senses.ts) */
  readonly cone: Float32Array;
  /** Où il va ; nul : il ne va nulle part */
  goal: Place | null;
  /** Arrêté, il regarde autour de ce côté (rad), encore un moment (s) */
  facing: number;
  linger: number;
  /** De combien il balance la tête, arrêté (rad) */
  sweep: number;
  /** Il est allé voir sur place */
  checked: boolean;
  think: number;
  /** Ses jambes : il suit ses chemins comme un bot */
  readonly walk: Brain;
}

export function createGuard(
  fighter: Fighter,
  round: Round,
  belief: Belief,
  rng: Rng,
  at: number,
): Guard {
  return {
    ...{ fighter, round, belief, leg: 0 },
    ...{ mood: "calm", since: 0, gauge: 0, rate: 0, unseen: Infinity },
    ...{ stirred: false, wary: false, radio: -1, nap: 0, found: false },
    ...{ helmet: false, cone: new Float32Array(GUARD.rays) },
    ...{ goal: null, facing: fighter.body.yaw, linger: 0 },
    ...{ checked: false, sweep: GUARD.sweep },
    // (chacun son tour)
    think: (at * 0.07) % GUARD.think,
    walk: createBrain(rng),
  };
}

export function resetGuard(guard: Guard): void {
  guard.belief.forget();
  resetBrain(guard.walk);
  Object.assign(guard, {
    ...{ leg: 0, mood: "calm", since: 0, gauge: 0, rate: 0 },
    ...{ unseen: Infinity, stirred: false, wary: false, radio: -1 },
    ...{ goal: null, facing: guard.fighter.body.yaw, linger: 0 },
    ...{ checked: false, nap: 0, found: false, sweep: GUARD.sweep },
  });
}

export function setMood(guard: Guard, mood: Mood): void {
  guard.mood = mood;
  guard.since = 0;
  guard.goal = null;
  guard.linger = 0;
  guard.sweep = GUARD.sweep;
  guard.checked = false;
  guard.walk.path.length = 0;
  if (mood === "calm") {
    guard.gauge = 0;
    guard.belief.forget();
  }
}

const eye = { x: 0, y: 0, z: 0, yaw: 0 };

/** Il ouvre les yeux : ce que gagne sa jauge, et ce qu'il peut éliminer */
export function watch(guard: Guard, prey: Fighter | null, sights: Sights) {
  const { fighter, belief, cone, mood } = guard;
  const { body } = fighter;
  eyeOf(body, eye);
  eye.yaw = body.yaw;
  fan(eye, body.y, sights, cone);
  guard.rate = prey?.alive ? sightOf(eye, prey.body, sights) : 0;
  if (guard.rate === 0) {
    belief.clear(body, cone);
  } else if (mood === "alert" || guard.gauge >= GUARD.odd) {
    belief.see(prey!.body);
  }
}

/** La jauge, à chaque pas */
export function fill(guard: Guard, dt: number): void {
  const { mood, rate, wary } = guard;
  guard.since += dt;
  guard.unseen = rate > 0 ? 0 : guard.unseen + dt;
  const { calms, broods, keen } = GUARD;
  const boost = (wary ? GUARD.wary : 1) * (mood === "search" ? keen : 1);
  const change = rate > 0 ? rate * boost : mood === "calm" ? -calms : -broods;
  guard.gauge = Math.min(1, Math.max(0, guard.gauge + change * dt));
}

const placeOf = (cell: number, nav: Nav): Place | null =>
  cell < 0 ? null : { x: nav.x(cell), y: nav.height(cell), z: nav.z(cell) };

/** Là où il croit que vous êtes : la silhouette ; nul s'il ne pense pas à vous */
export const suspect = ({ belief }: Guard, nav: Nav): Place | null =>
  placeOf(belief.peak(), nav);

/** Il vient de voir ou d'entendre quelque chose : il va là, plutôt */
function redirect(guard: Guard, nav: Nav): void {
  const { belief, goal, walk } = guard;
  const next = belief.known && belief.age < 0.3 ? suspect(guard, nav) : null;
  if (
    next &&
    (!goal ||
      Math.hypot(next.x - goal.x, next.z - goal.z) > 1 ||
      next.y !== goal.y)
  ) {
    guard.goal = next;
    guard.checked = false;
    guard.linger = 0;
    walk.path.length = 0;
  }
}

const yawTo = ({ x, z }: Place, to: Place) => Math.atan2(x - to.x, z - to.z);

function turn(guard: Guard, yaw: number, dt: number, out: PlayerInput): void {
  const { body } = guard.fighter;
  const most = GUARD.turn * dt;
  const left = wrap(yaw - body.yaw);
  out.yaw = body.yaw + Math.min(most, Math.max(-most, left));
}

/** Il regarde autour de lui, d'un côté puis de l'autre */
function look(guard: Guard, dt: number, out: PlayerInput): void {
  const { since, facing, sweep } = guard;
  turn(guard, facing + Math.sin(since * 1.7) * sweep, dt, out);
}

/** Vrai quand il y est, ou qu'il ne peut pas y aller */
function walkTo(
  guard: Guard,
  goal: Place,
  pace: number,
  around: Pick<Sights, "blocks"> & { readonly nav: Nav },
  dt: number,
  out: PlayerInput,
): boolean {
  const { fighter, walk } = guard;
  const { body } = fighter;
  const { nav } = around;
  if (walk.at >= walk.path.length) {
    const gap = Math.hypot(goal.x - body.x, goal.z - body.z);
    if (gap < 0.7 || !nav.path(body, goal, walk.path)) {
      return true;
    }
    walk.at = Math.min(1, walk.path.length - 1);
    // (il se met en route : le temps de voir s'il avance)
    Object.assign(walk, { markFor: 1, markX: body.x, markZ: body.z });
  }
  follow(fighter, walk, around, dt, out, pace);
  return false;
}

/** Ce qu'il fait de ses pieds et de son regard, tant qu'il ne tire pas */
export function driveGuard(
  guard: Guard,
  around: Sights & {
    readonly nav: Nav;
    /** Où vont les autres : ils se partagent les endroits */
    readonly busy: readonly Place[];
    readonly doors: Parameters<typeof facesDoor>[0];
  },
  dt: number,
  out: PlayerInput,
): void {
  const { mood, round, belief, wary } = guard;
  const { body } = guard.fighter;
  const { nav } = around;
  const go = (goal: Place, pace: number) =>
    walkTo(guard, goal, pace, around, dt, out);
  if (mood !== "calm") {
    redirect(guard, nav);
  }
  if (mood === "alert" && guard.radio > 0) {
    // (il appelle, sans vous quitter des yeux)
    if (guard.goal) {
      turn(guard, yawTo(body, guard.goal), dt, out);
    }
  } else if (guard.linger > 0) {
    guard.linger -= dt;
    look(guard, dt, out);
  } else if (mood === "calm") {
    const stop = round[guard.leg]!;
    if (go(stop, GUARD.stroll)) {
      guard.leg = (guard.leg + 1) % round.length;
      guard.linger = wary ? GUARD.brisk : (stop.wait ?? GUARD.stop);
      guard.facing = stop.yaw ?? body.yaw;
      // (après une alerte, plus rien ne l'absorbe)
      guard.sweep = stop.rapt && !wary ? GUARD.rapt : GUARD.sweep;
    }
  } else if (mood === "curious") {
    if (guard.goal && guard.since < GUARD.stare) {
      turn(guard, yawTo(body, guard.goal), dt, out);
    } else if (!guard.checked && (!guard.goal || go(guard.goal, GUARD.stalk))) {
      guard.checked = true;
      guard.linger = GUARD.peer;
      guard.facing = body.yaw;
    }
  } else {
    const { goal } = guard;
    // (il voit d'ici qu'il n'y a personne)
    const stale =
      goal !== null && belief.at(nav.near(goal.x, goal.y, goal.z)) < 0.2;
    if (!goal || stale) {
      guard.goal = placeOf(belief.likeliest(body, around.busy), nav);
      guard.walk.path.length = 0;
    }
    if (!guard.goal) {
      look(guard, dt, out);
    } else if (go(guard.goal, mood === "alert" ? GUARD.rush : GUARD.hunt)) {
      const { x, z } = guard.goal;
      // (derrière une grille : il attend un peu avant de chercher un autre chemin)
      const cut = Math.hypot(x - body.x, z - body.z) > 1.5;
      guard.goal = null;
      guard.linger = mood === "alert" && !cut ? 0 : GUARD.glance;
      guard.facing = body.yaw;
    }
  }
  const [x, z] = [
    -out.moveY * Math.sin(out.yaw),
    -out.moveY * Math.cos(out.yaw),
  ];
  out.use ||= facesDoor(around.doors, body, { x, z });
}
