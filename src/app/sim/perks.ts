import { CASTS, type CastId, UNDEAD, type Undead, yokaiOf } from "./cast";
import type { Fighter } from "./fighter";
import type { Level } from "./level";
import { castRay } from "./ray";
import { shove } from "./shove";
import { MOVE, eyeOf } from "./player";
import { World, WorldEvent, hurt } from "./world";
import type { Zone } from "./zones";

/**
 * L'atout d'un mort-vivant de la horde : foncer, hurler, cracher ou projeter ;
 * celui d'un yōkai : s'essuyer le visage, ou bondir
 */
export type Perk = "rush" | "howl" | "acid" | "brute" | "wipe" | "leap";

/** À qui il revient : on reconnaît le danger à la silhouette */
export const PERK_OF: Readonly<Partial<Record<CastId, Perk>>> = {
  ...{ suaire: "rush", rogaton: "howl", compost: "acid", canape: "brute" },
  ...{ girolle: "acid", demesure: "brute", frisson: "howl" },
  ...{ personne: "wipe", pepin: "leap" },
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

export interface Stunt {
  readonly perk: Perk;
  /** Depuis le début de son geste (s) ; nul s'il n'en fait pas */
  since: number | null;
  /** Avant le prochain (s) */
  wait: number;
  /** Son cri ou son crachat est parti ; son visage effacé, sa morsure donnée */
  done: boolean;
}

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
  /** Il commence son geste */
  | { type: "stunt"; by: Fighter; perk: Perk }
  /** Le cri part */
  | { type: "howl"; by: Fighter }
  /** L'acide part, puis s'écrase */
  | { type: "spit"; by: Fighter; spit: Spit }
  /** Ses griffes emportent `who` par là */
  | { type: "buffet"; by: Fighter; who: Fighter; dx: number; dz: number }
  | { type: "splat"; x: number; y: number; z: number }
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
    return { perk, since: null, wait: 0, done: false };
  }
  return perk && { perk, since: null, wait: PERKS[perk].rest / 3, done: false };
};

/** La première vague où cet atout sert */
export const debutOf = (perk: Perk, level: Level): number =>
  PERKS[perk].from + (perk === "wipe" ? 0 : TEMPER[level].later);

/** Il n'a plus de visage : il accourt */
export const bareOf = ({ stunt }: Pick<Fighter, "stunt">): boolean =>
  stunt?.perk === "wipe" && stunt.done;

/** Un yōkai au milieu de son geste ne griffe pas */
export const busy = ({ stunt }: Pick<Fighter, "stunt">): boolean =>
  !!stunt &&
  stunt.since !== null &&
  (stunt.perk === "wipe" || stunt.perk === "leap");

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
  if (stunt && stunt.since !== null) {
    return 0;
  }
  return own * (hasty > 0 ? PERKS.howl.boost : 1);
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
export function echoStunt({ stunt, gag }: Fighter, dt: number): void {
  if (stunt && stunt.since !== null) {
    stunt.since += dt;
    stunt.done ||= stunt.perk === "wipe" && stunt.since >= PERKS.wipe.windup;
    if (gag || stunt.since >= PERKS[stunt.perk].length) {
      stunt.since = null;
    }
  }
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
  const { rest, near, far, windup, length } = PERKS[perk];
  const wait = rest * TEMPER[world.level].rest;
  if (stunt.since === null) {
    stunt.wait = Math.max(0, stunt.wait - dt);
    const wave = world.siege?.wave ?? 0;
    if (bareOf(who) || !who.body.grounded) {
      return;
    }
    if (gag || !prey || stunt.wait > 0 || wave < debutOf(perk, world.level)) {
      return;
    }
    const gap = gapOf(who, prey);
    if (gap < near || gap > far || !faces(world, who, prey)) {
      return;
    }
    Object.assign(stunt, { since: 0, done: false });
    emit({ type: "stunt", by: who, perk });
    return;
  }
  stunt.since += dt;
  // (touché, il oublie ce qu'il allait faire)
  if (gag || stunt.since >= length) {
    Object.assign(stunt, { since: null, wait });
    return;
  }
  if (stunt.done || stunt.since < windup || perk === "rush") {
    return;
  }
  if (perk === "leap") {
    return leap(world, who, prey, stunt.since - dt < windup, emit);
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

const gapOf = ({ body: a }: Fighter, { body: b }: Fighter): number =>
  Math.hypot(a.x - b.x, a.z - b.z);

/** Rien entre eux deux, et pas un étage d'écart */
function faces({ room }: World, who: Fighter, prey: Fighter): boolean {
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
    force: (PERKS.acid.damage * FORCES[level]) / by.strength,
  });
}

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
      emit({ type: "splat", x: at.x, y: at.y, z: at.z });
      // (l'hôte seul blesse)
      if (who && !world.mirror) {
        hurt(world, who, one.by!, "torso", "R", one.force, emit, "burn");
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
