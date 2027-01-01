import { ARMS } from "./armory";
import { equip, owned } from "./arsenal";
import { BODY, moveBody } from "./collide";
import { block } from "./doors";
import { STEP } from "./fixed-loop";
import { holdBack } from "./glass";
import type { Player } from "./player";
import { castRay } from "./ray";
import type { Block, Room, Spot } from "./room";
import { type Fighter, revive } from "./fighter";
import { GUARD, type Guard, setMood } from "./guard";
import { wrap } from "./senses";
import type { Nav } from "./nav";
import type { WatchPlan } from "./watch";
import {
  type Lens,
  type LensEvent,
  type LensSpot,
  createLens,
  resetLens,
} from "./watchers";
import { CAN, type WeaponDef, createWeapon } from "./weapon";
import type { Zone } from "./zones";
import type { World, WorldEvent } from "./world";

export const STEALTH = {
  /** On part de là, et l'on en perd */
  points: 1000,
  // (assommer ou tuer ne coûte rien : seul compte d'être repéré)
  ...{ alarm: 400, search: 100, lens: 100 },
  /** Le temps ne coûte rien jusque-là (s), puis tant de points par tranche (s) */
  ...{ calm: 240, slice: 10, late: 10 },
  /** Un garde assommé dort (s) ; moins longtemps si on le trouve */
  ...{ nap: 45, shaken: 5 },
  /** On l'assomme d'aussi près (m), dans son dos, et en le regardant (rad) */
  ...{ reach: 1.5, back: 1.4, face: 0.9 },
  /** De plus loin (m), on bondit sur lui (s), et l'on s'arrête à cette distance (m) */
  ...{ leap: 3.5, bound: 0.28, apart: 0.9 },
  /** Ce qu'on ramasse, et ce qu'on porte au plus */
  ...{ grab: 1, cans: 2 },
  /** Un garde frappe aussi fort qu'un joueur, le double d'un bot : l'alerte tue */
  force: 1,
  /** Le coffre est à portée de main (m) */
  safe: 1.5,
  /** Plus haut ou plus bas : un autre étage (m) */
  floor: 1.6,
} as const;

/** Trouvé en route : trois balles, et rien pour le recharger */
export const HUSH: WeaponDef = {
  ...{ ...ARMS.silenced, magazine: 3, spare: 0 },
  ...{ hush: true, back: Infinity },
};

interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Un passage fermé pendant le défi, d'un bord à l'autre ; `y` : le sol */
export interface Shut {
  /** Un rideau de fer, une grille qui laisse voir, ou une porte à cadenas */
  readonly kind: "curtain" | "grille" | "door";
  readonly from: readonly [x: number, z: number];
  readonly to: readonly [x: number, z: number];
  readonly y: number;
}

/** Un bout du trajet : son nom, la boîte où il se trouve, et par où continuer */
export interface Stage {
  readonly name: string;
  readonly min: Block["min"];
  readonly max: Block["max"];
  readonly next: Place;
}

/** L'infiltration : aller du départ au coffre sans se faire voir */
export interface StealthPlan {
  readonly kind: "stealth";
  readonly start: Spot;
  readonly goal: Place;
  readonly shuts: readonly Shut[];
  /** Les canettes à ramasser */
  readonly cans: readonly Place[];
  /** Le pistolet silencieux */
  readonly gun?: Place;
  readonly stages: readonly Stage[];
  readonly watch: WatchPlan;
  readonly lenses?: readonly LensSpot[];
}

/** Ce qui compte dans le score et le titre */
export interface Tally {
  /** Les alertes générales, et ceux qui sont partis vous chercher d'eux-mêmes */
  alarms: number;
  searches: number;
  /** Les caméras passées au rouge */
  lenses: number;
  knocks: number;
  kills: number;
  /** Combien de fois un garde s'est douté de quelque chose */
  doubts: number;
  /** Ceux qui ont dormi, au moins une fois */
  readonly slept: Set<number>;
}

export interface Can extends Place {
  taken: boolean;
}

export interface Stealth {
  readonly plan: StealthPlan;
  readonly cans: readonly Can[];
  readonly lenses: readonly Lens[];
  readonly run: Tally;
  /** L'alerte est donnée, et pas encore retombée */
  alarm: boolean;
  /** Où l'on en est du trajet */
  stage: number;
  /** Ce qui a intrigué le dernier garde */
  why: "heard" | "seen" | "door" | "woke";
  /** Le bond en cours, et ce qu'il en reste (s) */
  lunge: { readonly guard: Guard; left: number } | null;
}

export type StealthEvent =
  /** Un garde s'endort, ou se réveille */
  | { type: "knock"; who: Fighter; by: Fighter }
  | { type: "wake"; who: Fighter }
  /** Une balle emporte son casque */
  | { type: "helmet"; who: Fighter; by: Fighter }
  | { type: "can"; at: number }
  | LensEvent;

type Emit = (event: WorldEvent) => void;

/** La moitié de l'épaisseur d'une fermeture, et sa hauteur au plus (m) */
const THICK = 0.09;
const TALL = 3;

/** La carte du défi : fermée, et chacun y garde ses chemins, même coupé des autres */
export function closed(room: Room, plan: StealthPlan): Room {
  const posts = [plan.start, ...plan.watch.rounds.flat()];
  return {
    ...room,
    blocks: [...room.blocks, ...shutBlocks(plan.shuts, room.blocks)],
    home: (x, y, z) =>
      posts.some(
        (one) =>
          Math.abs(one.y - y) < 0.4 && Math.hypot(one.x - x, one.z - z) < 1,
      ),
    apart: true,
  };
}

/** Les fermetures montent jusqu'au linteau, ou assez haut pour ne pas les passer */
export const shutBlocks = (
  shuts: readonly Shut[],
  blocks: readonly Block[],
): Block[] =>
  shuts.map(({ kind, from, to, y }) => {
    const [x, z] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    const up = { x, y: y + 0.3, z, dx: 0, dy: 1, dz: 0 };
    const top = castRay(up, blocks, [], TALL - 0.3)?.y ?? y + TALL;
    const along = Math.abs(to[0] - from[0]) > Math.abs(to[1] - from[1]);
    const [w, d] = along ? [0, THICK] : [THICK, 0];
    return {
      ...{ look: "wall", hidden: true },
      ...(kind === "grille" ? { edge: "fence" as const } : {}),
      min: [Math.min(from[0], to[0]) - w, y, Math.min(from[1], to[1]) - d],
      max: [Math.max(from[0], to[0]) + w, top, Math.max(from[1], to[1]) + d],
    };
  });

const fresh = (): Tally => ({
  ...{ alarms: 0, searches: 0, lenses: 0, knocks: 0, kills: 0, doubts: 0 },
  slept: new Set(),
});

export function createStealth(
  plan: StealthPlan,
  nav: Nav,
  guards: readonly Fighter[] = [],
): Stealth {
  for (const guard of guards) {
    guard.strength = STEALTH.force;
  }
  const cans = plan.cans.map(({ x, y, z }) => {
    const cell = nav.near(x, y, z);
    // (là où l'on peut marcher : pas dans un mur)
    return cell < 0
      ? { x, y, z, taken: false }
      : {
          ...{ x: nav.x(cell), z: nav.z(cell) },
          y: nav.height(cell),
          taken: false,
        };
  });
  return {
    ...{ plan, cans, lenses: (plan.lenses ?? []).map(createLens) },
    ...{ run: fresh(), alarm: false, stage: 0, why: "heard", lunge: null },
  };
}

/** Une canette en poche au départ, pour apprendre à la lancer */
export function resetStealth({ stealth, me }: World): void {
  if (!stealth) {
    return;
  }
  const { run } = stealth;
  run.slept.clear();
  Object.assign(run, { ...fresh(), slept: run.slept });
  stealth.cans.forEach((can) => (can.taken = false));
  stealth.lenses.forEach(resetLens);
  stealth.alarm = false;
  stealth.lunge = null;
  stealth.stage = 0;
  // (une poche vide : les canettes se ramassent)
  me.bag = [{ ...createWeapon(CAN), ammo: 0, spare: 0 }];
}

/** Ce que coûte le temps passé (s) */
export const lateOf = (played: number): number =>
  Math.max(0, Math.ceil((played - STEALTH.calm) / STEALTH.slice)) *
  STEALTH.late;

export const scoreOf = (
  { alarms, searches, lenses }: Tally,
  played: number,
): number =>
  Math.max(
    0,
    STEALTH.points -
      alarms * STEALTH.alarm -
      searches * STEALTH.search -
      lenses * STEALTH.lens -
      lateOf(played),
  );

export type Title = "ghost" | "sandman" | "truck";

/** Le titre que mérite cette partie ; nul : rien de spécial */
export function titleOf(
  { doubts, alarms, slept }: Tally,
  guards: number,
): Title | null {
  return doubts === 0
    ? "ghost"
    : alarms >= 3
      ? "truck"
      : slept.size >= guards
        ? "sandman"
        : null;
}

/** Il avance d'un trait vers ce garde, sans traverser ce qui arrête un corps */
function rush(
  { room, panes, doors }: World,
  body: Player,
  { fighter }: Guard,
  time: number,
  dt: number,
): void {
  const [dx, dz] = [fighter.body.x - body.x, fighter.body.z - body.z];
  const gap = Math.hypot(dx, dz);
  const pace = Math.max(0, gap - STEALTH.apart) / Math.max(time, dt);
  // (retenu par un mur, il ne rattrape pas son retard : il le traverserait)
  const speed = Math.min(pace, STEALTH.leap / STEALTH.bound) / gap;
  Object.assign(body, { vx: dx * speed, vz: dz * speed });
  moveBody(body, room.blocks, dt);
  holdBack(panes, body);
  block(doors, body);
  // (à l'arrêt, ses pas ne s'entendent pas)
  body.vx = body.vz = 0;
}

/** D'un bond, arriverait-il jusqu'à lui ? */
function reachable(world: World, guard: Guard): boolean {
  const ghost = { ...world.me.body };
  const { body } = guard.fighter;
  for (let left: number = STEALTH.bound; left > 1e-6; left -= STEP) {
    rush(world, ghost, guard, left, STEP);
  }
  return (
    Math.hypot(body.x - ghost.x, body.z - ghost.z) < STEALTH.apart + 0.2 &&
    Math.abs(body.y - ghost.y) < BODY.stride
  );
}

/** Le garde qu'on peut assommer d'ici ; nul : aucun */
export function preyOf(world: World): Guard | null {
  const { stealth, watch, me } = world;
  if (!stealth || !watch || !me.alive || stealth.lunge) {
    return null;
  }
  const { body } = me;
  const ready = watch.guards.find((guard) => {
    const { fighter, mood, radio } = guard;
    const { x, y, z, yaw } = fighter.body;
    const [dx, dz] = [body.x - x, body.z - z];
    // (vers lui, puis de son regard à moi)
    const to = Math.atan2(dx, dz);
    const from = Math.atan2(-dx, -dz);
    const gap = Math.hypot(dx, dz);
    return (
      fighter.alive &&
      // (il se bat : trop tard)
      !(mood === "alert" && radio <= 0) &&
      gap <= STEALTH.leap &&
      Math.abs(y - body.y) < STEALTH.floor / 2 &&
      Math.abs(wrap(to - body.yaw)) < STEALTH.face &&
      Math.abs(wrap(from - yaw)) > Math.PI - STEALTH.back &&
      (gap <= STEALTH.reach || reachable(world, guard))
    );
  });
  return ready ?? null;
}

/** Il assomme celui qu'il a devant lui, ou bondit dessus ; faux s'il n'y a personne */
export function knock(world: World, by: Fighter, emit: Emit): boolean {
  const guard = by === world.me ? preyOf(world) : null;
  if (!guard) {
    return false;
  }
  const { body } = guard.fighter;
  if (Math.hypot(body.x - by.body.x, body.z - by.body.z) > STEALTH.reach) {
    world.stealth!.lunge = { guard, left: STEALTH.bound };
  } else {
    fell(world, guard, by, emit);
  }
  return true;
}

/** Il bondit : d'ici là, il ne fait rien d'autre, et le coup part à l'arrivée */
export function stepLunge(world: World, dt: number, emit: Emit): void {
  const { stealth, me } = world;
  const lunge = stealth?.lunge;
  if (!lunge) {
    return;
  }
  const { guard } = lunge;
  const { body } = guard.fighter;
  if (!me.alive || !guard.fighter.alive) {
    stealth.lunge = null;
    return;
  }
  rush(world, me.body, guard, lunge.left, dt);
  lunge.left -= dt;
  if (lunge.left > 1e-6) {
    return;
  }
  stealth.lunge = null;
  if (Math.hypot(body.x - me.body.x, body.z - me.body.z) <= STEALTH.reach) {
    fell(world, guard, me, emit);
  }
}

/** Un coup de poing l'endort ; faux si ce n'est pas un garde */
export function drowse(
  world: World,
  who: Fighter,
  by: Fighter,
  emit: Emit,
): boolean {
  const guard = world.stealth
    ? world.watch?.guards.find(({ fighter }) => fighter === who)
    : null;
  if (guard) {
    fell(world, guard, by, emit);
  }
  return !!guard;
}

/** Il s'effondre, et dort */
function fell(world: World, guard: Guard, by: Fighter, emit: Emit): void {
  const { fighter } = guard;
  const { run } = world.stealth!;
  guard.nap = STEALTH.nap;
  guard.found = false;
  setMood(guard, "calm");
  Object.assign(guard, { radio: -1, rate: 0, unseen: Infinity });
  Object.assign(fighter, { alive: false, asleep: true, since: 0 });
  Object.assign(fighter, { fatal: "head", gag: null });
  fighter.weapon.drawn = 0;
  fighter.body.vx = fighter.body.vz = 0;
  run.knocks++;
  run.slept.add(fighter.id);
  emit({ type: "knock", who: fighter, by });
}

/** Les canettes qu'il a, en main comprise */
export function pocketOf(who: Fighter): number {
  const can = owned(who, CAN);
  return can ? can.ammo + can.spare : 0;
}

/** Sort une canette, ou la range ; faux s'il n'en a pas */
export function juggle(who: Fighter): boolean {
  const { weapon, bag } = who;
  if (weapon.def === CAN) {
    return equip(who, bag.at(-1)?.def);
  }
  const can = owned(who, CAN);
  if (!can || pocketOf(who) === 0) {
    return false;
  }
  if (can.ammo === 0) {
    can.ammo = 1;
    can.spare--;
  }
  return equip(who, CAN);
}

/** Ce que fait à ce garde une balle étouffée, ou un poing ; nul : rien de spécial */
export function pierce(
  { stealth, watch, me }: World,
  who: Fighter,
  by: Fighter,
  zone: Zone,
): "helmet" | "kill" | "sleep" | null {
  const { hush, stuns } = me.weapon.def;
  const hit = stealth && by === me && (hush || stuns) && zone === "head";
  const guard = hit && watch?.guards.find(({ fighter }) => fighter === who);
  if (!guard) {
    return null;
  }
  const kind = guard.helmet ? "helmet" : stuns ? "sleep" : "kill";
  guard.helmet = false;
  return kind;
}

/** Ce qu'il retient de ce que font les gardes */
export function hearStealth(
  { stealth, watch }: World,
  event: WorldEvent,
): void {
  if (!stealth) {
    return;
  }
  const { run } = stealth;
  if (event.type === "radio") {
    // (deux appels en même temps ne font qu'une alerte)
    run.alarms += stealth.alarm ? 0 : 1;
    stealth.alarm = true;
  } else if (event.type === "mood" && event.mood !== "calm") {
    run.doubts++;
    // (ni ceux qu'un collègue appelle, ni une alerte qui retombe)
    const alone = event.from !== "alert" && !event.asked;
    run.searches += event.mood === "search" && alone ? 1 : 0;
    if (event.mood === "curious") {
      const gauge = watch?.guards.find((g) => g.fighter === event.who)?.gauge;
      stealth.why = event.door
        ? "door"
        : (gauge ?? 0) >= GUARD.odd
          ? "seen"
          : "heard";
    }
  } else if (event.type === "hurt" && event.dead) {
    const guard = watch?.guards.find(({ fighter }) => fighter === event.who);
    if (guard) {
      run.kills++;
      setMood(guard, "calm");
      Object.assign(guard, { radio: -1, rate: 0, nap: 0, found: false });
      guard.fighter.stays = true;
    }
  } else if (event.type === "lens") {
    run.lenses += event.now === "red" ? 1 : 0;
  } else if (event.type === "wake") {
    stealth.why = "woke";
  }
}

const within = ({ x, y, z }: Place, { min, max }: Stage): boolean =>
  [x, y, z].every((v, k) => v >= min[k]! && v <= max[k]!);

/** Ceux qui dorment, ce qu'on ramasse, et où l'on en est ; vrai au coffre */
export function stepStealth(world: World, dt: number, emit: Emit): boolean {
  const { stealth, watch, me } = world;
  if (!stealth || !watch) {
    return false;
  }
  for (const guard of watch.guards) {
    const { fighter } = guard;
    if (guard.nap > 0 && (guard.nap -= dt) <= 0) {
      const { x, y, z, yaw } = fighter.body;
      guard.nap = 0;
      revive(fighter, { x, y, z, yaw });
      fighter.safe = 0;
      // (il sait qu'il y a quelqu'un, mais pas où)
      setMood(guard, "curious");
      guard.wary = guard.stirred = true;
      const [from, mood] = ["calm", "curious"] as const;
      emit({ type: "mood", who: fighter, mood, from });
      emit({ type: "wake", who: fighter });
    }
  }
  stealth.alarm &&= watch.guards.some(
    ({ mood, fighter }) => fighter.alive && mood === "alert",
  );
  if (!me.alive) {
    return false;
  }
  const { body } = me;
  const weapon = owned(me, CAN);
  stealth.cans.forEach((can, at) => {
    const near = Math.hypot(can.x - body.x, can.z - body.z) < STEALTH.grab;
    const level = Math.abs(can.y - body.y) < STEALTH.floor / 2;
    if (can.taken || !near || !level || !weapon) {
      return;
    }
    if (weapon.ammo + weapon.spare < STEALTH.cans) {
      can.taken = true;
      weapon.spare++;
      emit({ type: "can", at });
    }
  });
  const { stages, goal } = stealth.plan;
  const here = stages.findIndex((stage) => within(body, stage));
  stealth.stage = here < 0 ? stealth.stage : here;
  return (
    Math.hypot(goal.x - body.x, goal.z - body.z) < STEALTH.safe &&
    Math.abs(goal.y - body.y) < STEALTH.floor / 2
  );
}
