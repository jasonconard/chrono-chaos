import { Belief, Ways } from "./belief";
import {
  GUARD,
  type Guard,
  type Mood,
  type Round,
  createGuard,
  fill,
  resetGuard,
  setMood,
  watch as look,
} from "./guard";
import type { Fighter } from "./fighter";
import type { Nav } from "./nav";
import { createRng } from "./rng";
import type { Block } from "./room";
import { type Ground, type Noise, heard, stepReach } from "./senses";
import type { World, WorldEvent } from "./world";

/** Ce qui s'entend, et d'où (m) */
export const NOISES = {
  ...{ door: 7, smash: 10, thrown: 10, bell: 14, landing: 8, splash: 8 },
  shot: 45,
  /** Plus bas, une chute ne s'entend pas plus qu'un pas (m/s) */
  heavy: 5,
} as const;

/** Une porte qui joue son air dès qu'on entre ou qu'on sort de là */
export interface Bell {
  readonly min: Block["min"];
  readonly max: Block["max"];
  readonly at: { readonly x: number; readonly z: number };
}

export interface WatchPlan {
  /** Une par garde, dans l'ordre des bots */
  readonly rounds: readonly Round[];
  readonly grounds?: readonly Ground[];
  readonly bells?: readonly Bell[];
}

/** Les gardes d'une partie, et ce qu'ils viennent d'entendre */
export interface Watch {
  readonly plan: WatchPlan;
  readonly guards: readonly Guard[];
  readonly noises: Noise[];
  /** D'où l'on entend les pas du joueur en ce moment (m) */
  loud: number;
  /** Avant le prochain pas à entendre (s) */
  beat: number;
  /** Les portes à musique qu'il a passées */
  readonly inside: boolean[];
}

export type WatchEvent =
  /** Un garde change d'humeur */
  | { type: "mood"; who: Fighter; mood: Mood }
  /** Son appel part : tous sont au courant */
  | { type: "radio"; by: Fighter };

/** On entend un pas après l'autre (s) */
const BEAT = 0.2;

type Emit = (event: WorldEvent) => void;

/** Un corps à cet endroit, tourné vers la suite de sa ronde */
function post({ body }: Fighter, [first, next = first]: Round): void {
  const { x, y, z } = first!;
  Object.assign(body, { x, y, z, vx: 0, vz: 0 });
  body.yaw = next === first ? body.yaw : Math.atan2(x - next!.x, z - next!.z);
}

export function createWatch(
  plan: WatchPlan | undefined,
  fighters: readonly Fighter[],
  nav: () => Nav,
): Watch | null {
  if (!plan) {
    return null;
  }
  const ways = new Ways(nav());
  const bots = fighters.filter(({ human }) => !human);
  const guards = plan.rounds.slice(0, bots.length).map((round, i) => {
    post(bots[i]!, round);
    return createGuard(
      ...([bots[i]!, round, new Belief(ways), createRng(77 + i), i] as const),
    );
  });
  return { plan, guards, noises: [], loud: 0, beat: 0, inside: [] };
}

export function resetWatch({ watch }: World): void {
  if (!watch) {
    return;
  }
  watch.noises.length = watch.inside.length = 0;
  watch.loud = watch.beat = 0;
  for (const guard of watch.guards) {
    post(guard.fighter, guard.round);
    resetGuard(guard);
  }
}

/** Un bruit du joueur. Ceux des gardes n'étonnent pas leurs collègues. */
export function hearWatch({ watch, me }: World, event: WorldEvent): void {
  if (!watch) {
    return;
  }
  const make = (
    { x, y, z }: { x: number; y: number; z: number },
    reach: number,
  ) => void watch.noises.push({ x, y, z, reach });
  switch (event.type) {
    case "door":
      return event.by === me ? make(me.body, NOISES.door) : undefined;
    case "splash":
      return event.who === me ? make(me.body, NOISES.splash) : undefined;
    case "shot":
      return event.by === me && !me.weapon.def.melee
        ? make(me.body, NOISES.shot)
        : undefined;
    case "strike":
      return event.by === me ? make(event.hit, NOISES.thrown) : undefined;
  }
}

function listen(world: World, watch: Watch, dt: number): void {
  const { body, alive } = world.me;
  const { grounds, bells = [] } = watch.plan;
  watch.loud = alive ? stepReach(body, grounds) : 0;
  const { x, y, z } = body;
  const thud = alive && body.fell > NOISES.heavy;
  watch.beat -= dt;
  if (thud || (watch.loud > 0 && watch.beat <= 0)) {
    const reach = Math.max(watch.loud, thud ? NOISES.landing : 0);
    watch.noises.push({ x, y, z, reach });
    watch.beat = BEAT;
  }
  bells.forEach(({ min, max, at }, i) => {
    const here =
      x > min[0] &&
      x < max[0] &&
      y > min[1] &&
      y < max[1] &&
      z > min[2] &&
      z < max[2];
    if (watch.inside[i] !== undefined && watch.inside[i] !== here) {
      // (à l'étage de celui qui passe, même accrochée en haut)
      watch.noises.push({ x: at.x, y, z: at.z, reach: NOISES.bell });
    }
    watch.inside[i] = here;
  });
}

/** Le bruit le plus net pour lui, et à quel point il se trompe d'endroit */
function hear(guard: Guard, noises: readonly Noise[]): boolean {
  let most = 0;
  let clear: Noise | null = null;
  for (const noise of noises) {
    const near = heard(noise, guard.fighter.body);
    if (near > most) {
      [most, clear] = [near, noise];
    }
  }
  if (!clear) {
    return false;
  }
  const { x, z } = guard.fighter.body;
  guard.belief.hear(clear, 0.8 + 0.3 * Math.hypot(clear.x - x, clear.z - z));
  return true;
}

const change = (guard: Guard, mood: Mood, emit: Emit): void => {
  setMood(guard, mood);
  emit({ type: "mood", who: guard.fighter, mood });
};

/** Ses sens, puis ce qu'il en conclut. Les gardes ne connaissent rien d'autre de vous. */
export function stepWatch(world: World, dt: number, emit: Emit): void {
  const { watch, me, room, doors } = world;
  if (!watch) {
    return;
  }
  listen(world, watch, dt);
  const { guards, noises } = watch;
  const awake = guards.filter(({ fighter }) => fighter.alive);
  for (const guard of awake) {
    // (celui qu'il a sous les yeux, il n'a pas à l'écouter)
    const listens = guard.unseen > GUARD.blink;
    if (listens && hear(guard, noises) && guard.mood === "calm") {
      change(guard, "curious", emit);
    }
    fill(guard, dt);
    if ((guard.think -= dt) <= 0) {
      guard.think += GUARD.think;
      guard.belief.spread(GUARD.think);
      look(guard, me, { blocks: room.blocks, doors });
      talk(guard, awake, emit);
    }
    judge(guard, me, awake, dt, emit);
  }
  noises.length = 0;
}

/** Près d'un collègue, ou par radio en alerte, ils mettent en commun ce qu'ils savent */
function talk(guard: Guard, awake: readonly Guard[], emit: Emit): void {
  if (guard.mood === "calm" || !guard.belief.known) {
    return;
  }
  const { x, y, z } = guard.fighter.body;
  for (const other of awake) {
    const { body } = other.fighter;
    const near =
      Math.hypot(body.x - x, body.z - z) < GUARD.talk &&
      Math.abs(body.y - y) < 2;
    const both = guard.mood === "alert" && other.mood === "alert";
    const radio = both && guard.radio <= 0;
    if (other === guard || !(near || radio)) {
      continue;
    }
    // (il l'aide à fouiller)
    const asked = other.mood === "calm" && guard.mood === "search";
    if (asked || other.mood !== "calm") {
      other.belief.share(guard.belief);
    }
    if (asked) {
      change(other, "search", emit);
    }
  }
}

function judge(
  guard: Guard,
  me: Fighter,
  awake: readonly Guard[],
  dt: number,
  emit: Emit,
): void {
  const { mood, gauge, belief } = guard;
  if (mood === "alert") {
    const before = guard.radio;
    guard.radio -= dt;
    if (before > 0 && guard.radio <= 0) {
      emit({ type: "radio", by: guard.fighter });
      for (const other of awake) {
        if (other.mood !== "alert") {
          other.belief.forget();
          other.belief.share(belief);
          change(other, "alert", emit);
          other.radio = 0;
        }
        other.wary = true;
      }
    }
    const { lose } = GUARD;
    const lost = (one: Guard) => one.mood !== "alert" || one.unseen > lose;
    if (guard.since > lose && awake.every(lost)) {
      change(guard, "search", emit);
      guard.gauge = Math.min(gauge, GUARD.odd);
    }
    return;
  }
  if (gauge >= GUARD.sure) {
    change(guard, "alert", emit);
    guard.radio = GUARD.radio;
    guard.stirred = true;
    return;
  }
  if (mood === "calm") {
    guard.stirred &&= guard.since < GUARD.forgets;
    if (gauge >= GUARD.odd) {
      belief.see(me.body);
      change(guard, "curious", emit);
    }
  } else if (mood === "curious") {
    const done = guard.checked && guard.linger <= 0;
    if (done || guard.since > GUARD.errand) {
      // (une fois passe ; la deuxième, il fouille)
      const sure = guard.stirred || guard.wary;
      change(guard, sure && belief.known ? "search" : "calm", emit);
      guard.stirred = true;
    }
  } else {
    const { search, quiet } = GUARD;
    const over = guard.since > search && belief.age > quiet;
    if (over || (!belief.known && guard.since > quiet)) {
      change(guard, "calm", emit);
    }
  }
}

/** Le garde qui décide pour ce corps ; nul s'il se bat, sous vos yeux */
export function guardOf({ watch }: World, fighter: Fighter): Guard | null {
  const guard = watch?.guards.find((one) => one.fighter === fighter);
  return guard && !(guard.radio <= 0 && fights(guard)) ? guard : null;
}

const fights = ({ mood, unseen }: Guard) =>
  mood === "alert" && unseen < GUARD.blink;

/** Où vont les autres : pas deux au même endroit */
export const busyBut = ({ watch }: World, guard: Guard) =>
  watch!.guards.flatMap(({ goal, mood, fighter }) =>
    goal && fighter !== guard.fighter && mood !== "calm" ? [goal] : [],
  );
