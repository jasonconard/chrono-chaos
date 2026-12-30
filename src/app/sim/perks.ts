import { CASTS, type CastId, UNDEAD, type Undead, yokaiOf } from "./cast";
import type { Fighter } from "./fighter";
import type { Level } from "./level";
import { type GrudgeEvent, cracking, phaseOf, stepGrudge } from "./grudge";
import { neckOf, neckTo } from "./neck";
import { castRay } from "./ray";
import { shove } from "./shove";
import { NECK_TIMES, SINK, type Stunt, createStunt } from "./stunt";
import { MOVE, eyeOf } from "./player";
import { type WidowEvent, WEAVE, forget, stepWidow, stringOf } from "./widow";
import { World, WorldEvent, hurt } from "./world";
import type { Zone } from "./zones";

/**
 * L'atout d'un mort-vivant de la horde : foncer, hurler, cracher ou projeter ;
 * celui d'un yōkai : s'essuyer le visage, bondir, cracher de l'eau, allonger le cou,
 * plonger dans l'encre, ou courir sur les murs
 */
export type Perk =
  | ("rush" | "howl" | "acid" | "brute")
  | ("wipe" | "leap" | "spout" | "stretch" | "sink" | "web");
export type { Stunt };

/** À qui il revient : on reconnaît le danger à la silhouette */
export const PERK_OF: Readonly<Partial<Record<CastId, Perk>>> = {
  ...{ suaire: "rush", rogaton: "howl", compost: "acid", canape: "brute" },
  ...{ girolle: "acid", demesure: "brute", frisson: "howl" },
  ...{ personne: "wipe", pepin: "leap" },
  ...{ glouglou: "spout", etirette: "stretch" },
  ...{ rancune: "sink", filandre: "web" },
};

/** `from` : la première vague où il sert ; `rest` : entre deux fois (s) */
export const PERKS = {
  /** Elle se ramasse, puis file tout droit à cette part de l'allure du joueur */
  rush: {
    ...{ from: 3, rest: 7, near: 3.5, far: 10 },
    ...{ windup: 0.7, length: 1.7, pace: 1.2 },
  },
  /** Son cri presse ceux qui l'entendent, `haste` secondes */
  howl: {
    ...{ from: 4, rest: 14, near: 0, far: 16 },
    ...{ windup: 0.9, length: 1.6, reach: 12, haste: 5, boost: 1.35 },
  },
  /** Un crachat en cloche, là où se trouve le joueur quand il part */
  acid: {
    ...{ from: 5, rest: 6, near: 3, far: 13 },
    ...{ windup: 0.55, length: 0.95, damage: 14 },
  },
  /** Ses griffes emportent ; pas de geste à part */
  brute: { from: 6, rest: 3, near: 0, far: 0, windup: 0, length: 0, push: 0.8 },
  /** Il s'essuie le visage, une fois pour toutes ; à `windup`, il n'en a plus */
  wipe: {
    ...{ from: 1, rest: 0.4, near: 0, far: 6 },
    ...{ windup: 1.02, length: 1.5 },
  },
  /** Il se replie, puis vole `flight` secondes, droit où se tenait sa proie */
  leap: {
    ...{ from: 2, rest: 3.2, near: 2, far: 6.5 },
    ...{ windup: 0.62, length: 1.65, flight: 0.6 },
    /** Plus bas quand il est replié ; sa morsure, et jusqu'où elle porte (m) */
    ...{ fold: 0.3, damage: 15, reach: 1.6 },
    /** Il retombe à cette distance de sa proie (m) */
    short: 1.05,
  },
  /** De l'eau en cloche ; tout tient à sa coupelle */
  spout: {
    ...{ from: 3, rest: 4.5, near: 2.5, far: 12 },
    ...{ windup: 0.8, length: 1.5, damage: 15 },
    /** Ce qu'il encaisse à travers sa carapace, puis à sec ; et son allure alors */
    ...{ shell: 0.35, frail: 2.2, weak: 0.6 },
  },
  /** Son cou file jusqu'à sa proie et mord à cette distance (m) */
  stretch: {
    ...{ from: 5, rest: 3.5, near: 1.8, far: 5.2 },
    ...{ damage: 24, reach: 0.95, ...NECK_TIMES },
  },
  sink: SINK,
  web: WEAVE,
} as const;

/** Le kappa est très poli : accroupi face à lui `hold` s, on le salue, et il répond */
export const BOW = {
  ...{ near: 8, hold: 0.7, aim: 0.9, spill: 1, length: 2.1 },
} as const;

/** Selon la difficulté : le repos entre deux, et les vagues d'attente en plus */
const TEMPER: Readonly<Record<Level, { rest: number; later: number }>> = {
  easy: { rest: 1.6, later: 1 },
  normal: { rest: 1, later: 0 },
  hard: { rest: 0.75, later: 0 },
};

/** Un faux pas : en moyenne une fois toutes les `every` secondes de marche */
export const FALL = {
  every: 12,
  /** Durée de l'animation « Stumble » (design/roster/morts.py) */
  length: 2.1,
  /** Au sol de là à là (s), et de combien il est alors plus bas (m) */
  ...{ down: 0.45, up: 1.6, drop: 0.85 },
} as const;

/** Un crachat en vol */
export const SPIT = {
  ...{ count: 8, speed: 10, fall: 11, radius: 0.55, life: 4 },
} as const;

export interface Spit {
  live: boolean;
  by: Fighter | null;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  force: number;
}

export type PerkEvent =
  | GrudgeEvent
  | WidowEvent
  /** Il commence son geste */
  | { type: "stunt"; by: Fighter; perk: Perk }
  /** Le cri part */
  | { type: "howl"; by: Fighter }
  /** L'acide part, puis s'écrase */
  | { type: "spit"; by: Fighter; spit: Spit }
  /** Ses griffes emportent `who` par là */
  | { type: "buffet"; by: Fighter; who: Fighter; dx: number; dz: number }
  | { type: "splat"; x: number; y: number; z: number; by: Fighter | null }
  /** Le kappa rend un salut ; sa coupelle se vide */
  | { type: "bow"; by: Fighter }
  | { type: "drain"; who: Fighter }
  /** Le long cou part vers là ; touché, il s'effondre */
  | { type: "nip"; by: Fighter; to: NonNullable<Stunt["to"]> }
  | { type: "daze"; who: Fighter }
  /** Il trébuche */
  | { type: "stumble"; who: Fighter };

type Emit = (event: WorldEvent) => void;

export const createSpits = (): Spit[] =>
  Array.from({ length: SPIT.count }, () => ({
    ...{ live: false, by: null, age: 0, force: 0 },
    ...{ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 },
  }));

/** L'atout de chacun ; un personnage créé prend celui d'un des siens */
export function perkOf({
  cast,
  made,
  undead,
  id,
}: Pick<Fighter, "cast" | "made" | "undead" | "id">): Perk | null {
  if (!made) {
    return PERK_OF[cast] ?? null;
  }
  const kin = CASTS.filter((one) => undead && UNDEAD[one] === undead);
  return kin.length > 0 ? PERK_OF[kin[id % kin.length]!]! : null;
}

export const stuntOf = (who: Fighter): Stunt | null => {
  const perk = perkOf(who);
  // (un yōkai n'attend pas : il lui faut juste s'approcher)
  if (perk && yokaiOf(who)) {
    return createStunt(perk, 0);
  }
  return perk && createStunt(perk, PERKS[perk].rest / 3);
};

/** La première vague où cet atout sert */
export const debutOf = (perk: Perk, level: Level): number =>
  PERKS[perk].from + (ALWAYS.has(perk) ? 0 : TEMPER[level].later);
const ALWAYS = new Set<Perk>(["wipe", "sink", "web"]);

/** Il n'a plus de visage : il accourt */
export const bareOf = ({ stunt }: Pick<Fighter, "stunt">): boolean =>
  stunt?.perk === "wipe" && stunt.done;

/** Un yōkai au milieu de son geste ne griffe pas, ni sonné */
export const busy = ({ stunt }: Pick<Fighter, "stunt">): boolean =>
  !!stunt &&
  (stunt.daze !== null ||
    stunt.crack !== null ||
    (stunt.since !== null && ABSORBED.has(stunt.perk)));
const ABSORBED = new Set<Perk>([
  ...(["wipe", "leap", "spout", "stretch", "sink", "web"] as const),
]);

/** Ce que sa carapace laisse passer d'un coup ; à sec, il ne vaut plus rien */
export function guard(who: Fighter, by: Fighter, zone: Zone): number {
  const { stunt, body } = who;
  if (stunt?.perk === "sink") {
    return stunt.daze !== null && zone === "head" ? SINK.frail : 1;
  }
  if (stunt?.perk === "web") {
    return stunt.daze !== null && zone === "torso" ? WEAVE.frail : 1;
  }
  if (stunt?.perk !== "spout") {
    return 1;
  }
  const { shell, frail } = PERKS.spout;
  const [dx, dz] = [by.body.x - body.x, by.body.z - body.z];
  const behind = dx * Math.sin(body.yaw) + dz * Math.cos(body.yaw) > 0;
  const covered = behind && zone === "torso" && by !== who;
  return stunt.dry ? frail : covered ? shell : 1;
}

/** Il ne bronche pas : le kappa tant qu'il a son eau, elle tant que son cou est dehors, et les deux plus fortes jamais */
export const steady = (
  { stunt }: Pick<Fighter, "stunt">,
  zone: Zone,
): boolean =>
  stunt?.perk === "sink" ||
  stunt?.perk === "web" ||
  (stunt?.perk === "spout" && !stunt.dry && zone !== "head") ||
  (stunt?.perk === "stretch" && (stunt.since ?? stunt.daze) !== null);

/** Touché au point faible : la coupelle, le cou étiré, la flaque de cheveux, ou le fil */
export function sting(who: Fighter, zone: Zone, emit: Emit): void {
  const { stunt } = who;
  if (phaseOf(who) === "under" || (zone === "arm" && stringOf(who))) {
    daze(who);
    return emit({ type: "daze", who });
  }
  if (!stunt || zone !== "head") {
    return;
  }
  if (stunt.perk === "spout" && !stunt.dry) {
    drain(who);
    emit({ type: "drain", who });
  } else if (stunt.perk === "stretch" && stunt.since !== null) {
    daze(who);
    emit({ type: "daze", who });
  }
}

export function drain({ stunt }: Fighter): void {
  Object.assign(stunt!, { dry: true, polite: 0 });
}

export function daze(who: Fighter): void {
  const { stunt } = who;
  // (elle garde le sol où elle va s'écraser)
  const to = stunt!.trick ? stunt!.to : (neckOf(who)?.at(-1) ?? null);
  const { rest: wait } = PERKS[who.stunt!.perk];
  Object.assign(stunt!, { since: null, daze: 0, to, wait, left: 0 });
  Object.assign(stunt!, { trick: null, from: null });
}

/** Ceux dont l'atout arrive à cette vague, parmi ceux qui sont là */
export const debutsAt = (
  { fighters, level }: Pick<World, "fighters" | "level">,
  wave: number,
): readonly Perk[] => [
  ...new Set(
    fighters.flatMap(({ feral, stunt }) =>
      feral && stunt && debutOf(stunt.perk, level) === wave ? [stunt.perk] : [],
    ),
  ),
];

/** Il se ramasse, il fonce, ou rien de tel */
export function dashOf({ stunt }: Pick<Fighter, "stunt">) {
  if (stunt?.perk !== "rush" || stunt.since === null) {
    return null;
  }
  return stunt.since < PERKS.rush.windup ? "ready" : "go";
}

/** Ce que son geste et le cri des autres font de son allure */
export function spur(who: Pick<Fighter, "stunt" | "hasty">, own: number) {
  const { stunt, hasty } = who;
  const dash = dashOf(who);
  if (dash) {
    return dash === "go" ? PERKS.rush.pace : 0;
  }
  const still = stunt && (stunt.since ?? stunt.daze ?? stunt.crack) !== null;
  if (still || stunt?.polite) {
    return 0;
  }
  const weak = stunt?.dry ? PERKS.spout.weak : 1;
  return own * weak * (hasty > 0 ? PERKS.howl.boost : 1);
}

/** Tombé ou replié, de combien il est plus bas (m) : on touche ce qu'on voit */
export function sunk({
  gag,
  stunt,
}: Pick<Fighter, "gag"> & Partial<Pick<Fighter, "stunt">>): number {
  if (stunt?.perk === "leap" && stunt.since !== null && !gag) {
    const { windup, fold } = PERKS.leap;
    return stunt.since < windup ? fold * Math.min(1, stunt.since / 0.26) : 0;
  }
  if (!gag?.fall) {
    return 0;
  }
  const { since } = gag;
  const { down, up, drop, length } = FALL;
  const k = Math.min(since / down, (length - since) / (length - up));
  return drop * Math.max(0, Math.min(1, k));
}

/** Un zombie de la horde, touché là, perd l'équilibre ; un mutant encaisse */
export const topples = (
  {
    feral,
    undead,
  }: { readonly feral: boolean; readonly undead: Undead | null },
  zone: Zone,
): boolean =>
  feral && undead === "zombie" && (zone === "leg" || zone === "foot");

/** Il s'étale, et son geste avec lui */
export function topple(who: Fighter): void {
  const { yaw } = who.body;
  who.gag = {
    ...{ zone: "leg", side: who.id % 2 ? "L" : "R", since: 0, fall: true },
    ...{ length: FALL.length, awayX: -Math.sin(yaw), awayZ: -Math.cos(yaw) },
  };
}

/** Trébuche-t-il à ce pas ? Jamais sur place, ni à bout de bras du joueur */
export function trip(
  { rng }: World,
  who: Fighter,
  gap: number,
  dt: number,
  emit: Emit,
): void {
  const { vx, vz, grounded } = who.body;
  const walks = grounded && Math.hypot(vx, vz) > 0.8 && gap > 2.5;
  const clumsy = who.undead === "zombie" && !who.gag && !who.stunt?.since;
  if (walks && clumsy && rng() < dt / FALL.every) {
    topple(who);
    emit({ type: "stumble", who });
  }
}

/** Chez un invité : le geste annoncé par l'hôte se déroule, sans rien faire d'autre */
export function echoStunt(who: Fighter, dt: number): void {
  const { stunt, gag } = who;
  if (stunt && stunt.daze !== null) {
    wake(stunt, dt);
  } else if (stunt && stunt.crack !== null) {
    cracking(stunt, dt);
  } else if (stunt && stunt.since !== null) {
    stunt.since += dt;
    stunt.done ||= stunt.perk === "wipe" && stunt.since >= PERKS.wipe.windup;
    if ((gag && !steady(who, "torso")) || stunt.since >= lengthOf(stunt)) {
      Object.assign(stunt, { since: null, bow: false, to: null });
      Object.assign(stunt, { trick: null, from: null });
      forget(who);
    }
  }
}

const lengthOf = ({ perk, bow, trick }: Stunt): number =>
  bow ? BOW.length : trick === "drop" ? WEAVE.drop.length : PERKS[perk].length;

/** Sonnée, elle ramène son cou, puis reprend ses esprits */
function wake(stunt: Stunt, dt: number): void {
  stunt.daze! += dt;
  const { perk } = stunt;
  const daze =
    perk === "web"
      ? WEAVE.daze + WEAVE.up
      : PERKS[perk === "sink" ? "sink" : "stretch"].daze;
  if (stunt.daze! >= daze) {
    Object.assign(stunt, { daze: null, to: null });
  }
}

/** On le salue : il s'arrête, hésite, puis s'incline ; vrai tant qu'il s'en occupe */
function greet(
  world: World,
  who: Fighter,
  prey: Fighter | null,
  dt: number,
  emit: Emit,
): boolean {
  const stunt = who.stunt!;
  if (stunt.dry || !prey || !who.body.grounded || !bowsTo(world, prey, who)) {
    stunt.polite = 0;
    return false;
  }
  stunt.polite += dt;
  if (stunt.polite >= BOW.hold) {
    Object.assign(stunt, { since: 0, done: false, bow: true, polite: 0 });
    emit({ type: "bow", by: who });
  }
  return true;
}

function bowsTo(world: World, me: Fighter, who: Fighter): boolean {
  const { x, z, yaw, stance } = me.body;
  const gap = gapOf(me, who) || 1;
  const [dx, dz] = [(who.body.x - x) / gap, (who.body.z - z) / gap];
  const aim = -Math.sin(yaw) * dx - Math.cos(yaw) * dz;
  const low = stance.mode === "crouch";
  return low && gap < BOW.near && aim > BOW.aim && faces(world, who, me);
}

/** Son geste avance, ou commence ; `prey` : le vivant le plus proche */
export function stepStunt(
  world: World,
  who: Fighter,
  prey: Fighter | null,
  dt: number,
  emit: Emit,
): void {
  const { stunt, gag } = who;
  who.hasty = Math.max(0, who.hasty - dt);
  if (!stunt || stunt.perk === "brute") {
    return void (stunt && (stunt.wait = Math.max(0, stunt.wait - dt)));
  }
  const { perk } = stunt;
  if (perk === "web") {
    if (stunt.daze !== null) {
      wake(stunt, dt);
    }
    const pause = WEAVE.rest * TEMPER[world.level].rest;
    return stepWidow(world, who, prey, dt, emit, pause);
  }
  if (stunt.daze !== null) {
    return wake(stunt, dt);
  }
  if (perk === "sink") {
    const pause = PERKS.sink.rest * TEMPER[world.level].rest;
    return stepGrudge(world, who, prey, dt, emit, pause);
  }
  const { rest, near, far, windup } = PERKS[perk];
  const wait = rest * TEMPER[world.level].rest;
  if (stunt.since === null) {
    stunt.wait = Math.max(0, stunt.wait - dt);
    const wave = world.siege?.wave ?? 0;
    if (bareOf(who) || !who.body.grounded) {
      return;
    }
    if (perk === "spout" && !gag && greet(world, who, prey, dt, emit)) {
      return;
    }
    if (
      stunt.dry ||
      gag ||
      !prey ||
      stunt.wait > 0 ||
      wave < debutOf(perk, world.level)
    ) {
      return;
    }
    const gap = gapOf(who, prey);
    if (gap < near || gap > far) {
      return;
    }
    // (son cou passe par-dessus un abri : c'est lui qui doit trouver la voie libre)
    if (
      perk === "stretch" ? !clear(world, who, prey) : !faces(world, who, prey)
    ) {
      return;
    }
    Object.assign(stunt, { since: 0, done: false });
    emit({ type: "stunt", by: who, perk });
    return;
  }
  stunt.since += dt;
  // (touché, il oublie ce qu'il allait faire)
  if ((gag && !steady(who, "torso")) || stunt.since >= lengthOf(stunt)) {
    Object.assign(stunt, { since: null, wait, bow: false, to: null });
    return;
  }
  if (stunt.bow) {
    if (!stunt.dry && stunt.since >= BOW.spill) {
      drain(who);
      emit({ type: "drain", who });
    }
    return;
  }
  if (stunt.done || stunt.since < windup || perk === "rush") {
    return;
  }
  if (perk === "leap") {
    return leap(world, who, prey, stunt.since - dt < windup, emit);
  }
  if (perk === "stretch") {
    return strike(world, who, prey, emit);
  }
  stunt.done = true;
  if (perk === "wipe") {
    return;
  }
  if (perk === "howl") {
    rouse(world, who);
    emit({ type: "howl", by: who });
  } else if (prey) {
    const one = spit(world, who, prey);
    if (one) {
      emit({ type: "spit", by: who, spit: one });
    }
  }
}

/** Il part en cloche là où se tient sa proie, et mord ce qu'il croise en vol */
function leap(
  world: World,
  by: Fighter,
  prey: Fighter | null,
  off: boolean,
  emit: Emit,
): void {
  const { body } = by;
  const { flight, reach, damage, short } = PERKS.leap;
  if (off) {
    const { x, z } = prey?.body ?? body;
    // (il retombe devant sa proie, pas dessus)
    const gap = prey ? gapOf(by, prey) : 0;
    const part = gap > short ? (gap - short) / gap / flight : 0;
    body.vx = (x - body.x) * part;
    body.vz = (z - body.z) * part;
    body.vy = (MOVE.gravity * flight) / 2;
    Object.assign(body, { grounded: false, thrown: true });
    Object.assign(body, { airTime: Infinity });
    return;
  }
  const who =
    !body.grounded &&
    prey &&
    gapOf(by, prey) < reach &&
    Math.abs(prey.body.y - body.y) < 1.5;
  if (who && prey.safe <= 0) {
    by.stunt!.done = true;
    emit({ type: "claw", by, who: prey });
    const force = (damage * FORCES[world.level]) / by.strength;
    hurt(world, prey, by, "torso", "R", force, emit);
  }
}

/** Où finit sa nuque quand elle mord : la bouche arrive au visage, sans le traverser */
function mouthful(by: Fighter, prey: Fighter): NonNullable<Stunt["to"]> {
  const { x, y, z } = eyeOf(prey.body, { x: 0, y: 0, z: 0 });
  const gap = gapOf(by, prey) || 1;
  const short = 0.6 / gap;
  return {
    x: x + (by.body.x - x) * short,
    y: y - 0.17,
    z: z + (by.body.z - z) * short,
  };
}

/** Rien sur le chemin de son cou, tendu jusqu'à elle, et pas un étage d'écart */
function clear({ room }: World, by: Fighter, prey: Fighter): boolean {
  if (Math.abs(by.body.y - prey.body.y) > 1.5) {
    return false;
  }
  const knots = neckTo(by, mouthful(by, prey));
  return knots.every((to, i) => {
    const from = knots[Math.max(0, i - 1)]!;
    const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z];
    const far = Math.hypot(dx, dy, dz);
    const ray = { ...from, dx: dx / far, dy: dy / far, dz: dz / far };
    return far < 1e-6 || castRay(ray, room.blocks, [], far) === null;
  });
}

/** Son cou part là où se tient sa proie, sans plus la suivre, et mord en arrivant */
function strike(
  world: World,
  by: Fighter,
  prey: Fighter | null,
  emit: Emit,
): void {
  const stunt = by.stunt!;
  const { windup, lunge, reach, damage } = PERKS.stretch;
  if (!stunt.to) {
    // (elle s'est mise à l'abri d'un mur : il rentre)
    if (!prey || !clear(world, by, prey)) {
      stunt.done = true;
      return;
    }
    stunt.to = mouthful(by, prey);
    emit({ type: "nip", by, to: stunt.to });
    return;
  }
  if (stunt.since! < windup + lunge) {
    return;
  }
  stunt.done = true;
  const { to } = stunt;
  for (const who of world.fighters) {
    if (who.feral || !who.alive || who.safe > 0) {
      continue;
    }
    const { x, y, z } = eyeOf(who.body, { x: 0, y: 0, z: 0 });
    if (Math.hypot(x - to.x, y - to.y, z - to.z) < reach) {
      emit({ type: "claw", by, who });
      const force = (damage * FORCES[world.level]) / by.strength;
      return hurt(world, who, by, "torso", "R", force, emit);
    }
  }
}

const gapOf = ({ body: a }: Fighter, { body: b }: Fighter): number =>
  Math.hypot(a.x - b.x, a.z - b.z);

/** Rien entre eux deux, et pas un étage d'écart */
export function faces({ room }: World, who: Fighter, prey: Fighter): boolean {
  if (Math.abs(who.body.y - prey.body.y) > 1.5) {
    return false;
  }
  const from = eyeOf(who.body, { x: 0, y: 0, z: 0 });
  const to = eyeOf(prey.body, { x: 0, y: 0, z: 0 });
  const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z];
  const far = Math.hypot(dx, dy, dz) || 1;
  const ray = { ...from, dx: dx / far, dy: dy / far, dz: dz / far };
  return castRay(ray, room.blocks, [], far) === null;
}

/** Elle ne se presse pas elle-même : il faut bien qu'on puisse la viser */
function rouse({ fighters }: World, by: Fighter): void {
  for (const who of fighters) {
    if (who !== by && who.feral && who.alive) {
      const near = gapOf(who, by) < PERKS.howl.reach;
      who.hasty = near ? PERKS.howl.haste : who.hasty;
    }
  }
}

/** En cloche, vers la poitrine du joueur là où il est maintenant */
function spit(
  { siege, level }: World,
  by: Fighter,
  prey: Fighter,
): Spit | null {
  const spits = siege?.spits ?? [];
  const one = spits.find(({ live }) => !live);
  if (!one) {
    return null;
  }
  const from = eyeOf(by.body, { x: 0, y: 0, z: 0 });
  const [dx, dz] = [prey.body.x - from.x, prey.body.z - from.z];
  const gap = Math.hypot(dx, dz) || 1;
  const time = gap / SPIT.speed;
  const rise = prey.body.y + 1.1 - from.y;
  return Object.assign(one, {
    ...{ ...from, live: true, by, age: 0 },
    ...{ vx: dx / time, vz: dz / time },
    vy: rise / time + (SPIT.fall * time) / 2,
    force:
      (PERKS[wet(by) ? "spout" : "acid"].damage * FORCES[level]) / by.strength,
  });
}

/** De l'eau, pas de l'acide */
export const wet = (by: Fighter | null): boolean => by?.stunt?.perk === "spout";

const FORCES: Readonly<Record<Level, number>> = {
  ...{ easy: 0.7, normal: 1, hard: 1.4 },
};

/** Les crachats volent, et s'écrasent sur quelqu'un ou sur le décor */
export function stepSpits(world: World, dt: number, emit: Emit): void {
  for (const one of world.siege?.spits ?? []) {
    if (!one.live) {
      continue;
    }
    one.age += dt;
    one.vy -= SPIT.fall * dt;
    const speed = Math.hypot(one.vx, one.vy, one.vz);
    const { x, y, z } = one;
    const [dx, dy, dz] = [one.vx / speed, one.vy / speed, one.vz / speed];
    const ray = { x, y, z, dx, dy, dz };
    const wall = castRay(ray, world.room.blocks, [], speed * dt);
    one.x += one.vx * dt;
    one.y += one.vy * dt;
    one.z += one.vz * dt;
    const who = wall ? undefined : world.fighters.find((f) => soaks(f, one));
    if (who || wall) {
      one.live = false;
      const at = wall ?? one;
      emit({ type: "splat", x: at.x, y: at.y, z: at.z, by: one.by });
      // (l'hôte seul blesse)
      if (who && !world.mirror) {
        const cause = wet(one.by) ? null : "burn";
        hurt(world, who, one.by!, "torso", "R", one.force, emit, cause);
      }
    }
    one.live &&= one.age < SPIT.life;
  }
}

const soaks = ({ alive, feral, body }: Fighter, { x, y, z }: Spit): boolean =>
  alive &&
  !feral &&
  Math.hypot(body.x - x, body.z - z) < SPIT.radius &&
  y > body.y - 0.1 &&
  y < eyeOf(body, { x: 0, y: 0, z: 0 }).y + 0.25;

/** Ses griffes viennent de porter : un costaud projette, s'il a repris son souffle */
export function buffet(
  world: World,
  by: Fighter,
  who: Fighter,
  emit: Emit,
): void {
  const { stunt } = by;
  const { brute } = PERKS;
  const wave = world.siege?.wave ?? 0;
  if (
    stunt?.perk !== "brute" ||
    stunt.wait > 0 ||
    wave < debutOf("brute", world.level)
  ) {
    return;
  }
  stunt.wait = brute.rest * TEMPER[world.level].rest;
  const [dx, dz] = [who.body.x - by.body.x, who.body.z - by.body.z];
  const gap = Math.hypot(dx, dz) || 1;
  emit({ type: "buffet", by, who, dx: dx / gap, dz: dz / gap });
  knock(who, dx / gap, dz / gap);
}

export const knock = (who: Fighter, dx: number, dz: number): void =>
  shove(who, PERKS.brute.push, dx, 0, dz);
