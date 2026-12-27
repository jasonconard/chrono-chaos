import { resetBrain } from "./bot";
import { resetBoosts } from "./boosts";
import { resetDoors } from "./doors";
import type { Place } from "./duty";
import { type Camp, type Fighter, revive } from "./fighter";
import { mendPanes } from "./glass";
import { mendProps } from "./props";
import type { Spot } from "./room";
import { standFrom } from "./screens";
import { dismount } from "./turret";
import { REVOLVER, createWeapon } from "./weapon";
import type { World, WorldEvent } from "./world";

/** La protection rapprochée : deux manches, un protégé par camp */
export const ESCORT = {
  /** Tout le monde figé avant le départ, et le temps de voir la fin d'une manche (s) */
  ready: 3,
  rest: 2.5,
  /** Ce qu'encaisse le protégé */
  health: 220,
  /** Quand le sort décide : une fois sur tant, c'est moi */
  odds: 4,
  /** Les attaquants reviennent au moins à cette distance de lui (m) */
  aloof: 16,
  /** Tenu par un bot : combien de temps il garde un abri (s), et jusqu'où il en cherche (m) */
  stay: [8, 14],
  roam: 20,
  /** Un adversaire aussi près de son abri : il en change (m) */
  scare: 8,
} as const;

/** Qui est le protégé de mon camp */
export type VipRule = "draw" | "me" | "bot";

export interface Escort {
  half: 0 | 1;
  /** `ready` : figés ; `rest` : la manche vient de finir ; `done` : tout est joué */
  phase: "ready" | "play" | "rest" | "done";
  /** Avant la phase suivante (s) */
  wait: number;
  /** Ce qui reste de la manche (s) */
  left: number;
  /** Le camp qui protège, et le protégé de chacun */
  camp: Camp;
  readonly vips: [Fighter, Fighter];
  /** Combien de temps chaque protégé a tenu (s), et la vie qui lui reste ; 0 : tombé */
  readonly held: [number, number];
  readonly spared: [number, number];
  /** De quel côté de la carte on protège, le même aux deux manches */
  side: 0 | 1;
  /** L'abri d'un protégé tenu par un bot, et pour combien de temps (s) */
  den: Place | null;
  denFor: number;
}

export type EscortEvent = {
  type: "round";
  /** Une manche se prépare, commence, ou finit : le protégé est tombé, ou il a tenu */
  step: "ready" | "go" | "fell" | "held";
  who: Fighter;
};

type Emit = (event: WorldEvent) => void;

export const createEscort = (
  { mode, round }: { mode: string; round: number },
  fighters: readonly Fighter[],
): Escort | null => {
  const [a] = fighters;
  const b = fighters.find(({ camp }) => camp === 1);
  return mode === "escort" && a && b
    ? {
        ...{ half: 0, phase: "ready", wait: ESCORT.ready, left: round },
        ...{ camp: 0, vips: [a, b], held: [0, 0], spared: [0, 0] },
        ...{ side: 0, den: null, denFor: 0 },
      }
    : null;
};

/** On ne bouge pas, et personne ne se blesse */
export const hushed = ({ escort }: Pick<World, "escort">): boolean =>
  !!escort && escort.phase !== "play";

/** L'heure qu'il est pour le temps qu'il fait : la même tempête aux deux manches (s) */
export const momentOf = ({
  match,
  escort,
}: Pick<World, "match"> & Partial<Pick<World, "escort">>): number =>
  escort ? escort.held[escort.camp] : (match?.played ?? 0);

/** Le temps tenu, en secondes entières comme à l'écran ; à égalité, la vie qui reste */
export const escortTotal = (
  { held, spared }: Pick<Escort, "held" | "spared">,
  camp: Camp,
): number => Math.floor(held[camp] + 1e-6) + spared[camp] / 1000;

/** Une partie commence : on tire au sort les protégés, le premier camp et le terrain */
export function resetEscort(world: World): void {
  const { escort, fighters, rules, rng } = world;
  if (!escort) {
    return;
  }
  const draw = (camp: Camp): Fighter => {
    // (le même tirage sur chaque appareil : rien n'y dépend de qui regarde)
    const team = fighters.filter((f) => f.camp === camp);
    const people = team.filter((f) => f.human);
    const others = team.filter((f) => !f.human);
    const mine =
      rules.vip === "me" ||
      (rules.vip === "draw" && Math.floor(rng() * ESCORT.odds) === 0);
    const from =
      (mine && people.length > 0) || others.length === 0 ? people : others;
    return from.length === 1 && from === people
      ? from[0]!
      : from[Math.floor(rng() * from.length)]!;
  };
  escort.vips[0] = draw(0);
  escort.vips[1] = draw(1);
  escort.camp = rng() < 0.5 ? 0 : 1;
  escort.side = rng() < 0.5 ? 0 : 1;
  escort.held[0] = escort.held[1] = 0;
  escort.spared[0] = escort.spared[1] = 0;
  escort.half = 0;
  line(world, escort);
}

/** Chacun à sa place pour la manche, sur pied et avec son arme de départ */
function line(world: World, escort: Escort): void {
  const { fighters, room, rules, turret } = world;
  Object.assign(escort, { phase: "ready", wait: ESCORT.ready });
  Object.assign(escort, { left: rules.round, den: null, denFor: 0 });
  const [first] = room.spawns;
  const far = ({ x, z }: Spot) => Math.hypot(x - first!.x, z - first!.z);
  const spots = [...room.spawns].sort((a, b) => far(a) - far(b));
  if (escort.side === 1) {
    spots.reverse();
  }
  const seats: [number, number] = [0, 0];
  const vip = escort.vips[escort.camp];
  // (le protégé d'abord : sa place est la même aux deux manches)
  for (const who of [vip, ...fighters.filter((f) => f !== vip)]) {
    const rank = seats[who.camp!]++ % spots.length;
    dismount(turret, who);
    standFrom(world, who, () => undefined);
    revive(who, spots.at(who.camp === escort.camp ? rank : -1 - rank)!);
    if (who.brain) {
      resetBrain(who.brain);
    }
  }
  dress(world, vip);
}

/** Un seul protégé, plus solide, avec un simple revolver */
function dress({ fighters }: World, vip: Fighter): void {
  fighters.forEach((who) => (who.vip = who === vip));
  vip.health = ESCORT.health;
  vip.weapon = createWeapon(REVOLVER);
}

/** Il ne manque jamais de munitions */
function supply({ weapon }: Fighter): void {
  weapon.spare = Math.max(weapon.spare, weapon.def.spare);
}

/** Chez un invité : une manche se prépare, telle que l'hôte la raconte */
export function lineUp(
  world: World,
  escort: Escort,
  told: Pick<Escort, "half" | "camp" | "vips">,
): void {
  sweep(world);
  Object.assign(escort, told, { phase: "ready", wait: ESCORT.ready });
  dress(world, escort.vips[escort.camp]);
}

/** Chez un invité : il ne lui manque que ses balles, s'il est le protégé */
export function echoEscort({ escort }: World): void {
  if (escort) {
    supply(escort.vips[escort.camp]);
  }
}

export function stepEscort(world: World, dt: number, emit: Emit): void {
  const { escort } = world;
  if (!escort || escort.phase === "done") {
    return;
  }
  const { camp, vips, held, spared } = escort;
  const vip = vips[camp];
  if (escort.phase !== "play") {
    escort.wait -= dt;
    if (escort.wait > 0) {
      return;
    }
    if (escort.phase === "ready") {
      escort.phase = "play";
      emit({ type: "round", step: "go", who: vip });
      return;
    }
    swap(world, escort, emit);
    return;
  }
  held[camp] += dt;
  escort.left = Math.max(0, escort.left - dt);
  supply(vip);
  settle(world, escort, dt);
  const target = held[camp === 0 ? 1 : 0];
  const rival = spared[camp === 0 ? 1 : 0];
  const beaten =
    escort.half === 1 &&
    rival === 0 &&
    Math.floor(held[camp]) > Math.floor(target);
  if (vip.alive && escort.left > 0 && !beaten) {
    return;
  }
  spared[camp] = vip.alive ? Math.ceil(vip.health) : 0;
  emit({ type: "round", step: vip.alive ? "held" : "fell", who: vip });
  escort.phase = escort.half === 1 ? "done" : "rest";
  escort.wait = ESCORT.rest;
}

/** La seconde manche : les camps échangent leurs rôles, sur le même terrain */
function swap(world: World, escort: Escort, emit: Emit): void {
  escort.half = 1;
  escort.camp = escort.camp === 0 ? 1 : 0;
  sweep(world);
  line(world, escort);
  for (const who of world.fighters) {
    emit({ type: "respawn", who });
  }
  emit({ type: "round", step: "ready", who: escort.vips[escort.camp] });
}

/** Le terrain comme au premier jour */
function sweep(world: World): void {
  world.arrows.forEach((arrow) => (arrow.live = false));
  world.mines.forEach((mine) => (mine.live = false));
  world.fires.forEach((fire) => (fire.left = 0));
  world.clouds.forEach((cloud) => (cloud.left = 0));
  world.pickups.forEach((p) => (p.wait = p.loot ? Infinity : 0));
  world.kits.forEach((kit) => (kit.wait = 0));
  resetBoosts(world.boosts);
  // (ce que la première a cassé ne profite à personne)
  mendProps(world.props);
  mendPanes(world.panes);
  resetDoors(world.doors);
}

const flat = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z);

/** Un protégé tenu par un bot change d'abri, sans s'éloigner de ses gardes */
function settle(world: World, escort: Escort, dt: number): void {
  const vip = escort.vips[escort.camp];
  if (!vip.brain || !vip.alive) {
    return;
  }
  const foes = world.fighters.filter(
    ({ camp, alive }) => camp !== vip.camp && alive,
  );
  const { den } = escort;
  escort.denFor -= dt;
  const close = den && foes.some(({ body }) => flat(body, den) < ESCORT.scare);
  if (den && escort.denFor > (close ? ESCORT.stay[0] - 2 : 0)) {
    return;
  }
  const { rng, hideouts, nav } = world;
  const guards = world.fighters.filter(
    (f) => f !== vip && f.camp === vip.camp && f.alive,
  );
  let best: Place | null = null;
  let most = -Infinity;
  for (let i = 0; i < 14; i++) {
    const hide = hideouts[Math.floor(rng() * hideouts.length)];
    const cell = nav.anywhere(rng);
    const place: Place =
      hide && rng() < 0.75
        ? { x: hide.cover.x, y: hide.y, z: hide.cover.z }
        : { x: nav.x(cell), y: nav.height(cell), z: nav.z(cell) };
    const walk = flat(place, vip.body) + Math.abs(place.y - vip.body.y) * 3;
    if (walk > ESCORT.roam || (den && flat(place, den) < 5)) {
      continue;
    }
    const danger = Math.min(30, ...foes.map(({ body }) => flat(body, place)));
    const alone = Math.min(20, ...guards.map(({ body }) => flat(body, place)));
    const score = danger - alone * 0.7 - walk * 0.3;
    if (score > most) {
      most = score;
      best = place;
    }
  }
  const [least, longest] = ESCORT.stay;
  escort.den = best ?? den ?? { ...vip.body };
  escort.denFor = least + rng() * (longest - least);
}

/** Où l'on revient : les gardes près du protégé, les attaquants assez loin de lui */
export function escortSpots(
  { escort, room }: Pick<World, "escort" | "room">,
  who: Fighter,
): readonly Spot[] {
  if (!escort) {
    return room.spawns;
  }
  const { body } = escort.vips[escort.camp];
  const near = [...room.spawns].sort((a, b) => flat(a, body) - flat(b, body));
  if (who.camp === escort.camp) {
    return near.slice(0, Math.ceil(near.length / 3));
  }
  const far = near.filter((spot) => flat(spot, body) > ESCORT.aloof);
  return far.length > 0 ? far : near.slice(-2);
}
