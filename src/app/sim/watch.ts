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
  suspect,
  watch as look,
} from "./guard";
import { engineOf } from "./cars";
import type { Fighter } from "./fighter";
import type { Nav } from "./nav";
import { createRng } from "./rng";
import type { Block } from "./room";
import { type Player, eyeOf } from "./player";
import { type Ground, type Noise, heard, spots, stepReach } from "./senses";
import { STEALTH } from "./stealth";
import type { World, WorldEvent } from "./world";

/** Ce qui s'entend, et d'où (m) */
export const NOISES = {
  ...{ door: 7, smash: 10, thrown: 10, bell: 14, landing: 8, splash: 8 },
  ...{ shot: 45, hush: 6, wreck: 60 },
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
  /** Ceux qui portent un casque : leur rang dans les rondes */
  readonly helmets?: readonly number[];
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
  /** Les portes qu'il a laissées ouvertes, et que personne n'a remarquées */
  readonly ajar: Set<number>;
}

export type WatchEvent =
  /** Un garde change d'humeur */
  | {
      type: "mood";
      who: Fighter;
      mood: Mood;
      from: Mood;
      /** Un collègue lui a demandé de l'aide, ou une porte a bougé */
      asked?: boolean;
      door?: boolean;
    }
  /** Il trouve un collègue à terre */
  | { type: "found"; who: Fighter; by: Fighter }
  /** Son appel part : tous sont au courant */
  | { type: "radio"; by: Fighter };

/** On entend un pas après l'autre (s) */
const BEAT = 0.2;

type Emit = (event: WorldEvent) => void;

/** Un corps à cet endroit, tourné vers la suite de sa ronde */
function post(guard: Fighter, [first, next = first]: Round): void {
  const { body } = guard;
  const { x, y, z, yaw = body.yaw } = first!;
  Object.assign(body, { x, y, z, vx: 0, vz: 0 });
  body.yaw = next === first ? yaw : Math.atan2(x - next!.x, z - next!.z);
  // (personne ne l'attaque au départ : il ne clignote pas)
  guard.safe = 0;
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
    const guard = createGuard(
      ...([bots[i]!, round, new Belief(ways), createRng(77 + i), i] as const),
    );
    guard.helmet = plan.helmets?.includes(i) ?? false;
    // (du même côté : sans cela, en alerte, ils se tirent aussi dessus)
    bots[i]!.camp = 1;
    return guard;
  });
  return {
    plan,
    guards,
    noises: [],
    loud: 0,
    beat: 0,
    inside: [],
    ajar: new Set(),
  };
}

export function resetWatch({ watch }: World): void {
  if (!watch) {
    return;
  }
  watch.noises.length = watch.inside.length = 0;
  watch.loud = watch.beat = 0;
  watch.ajar.clear();
  watch.guards.forEach((guard, i) => {
    post(guard.fighter, guard.round);
    resetGuard(guard);
    guard.helmet = watch.plan.helmets?.includes(i) ?? false;
  });
}

/** Une balle l'a touché sans le tuer : il sait qu'on lui veut du mal, et d'où */
function startle(guard: Guard, from: Player, emit: Emit): void {
  if (guard.mood !== "alert") {
    change(guard, "alert", emit);
    guard.radio = GUARD.radio;
  }
  guard.stirred = true;
  guard.belief.hear(from, 1.5);
}

/** Un bruit du joueur. Ceux des gardes n'étonnent pas leurs collègues. */
export function hearWatch(
  { watch, me, cars }: World,
  event: WorldEvent,
  emit: Emit,
): void {
  if (!watch) {
    return;
  }
  const make = (
    { x, y, z }: { x: number; y: number; z: number },
    reach: number,
  ) => void watch.noises.push({ x, y, z, reach });
  switch (event.type) {
    case "door":
      if (event.by === me && event.open) {
        watch.ajar.add(event.at);
      } else {
        watch.ajar.delete(event.at);
      }
      return event.by === me ? make(me.body, NOISES.door) : undefined;
    case "splash":
      return event.who === me ? make(me.body, NOISES.splash) : undefined;
    case "shot":
      return event.by === me && !me.weapon.def.melee
        ? make(me.body, me.weapon.def.hush ? NOISES.hush : NOISES.shot)
        : undefined;
    case "hurt":
    case "helmet": {
      const guard = watch.guards.find(({ fighter }) => fighter === event.who);
      return guard?.fighter.alive && event.by === me
        ? startle(guard, me.body, emit)
        : undefined;
    }
    case "engine":
      // (une explosion s'entend de loin, et tout le monde vient voir)
      return event.state === "wreck"
        ? make(engineOf(cars[event.at]!.spot), NOISES.wreck)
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

const change = (
  guard: Guard,
  mood: Mood,
  emit: Emit,
  why: { readonly asked?: boolean; readonly door?: boolean } = {},
): void => {
  const from = guard.mood;
  setMood(guard, mood);
  emit({ type: "mood", who: guard.fighter, mood, from, ...why });
};

const eye = { x: 0, y: 0, z: 0, yaw: 0 };

/** Un collègue à terre : l'alerte. Une porte qui a bougé : il va voir. */
function notice(world: World, watch: Watch, guard: Guard, emit: Emit): void {
  const { room, doors } = world;
  const { body } = guard.fighter;
  const sights = { blocks: room.blocks, doors };
  eyeOf(body, eye);
  eye.yaw = body.yaw;
  for (const other of watch.guards) {
    const { x, y, z } = other.fighter.body;
    const lies = (other.nap > 0 || other.fighter.stays) && !other.found;
    if (lies && spots(eye, { x, y: y + 0.4, z }, GUARD.body, sights)) {
      other.found = true;
      // (il le secoue)
      other.nap = Math.min(other.nap, STEALTH.shaken);
      emit({ type: "found", who: other.fighter, by: guard.fighter });
      if (guard.mood !== "alert") {
        change(guard, "alert", emit);
        guard.radio = GUARD.radio;
        guard.stirred = true;
        guard.belief.hear({ x, y, z }, 6);
      }
    }
  }
  for (const at of watch.ajar) {
    const { x, y, z } = doors[at]!;
    if (spots(eye, { x, y: y + 1.2, z }, GUARD.door, sights)) {
      watch.ajar.delete(at);
      if (guard.mood === "calm") {
        change(guard, "curious", emit, { door: true });
      }
      guard.belief.hear({ x, y, z }, 2);
    }
  }
}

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
      notice(world, watch, guard, emit);
      talk(guard, awake, emit);
    }
    judge(guard, me, awake, dt, emit);
  }
  noises.length = 0;
}

/** Une caméra appelle : le garde le plus proche va voir là, sans donner l'alerte */
export function summon(world: World, place: Player, emit: Emit): void {
  const awake = (world.watch?.guards ?? []).filter(
    ({ fighter, mood }) => fighter.alive && mood !== "alert",
  );
  // (un étage compte comme un long détour)
  const far = ({ fighter: { body } }: Guard) =>
    Math.hypot(body.x - place.x, body.z - place.z) +
    Math.abs(body.y - place.y) * 4;
  const [first, ...rest] = awake;
  if (!first) {
    return;
  }
  const guard = rest.reduce((a, b) => (far(b) < far(a) ? b : a), first);
  if (guard.mood !== "search") {
    change(guard, "search", emit, { asked: true });
  }
  guard.stirred = true;
  guard.belief.hear(place, 1);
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
      change(other, "search", emit, { asked: true });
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

/** Un endroit où ils vous croient, et le plus inquiet de ceux qui le pensent */
export interface Ghost {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly mood: Mood;
}

const WORRY: readonly Mood[] = ["calm", "curious", "search", "alert"];
/** Deux gardes qui pensent au même coin n'en montrent qu'un (m) */
const SAME = 2.5;

/** Où ils vous croient, le plus inquiétant d'abord, dans `out` */
export function ghostsOf({ watch, nav }: World, out: Ghost[]): Ghost[] {
  out.length = 0;
  for (const guard of watch?.guards ?? []) {
    const { mood, fighter } = guard;
    const at = fighter.alive && mood !== "calm" ? suspect(guard, nav) : null;
    if (at) {
      out.push({ ...at, mood });
    }
  }
  out.sort((a, b) => WORRY.indexOf(b.mood) - WORRY.indexOf(a.mood));
  let kept = 0;
  for (const one of out) {
    const { x, y, z } = one;
    const known = out
      .slice(0, kept)
      .some(
        (other) =>
          Math.hypot(other.x - x, other.z - z) < SAME &&
          Math.abs(other.y - y) < 1,
      );
    if (!known) {
      out[kept++] = one;
    }
  }
  out.length = kept;
  return out;
}

/** Où vont les autres : pas deux au même endroit */
export const busyBut = ({ watch }: World, guard: Guard) =>
  watch!.guards.flatMap(({ goal, mood, fighter }) =>
    goal && fighter !== guard.fighter && mood !== "calm" ? [goal] : [],
  );
