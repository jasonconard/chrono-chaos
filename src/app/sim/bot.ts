import { dry, wants, owned } from "./arsenal";
import { type Car, engineOf, menaces } from "./cars";
import { Chandelier, LUSTRE } from "./chandelier";
import { BODY } from "./collide";
import type { Reign } from "./colossus";
import type { Escort } from "./escort";
import {
  crossing,
  curiosity,
  facesLeaf,
  jam,
  linkAhead,
  tinker,
} from "./bot-works";
import { busyHolding, callOf, dutyOf, lureOf, preyOf } from "./bot-quests";
import type { Fighter } from "./fighter";
import type { Bag } from "./heist";
import { LEVELS, Level } from "./level";
import type { Nav } from "./nav";
import type { Nooks } from "./nooks";
import { Hideout, pickHideout, shelters } from "./hideouts";
import { BOOST, Boost, craving, hidden } from "./boosts";
import { Kit, needs } from "./kits";
import type { Pickup } from "./pickups";
import { eyeHeight, eyeOf } from "./player";
import { castRay } from "./ray";
import type { Block, Room } from "./room";
import { Area, Sand, timely } from "./quests";
import { allied } from "./score";
import { STANCE, tumbling } from "./stance";
import { worth } from "./taste";
import { Door, conceals, facesDoor } from "./doors";
import { type Kettle, scalds, inSteam } from "./kettle";
import { TRAP, Trap, caught } from "./trap";
import { TURRET, Turret, manning, turretNear } from "./turret";
import { findLedge } from "./ledge";
import { findVault } from "./vault";
import { depthAt } from "./water";
import { Weapon, areaOf, flightOf, pullOf } from "./weapon";
import { Cloud, Fire, hazy, inFire } from "./hazards";
import type { PlayerInput, Rules } from "./world";
import type { Rng } from "./rng";
import type { Twists } from "./twists";
import type { Works } from "./works";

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
  /** Plus près, il garde sa bombe (m) */
  fuse: 3,
  far: 8.5,
  think: 0.2,
  /** Pour rejoindre un abri, il court */
  dash: 0.8,
  /** Abri : distance acceptée (m), durée totale, attente avant le suivant (s) */
  hideReach: 8,
  hideStay: [5, 9],
  hideRest: [2.5, 5.5],
  /** À couvert : temps caché, puis à découvert (s) */
  duck: [0.7, 1.7],
  peek: [1.7, 2.9],
  draw: [0.6, 1],
  /** Entre deux roulades (s) */
  rollRest: [3.5, 8],
  /** Au corps à corps, il fonce, et s'arrête à cette distance (m) */
  charge: 0.9,
  contact: 1.3,
  /** Part des coups armés à fond, au corps à corps */
  heavy: 0.25,
  /** Une rafale (s) */
  burst: [0.3, 0.8],
  /** Envie d'aller chercher une arme plutôt que d'errer (0 à 1) */
  greed: 0.75,
  /** En passant, il fait un détour pour une arme aussi près (m) */
  detour: 9,
  /** Sous cette santé, se soigner passe avant tout le reste */
  ail: 60,
  /** Sous cette armure, une autre lui fait envie : à quel point (0 à 1) */
  bare: 20,
  shield: 0.35,
  /** Parti chercher une arme, il ne s'arrête que pour quelqu'un d'aussi près (m) */
  errandUntil: 11,
  /** Chance de partir vers quelqu'un plutôt qu'au hasard (0 à 1) */
  flair: 0.5,
  /** Personne en vue : chance d'aller voir un coin oublié de tous (0 à 1) */
  stroll: 0.4,
  /** Tranquille depuis plus longtemps, on se cache (s) : chance d'aller le déloger */
  calm: 12,
  hunt: 0.9,
  /** Quelqu'un sous le lustre : chance d'y penser, à chaque rencontre */
  prank: 0.45,
  /** Mines posées par seconde, quand il en porte une */
  trapping: 0.35,
  /** Le sablier bouge : il revoit son chemin (s), s'il s'est éloigné d'autant (m) */
  chase: 1.2,
  astray: 3,
  /** Avec la seule arme du départ, chance de s'équiper d'abord */
  arming: 0.35,
  /** Le sablier l'attire tant que personne n'est aussi près (m) */
  lure: 5,
  /** L'allure d'un contaminé, en part de celle du joueur */
  stalk: 0.66,
  /** Un sain garde les contaminés à distance (m), et court plus près que cela */
  wary: [7, 12],
  panic: 6,
  /** Aussi près du Colosse, il recule en courant (m) */
  dread: 4,
  /** Une tourelle libre : chance d'y aller plutôt que d'errer (0 à 1) */
  gunner: 0.6,
  /** Servant : il s'en va sans personne à viser, ou au bout de (s) */
  bored: 7,
  tired: 28,
  /** On l'approche, ou il est blessé : il ne reste pas assis (m) */
  mobbed: 5,
  /** Temps à chercher quelqu'un perdu de vue (s) */
  memory: 4,
} as const;

/** Où viser au-dessus des pieds (m) : varié, pour voir toutes les réactions */
const AIM_AT = [1.15, 1.15, 1.2, 1.2, 0.5, 0.5, 0.1, 1.68];
/** Quand seule la tête compte (twists.ts) */
const SKULL = 1.64;

interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface Brain {
  readonly rng: Rng;
  readonly path: number[];
  /** Ce qu'il va chercher : une arme, un kit, ou ce que veut le mode de jeu */
  errand: (Place & { readonly wait: number }) | null;
  /** Depuis quand il suit ce chemin (s) */
  trail: number;
  /** Prochaine case du chemin */
  at: number;
  think: number;
  enemy: Fighter | null;
  visible: boolean;
  lastX: number;
  lastY: number;
  lastZ: number;
  lost: number;
  /** Depuis quand l'adversaire est en vue (s) */
  seen: number;
  react: number;
  pause: number;
  aimAt: number;
  /** Jusqu'où tendre l'arc avant de lâcher (0 à 1) */
  draw: number;
  /** Ce qu'il reste de la rafale en cours (s) */
  burst: number;
  /** Phase du tremblement de la visée */
  wobble: number;
  strafe: number;
  strafeFor: number;
  hop: boolean;
  /** Il a remarqué que l'autre est sous le lustre */
  prank: boolean;
  /** L'abri choisi, le temps qu'il lui reste, et l'attente avant le suivant (s) */
  hideout: Hideout | null;
  hideFor: number;
  hideRest: number;
  /** À couvert : caché ou à découvert, et pour combien de temps (s) */
  ducked: boolean;
  phase: number;
  rollRest: number;
  roll: -1 | 0 | 1;
  /** Assis à la tourelle : depuis quand il n'a personne à viser (s) */
  idle: number;
  /** Pour s'apercevoir qu'on est coincé */
  markX: number;
  markZ: number;
  markFor: number;
  /** Il a déjà buté deux fois de suite : il se méfie des trous */
  balked: boolean;
  /** Il vient de buter : il suit son chemin case par case, sans couper (s) */
  careful: number;
  /** Combien de fois de suite ; puis il s'écarte par là, un moment (rad, s) */
  balks: number;
  stray: number;
  veer: number;
  /** Le déclencheur qui l'intrigue (-1 : aucun), depuis quand il est devant (s) */
  whim: number;
  fiddle: number;
  /** Combien de fois on l'a dérangé en route */
  tries: number;
  /** Où il ira voir ce qu'il a ouvert ou allumé */
  next: Place | null;
  /** Le coin tranquille où il se rend : dérangé en route, il y retourne */
  tour: (Place & { readonly wait: number }) | null;
  /** Il attend une plateforme (s) ; un tremplin l'a lancé */
  wait: number;
  flown: boolean;
  /** Le bout de téléporteur où il était la dernière fois (Player.pad) */
  pad: number;
}

const between = (rng: Rng, [a, b]: readonly [number, number]) =>
  a + (b - a) * rng();

export const createBrain = (rng: Rng): Brain => ({
  ...{
    rng,
    path: [],
    errand: null,
    trail: 0,
    at: 0,
    think: rng() * BOT.think,
    enemy: null,
  },
  ...{ visible: false, lastX: 0, lastY: 0, lastZ: 0, lost: Infinity, seen: 0 },
  ...{
    react: 0,
    pause: 0,
    aimAt: 1.15,
    draw: 0.8,
    burst: 0.5,
    wobble: rng() * 9,
  },
  ...{ strafe: 1, strafeFor: 0, hop: false, prank: false },
  ...{ hideout: null, hideFor: 0, hideRest: 1.5, ducked: true, phase: 0 },
  ...{ rollRest: 2 + rng() * 3, roll: 0, idle: 0 },
  ...{ markX: Infinity, markZ: Infinity, markFor: 0 },
  ...{ balked: false, careful: 0, balks: 0, stray: 0, veer: 0 },
  ...{
    whim: -1,
    fiddle: 0,
    tries: 0,
    next: null,
    tour: null,
    wait: 0,
    flown: false,
    pad: -1,
  },
});

/** Presque vide ; jamais avec une seule munition, vite remplacée */
const low = ({ ammo, def }: Weapon, least: number) =>
  def.magazine > 1 && ammo < least;

/** Oublie tout : après une réapparition */
export function resetBrain(brain: Brain): void {
  Object.assign(brain, createBrain(brain.rng));
}

/** Ce que voit un bot */
export interface Surroundings {
  readonly fighters: readonly Fighter[];
  readonly blocks: readonly Block[];
  readonly nav: Nav;
  readonly nooks?: Nooks | null;
  readonly hideouts: readonly Hideout[];
  readonly level: Level;
  readonly pickups: readonly Pickup[];
  readonly kits: readonly Kit[];
  readonly boosts?: readonly Boost[];
  readonly chandelier?: Chandelier | null;
  readonly kettle?: Kettle | null;
  readonly cars?: readonly Car[];
  readonly rules?: Pick<Rules, "friendly"> & Partial<Pick<Rules, "mode">>;
  readonly twists?: Twists | null;
  readonly clouds?: readonly Cloud[];
  readonly fires?: readonly Fire[];
  readonly doors?: readonly Door[];
  readonly sand?: Sand | null;
  readonly areas?: readonly Area[];
  readonly bags?: readonly Bag[];
  readonly reign?: Reign | null;
  readonly escort?: Escort | null;
  readonly turret?: Turret | null;
  readonly trap?: Trap | null;
  readonly works?: Works | null;
  /** Voir Room.climb */
  readonly climb?: number;
  /** Voir Room.waters */
  readonly waters?: Room["waters"];
  /** Voir heftIn : sous une gravité faible, il vise moins haut */
  readonly weight?: number;
  /** Dans une tempête, il ne voit pas plus loin (m) */
  readonly sight?: number;
}

/** Décide des commandes d'un bot pour ce pas, comme un joueur le ferait */
export function driveBot(
  bot: Fighter,
  brain: Brain,
  around: Surroundings,
  dt: number,
  out: PlayerInput,
): void {
  decide(bot, brain, around, dt, out);
  const fire = around.fires?.find((one) => inFire(bot, one, 0.5));
  if (fire && !tumbling(bot.body.stance)) {
    flee(bot, fire, around.nav, out);
  }
  // Une voiture en feu va exploser : il s'en éloigne
  const car = around.cars?.find((one) => menaces(one, bot.body));
  if (car && !bot.feral && !tumbling(bot.body.stance)) {
    flee(bot, engineOf(car.spot), around.nav, out);
  }
  // Le monstre gronde : il quitte la chaussée par le trottoir le plus proche
  const { kettle = null } = around;
  if (
    kettle &&
    !bot.feral &&
    !tumbling(bot.body.stance) &&
    scalds(kettle, bot.body, 0.5)
  ) {
    const { min, max } = kettle.spot.lane;
    const road = { x: bot.body.x, z: (min[2] + max[2]) / 2 };
    flee(bot, road, around.nav, out);
  }
  // Une porte fermée sur son chemin : il l'ouvre
  const { x, z } = heading(out);
  out.use ||=
    facesDoor(around.doors ?? [], bot.body, { x, z }) ||
    facesLeaf(around.works, bot.body, { x, z }) ||
    changesSeat(bot, brain, around);
}

/** À la tourelle : il s'y installe, ou il la quitte */
function changesSeat(
  bot: Fighter,
  brain: Brain,
  { turret = null }: Surroundings,
): boolean {
  if (!turret) {
    return false;
  }
  if (!manning({ turret }, bot)) {
    const { errand } = brain;
    const wanted = errand?.x === turret.x && errand.z === turret.z;
    if (!wanted || !turretNear({ turret }, bot)) {
      return false;
    }
    brain.errand = null;
    brain.trail = brain.idle = 0;
    return true;
  }
  const { enemy, visible, idle, trail } = brain;
  const mobbed =
    enemy !== null &&
    visible &&
    Math.hypot(enemy.body.x - turret.x, enemy.body.z - turret.z) < BOT.mobbed;
  return (
    mobbed || idle > BOT.bored || trail > BOT.tired || bot.health < BOT.ail
  );
}

/** Assis : il tire sur ceux qui passent dans l'arc, sinon il balaie du regard */
function serve(
  bot: Fighter,
  brain: Brain,
  turret: Turret,
  around: Surroundings,
  dt: number,
  out: PlayerInput,
): void {
  brain.path.length = 0;
  brain.hideout = null;
  const { enemy } = brain;
  const [x, z] = enemy
    ? [enemy.body.x - turret.x, enemy.body.z - turret.z]
    : [0, 0];
  const off = Math.abs(wrap(Math.atan2(-x, -z) - turret.yaw));
  if (enemy && brain.visible && off < TURRET.arc) {
    brain.idle = 0;
    aim(bot, enemy, brain, around, dt, out);
    return;
  }
  brain.seen = 0;
  brain.idle += dt;
  const sweep = turret.yaw + Math.sin(brain.wobble * 0.7) * TURRET.arc * 0.8;
  turnTo(bot.body.yaw, sweep, dt * 0.4, out);
  out.pitch += clamp(-0.12 - bot.body.pitch, dt);
}

/** Vers où il veut aller, dans l'arène */
const heading = ({ moveX, moveY, yaw }: PlayerInput) => ({
  x: moveX * Math.cos(yaw) - moveY * Math.sin(yaw),
  z: -moveX * Math.sin(yaw) - moveY * Math.cos(yaw),
});

/** Les pieds dans le feu, il en sort au plus court */
function flee(
  { body }: Fighter,
  fire: Pick<Fire, "x" | "z">,
  nav: Nav,
  out: PlayerInput,
): void {
  const away = Math.atan2(body.x - fire.x, body.z - fire.z);
  for (const turn of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
    const x = Math.sin(away + turn);
    const z = Math.cos(away + turn);
    if (nav.straight(body.x, body.y, body.z, body.x + x, body.z + z)) {
      const sin = Math.sin(out.yaw);
      const cos = Math.cos(out.yaw);
      out.moveX = (x * cos - z * sin) * BOT.dash;
      out.moveY = (-x * sin - z * cos) * BOT.dash;
      out.cover = false;
      return;
    }
  }
}

function decide(
  bot: Fighter,
  brain: Brain,
  around: Surroundings,
  dt: number,
  out: PlayerInput,
): void {
  const { body } = bot;
  out.moveX = out.moveY = 0;
  out.jump = out.fire = out.reload = out.cover = out.swap = false;
  out.use = false;
  out.fly = null;
  out.roll = 0;
  out.yaw = body.yaw;
  out.pitch = body.pitch;
  brain.think -= dt;
  brain.lost += dt;
  brain.trail += dt;
  brain.pause -= dt;
  brain.wobble += dt;
  brain.hideRest -= dt;
  brain.rollRest -= dt;
  if (tumbling(body.stance)) {
    return;
  }
  if (bot.sick || bot.feral) {
    stalk(bot, brain, around, dt, out);
    return;
  }
  const { trap = null } = around;
  if (trap && trap.since > TRAP.dawn && caught(trap, bot)) {
    escape(bot, brain, trap, around, dt, out);
    return;
  }
  const { turret = null } = around;
  const seat = manning({ turret }, bot) ? turret : null;
  if (brain.think <= 0) {
    brain.think += BOT.think;
    look(bot, brain, around);
    if (!seat) {
      scheme(bot, brain, around);
    }
  }
  if (seat) {
    serve(bot, brain, seat, around, dt, out);
    return;
  }
  if (brain.roll !== 0) {
    out.roll = brain.roll;
    brain.roll = 0;
    return;
  }
  const { enemy } = brain;
  if (enemy && brain.visible) {
    out.swap = prefersOther(bot, enemy);
  }
  if (enemy && brain.visible && busy(bot, enemy, brain, around)) {
    travel(bot, brain, around, dt, out);
  } else if (enemy && brain.hideout) {
    shelter(bot, enemy, brain.hideout, brain, around, dt, out);
  } else if (enemy && brain.visible && walled(bot, enemy, around.nav)) {
    // (une lame ne sert à rien d'ici : il fait le tour, ou il grimpe)
    brain.seen = 0;
    chase(bot, enemy, brain, around, dt, out);
  } else if (enemy && brain.visible) {
    fight(bot, enemy, brain, around, dt, out);
  } else {
    brain.seen = 0;
    // (personne à viser : il détend son arc)
    const { def, drawn } = bot.weapon;
    out.reload = low(bot.weapon, 4) || (drawn > 0 && !def.trap);
    travel(bot, brain, around, dt, out);
    if (def.trap) {
      // (une mine en main : il la jette à ses pieds, au hasard, et passe son chemin)
      out.fire = brain.rng() < dt * BOT.trapping;
      out.pitch = body.pitch + clamp(-0.9 - body.pitch, BOT.turn * dt);
    }
  }
}

/** Le plafond descend sur lui : il court à la sortie sans se retourner */
function escape(
  bot: Fighter,
  brain: Brain,
  trap: Trap,
  around: Surroundings,
  dt: number,
  out: PlayerInput,
): void {
  const { path } = brain;
  const { out: exit } = trap.spot;
  if (!exit) {
    jam(bot, trap, dt, out);
    return;
  }
  const last = path.at(-1);
  const { nav } = around;
  const goal = nav.near(exit.x, exit.y, exit.z);
  if (last !== goal || brain.at >= path.length) {
    leave(brain);
    brain.errand = null;
    nav.path(bot.body, exit, path);
    brain.at = Math.min(1, path.length);
  }
  const { blocks } = around;
  const { works } = around;
  follow(bot, brain, { nav, blocks, works }, dt, out, BOT.dash);
}

/** Une autre arme conviendrait mieux à cette distance ; jamais au milieu d'un geste */
function prefersOther(bot: Fighter, { body }: Fighter): boolean {
  const { weapon, bag } = bot;
  if (bag.length === 0 || weapon.drawn > 0 || weapon.reloading > 0) {
    return false;
  }
  const gap = Math.hypot(body.x - bot.body.x, body.z - bot.body.z);
  const now = worth(weapon.def, gap) + 0.1;
  return bag.some((one) => !dry(one) && worth(one.def, gap) > now);
}

/** Choisit l'adversaire visible le plus proche */
function look(bot: Fighter, brain: Brain, around: Surroundings): void {
  let best: Fighter | null = null;
  let least: number = BOT.sight;
  for (const other of around.fighters) {
    const foe = other !== bot && !allied(bot, other);
    if (!foe || !other.alive || other.safe > 0) {
      continue;
    }
    const gap = Math.hypot(
      other.body.x - bot.body.x,
      other.body.z - bot.body.z,
    );
    if (gap > BOOST.felt && hidden(other)) {
      continue;
    }
    // (il garde sa cible plutôt que d'hésiter entre deux)
    const weight =
      gap *
      (other === brain.enemy ? 0.7 : 1) *
      (other.human ? 0.75 : 1) *
      lureOf(other, around);
    if (weight < least && sees(bot, other, gap, around)) {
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
    if (around.chandelier || around.kettle) {
      const { cunning } = LEVELS[around.level];
      brain.prank = brain.rng() < BOT.prank * cunning;
    }
  }
  brain.enemy = best;
  brain.lost = 0;
  brain.lastX = best.body.x;
  brain.lastY = best.body.y;
  brain.lastZ = best.body.z;
  if (!brain.hideout && !busy(bot, best, brain, around)) {
    brain.path.length = 0;
  }
}

/** Il va chercher une arme, et personne ne l'inquiète assez pour s'arrêter */
function busy(
  bot: Fighter,
  { body }: Fighter,
  brain: Brain,
  around: Surroundings,
): boolean {
  const { errand, path, at } = brain;
  const { sand } = around;
  const duty = dutyOf(bot, around);
  // (chargé ou pressé, il ne se retourne pas au premier coup)
  const shaken = bot.hurtAge < 1 && !duty?.rush;
  if (!errand || errand.wait > 0 || at >= path.length || shaken) {
    brain.errand = null;
    return false;
  }
  const gap = Math.hypot(body.x - bot.body.x, body.z - bot.body.z);
  return (
    gap > (duty?.nerve ?? (sand && !sand.holder ? BOT.lure : BOT.errandUntil))
  );
}

/** Ruses : gagner un abri, ou surprendre d'une roulade */
function scheme(bot: Fighter, brain: Brain, around: Surroundings): void {
  const { rng, enemy } = brain;
  const { body, weapon } = bot;
  const { cunning } = LEVELS[around.level];
  if (!enemy) {
    return;
  }
  if (brain.hideout) {
    const gone = !enemy.alive || brain.lost > BOT.memory;
    // (contourné, l'abri ne protège plus)
    const useless = !shelters(brain.hideout, enemy.body, around.blocks);
    if (brain.hideFor <= 0 || gone || (brain.visible && useless)) {
      leave(brain);
      if (!gone && rng() < 0.5 * cunning) {
        tryRoll(bot, brain, around);
      }
    }
    return;
  }
  if (!brain.visible || busy(bot, enemy, brain, around)) {
    return;
  }
  const gap = Math.hypot(enemy.body.x - body.x, enemy.body.z - body.z);
  const urge =
    low(weapon, 2) || (weapon.reloading > 0 && !weapon.def.charge)
      ? 0.5
      : bot.health < BOT.ail
        ? 0.5
        : 0.1;
  // (une lame en main, il va au contact)
  const bold = weapon.def.melee === true;
  // (quand le temps est compté, se planquer coûte cher)
  const mode = around.rules?.mode ?? "solo";
  const thrift = mode === "countdown" || timely(mode) ? 0.25 : 1;
  if (!bold && brain.hideRest <= 0 && rng() < urge * cunning * thrift) {
    const spot = pickHideout(
      ...([body, enemy.body, around.hideouts, around.blocks] as const),
      BOT.hideReach,
    );
    if (spot) {
      brain.hideout = spot;
      brain.hideFor = between(rng, BOT.hideStay);
      brain.ducked = true;
      brain.phase = between(rng, BOT.duck);
      const { x, z } = spot.cover;
      around.nav.path(body, { x, y: spot.y, z }, brain.path);
      brain.at = Math.min(1, brain.path.length);
      return;
    }
    brain.hideRest = 1;
  }
  // Tenu en joue, ou tout juste touché : il s'esquive
  const x = body.x - enemy.body.x;
  const z = body.z - enemy.body.z;
  const aimed = Math.abs(wrap(Math.atan2(-x, -z) - enemy.body.yaw)) < 0.12;
  const chance = (aimed ? 0.07 : 0.015) + (bot.hurtAge < 1.2 ? 0.12 : 0);
  if (brain.rollRest <= 0 && gap > 3 && rng() < chance * cunning) {
    tryRoll(bot, brain, around);
  }
}

function leave(brain: Brain): void {
  brain.hideout = null;
  brain.hideRest = between(brain.rng, BOT.hideRest);
  brain.path.length = 0;
}

/** Prépare une roulade du côté libre, s'il y en a un */
function tryRoll(bot: Fighter, brain: Brain, { nav }: Surroundings): void {
  const { x, y, z, yaw } = bot.body;
  const start = nav.near(x, y, z);
  if (start < 0) {
    return;
  }
  const first = brain.rng() < 0.5 ? -1 : 1;
  for (const side of [first, -first] as const) {
    const far = side * (STANCE.rollLength + 0.3);
    const free = nav.straight(
      ...([nav.x(start), nav.height(start), nav.z(start)] as const),
      x + Math.cos(yaw) * far,
      z - Math.sin(yaw) * far,
    );
    if (free) {
      brain.roll = side > 0 ? 1 : -1;
      brain.rollRest = between(brain.rng, BOT.rollRest);
      // (il tire dès qu'il se relève)
      brain.react = Math.min(brain.react, 0.1);
      brain.pause = 0;
      return;
    }
  }
}

/** Court à son abri en faisant face, puis se cache et se montre tour à tour */
function shelter(
  bot: Fighter,
  enemy: Fighter,
  { cover }: Hideout,
  brain: Brain,
  around: Surroundings,
  dt: number,
  out: PlayerInput,
): void {
  const { body, weapon } = bot;
  brain.hideFor -= dt;
  if (brain.visible) {
    aim(bot, enemy, brain, around, dt, out);
  } else {
    brain.seen = 0;
    const x = brain.lastX - body.x;
    const z = brain.lastZ - body.z;
    turnTo(body.yaw, Math.atan2(-x, -z), dt, out);
    out.pitch += clamp(-body.pitch, 2 * dt);
    out.reload = low(weapon, 3) || weapon.drawn > 0;
  }
  if (body.stance.mode === "cover") {
    brain.phase -= dt;
    // (il finit de tirer à l'arc ; caché, il recharge avant de se montrer)
    const busy = weapon.drawn > 0 || (brain.ducked && weapon.reloading > 0);
    if (brain.phase <= 0 && !busy) {
      brain.ducked = !brain.ducked;
      brain.phase = between(brain.rng, brain.ducked ? BOT.duck : BOT.peek);
    }
    if (weapon.ammo === 0 || weapon.reloading > 0) {
      brain.ducked = true;
    }
    out.cover = brain.ducked;
    out.fire &&= !brain.ducked;
    return;
  }
  const { path } = brain;
  const { nav } = around;
  while (
    brain.at < path.length &&
    Math.hypot(
      nav.x(path[brain.at]!) - body.x,
      nav.z(path[brain.at]!) - body.z,
    ) < 0.35
  ) {
    brain.at++;
  }
  const cell = path[brain.at];
  const last = cell === undefined;
  const x = (last ? cover.x : nav.x(cell)) - body.x;
  const z = (last ? cover.z : nav.z(cell)) - body.z;
  const left = Math.hypot(x, z);
  if (Math.hypot(cover.x - body.x, cover.z - body.z) < 0.5) {
    out.cover = !body.stance.spent;
    brain.hideFor -= dt * 3;
  } else {
    // (il avance de côté ou à reculons, sans quitter l'adversaire des yeux)
    const sin = Math.sin(body.yaw);
    const cos = Math.cos(body.yaw);
    out.moveX = ((x * cos - z * sin) / left) * BOT.dash;
    out.moveY = ((-x * sin - z * cos) / left) * BOT.dash;
    out.jump = hops(body, brain, x, z, around.blocks, nav, out);
  }
}

/** La chaîne du lustre, si le lâcher sur l'autre est une bonne idée */
function chainOver(
  bot: Fighter,
  { body }: Fighter,
  { prank }: Brain,
  { chandelier: one, blocks }: Surroundings,
): Place | null {
  const { def } = bot.weapon;
  const { melee, trap, scope } = def;
  const straight = !melee && !trap && !scope && !flightOf(def, 1);
  if (!prank || one?.mode !== "hung" || !straight) {
    return null;
  }
  const from = ({ x, z }: Place) => Math.hypot(x - one.x, z - one.z);
  const low = Math.abs(body.y - one.floor) < 1;
  const safe = from(bot.body) > one.radius + 0.4 || bot.body.y > one.floor + 2;
  if (!low || !safe || from(body) > one.radius - 0.2) {
    return null;
  }
  const at = { x: one.x, y: one.y + LUSTRE.chain + 0.7, z: one.z };
  const eye = eyeOf(bot.body, spot);
  const [x, y, z] = [at.x - eye.x, at.y - eye.y, at.z - eye.z];
  const far = Math.hypot(x, y, z);
  const ray = { ...at, dx: -x / far, dy: -y / far, dz: -z / far };
  return castRay(ray, blocks, [], far) ? null : at;
}

/** Entre les yeux du monstre, si l'autre est dessous et lui non */
function kettleOver(
  bot: Fighter,
  { body }: Fighter,
  { prank }: Brain,
  { kettle, blocks }: Surroundings,
): Place | null {
  const { def } = bot.weapon;
  const straight =
    !def.melee && !def.trap && !def.scope && !flightOf(def, 1) && !def.wide;
  if (!prank || kettle?.mode !== "ready" || !straight) {
    return null;
  }
  if (!inSteam(kettle, body, -0.5) || inSteam(kettle, bot.body, 0.8)) {
    return null;
  }
  const { eye: at, body: skin } = kettle.spot;
  const eye = eyeOf(bot.body, spot);
  const [x, y, z] = [at.x - eye.x, at.y - eye.y, at.z - eye.z];
  const far = Math.hypot(x, y, z);
  const ray = { ...eye, dx: x / far, dy: y / far, dz: z / far };
  // (sa propre peau est juste derrière : elle ne compte pas)
  const wall = castRay(ray, blocks, [], far);
  return wall && wall.z > skin.max[2] + 0.05 ? null : at;
}

/** Réutilisé pour chaque regard */
const spot = { x: 0, y: 0, z: 0 };

function sees(
  bot: Fighter,
  other: Fighter,
  gap: number,
  {
    blocks,
    clouds = [],
    doors = [],
    sight = Infinity,
  }: Pick<Surroundings, "blocks" | "clouds" | "doors" | "sight">,
): boolean {
  if (gap > sight) {
    return false;
  }
  const { body } = bot;
  // (un joueur caché derrière une caisse ne se voit pas)
  const { stance } = other.body;
  const eye = eyeOf(body, spot);
  const x = other.body.x + stance.leanX - eye.x;
  const y = eyeHeight(other.body) - 0.15 - eye.y;
  const z = other.body.z + stance.leanZ - eye.z;
  const off = Math.abs(wrap(Math.atan2(-x, -z) - body.yaw));
  const alert = gap < BOT.hearing || bot.hurtAge < 1;
  if (off > BOT.view && !alert) {
    return false;
  }
  const far = Math.hypot(x, y, z);
  if (far < 0.1) {
    return true;
  }
  const there = { x: eye.x + x, y: eye.y + y, z: eye.z + z };
  if (conceals(doors, eye, there) || (gap > 2 && hazy(clouds, eye, there))) {
    return false;
  }
  const ray = {
    ...{ x: eye.x, y: eye.y, z: eye.z },
    ...{ dx: x / far, dy: y / far, dz: z / far },
  };
  return !castRay(ray, blocks, [], far);
}

/** Suit l'adversaire et tire ; rend la distance qui les sépare */
function aim(
  bot: Fighter,
  enemy: Fighter,
  brain: Brain,
  around: Surroundings,
  dt: number,
  out: PlayerInput,
): number {
  const { rng, wobble } = brain;
  const { body, weapon } = bot;
  brain.seen += dt;
  brain.react -= dt;
  const eye = eyeOf(body, spot);
  const { drop: sunk, leanX, leanZ } = enemy.body.stance;
  const { grown = 1 } = enemy.body;
  const aimAt = around.twists?.headOnly ? SKULL : brain.aimAt;
  const high = aimAt / BODY.eye;
  let x = enemy.body.x + leanX * high - eye.x;
  let z = enemy.body.z + leanZ * high - eye.z;
  const gap = Math.hypot(x, z);
  const { melee, interval, range, trap, hold } = weapon.def;
  const blast = areaOf(weapon.def);
  const pull = pullOf(weapon.def);
  const thrown = flightOf(weapon.def, brain.draw);
  let fall = 0;
  if (thrown) {
    // (une flèche met du temps à arriver : il vise devant, et un peu plus haut)
    const flight = gap / thrown.speed;
    x += enemy.body.vx * flight;
    z += enemy.body.vz * flight;
    fall = (thrown.fall * (around.weight ?? 1) * flight * flight) / 2;
  }
  const chain =
    chainOver(bot, enemy, brain, around) ??
    kettleOver(bot, enemy, brain, around);
  if (chain) {
    eyeOf(body, spot);
    x = chain.x - eye.x;
    z = chain.z - eye.z;
  }
  const skill = LEVELS[around.level];
  const [wild, calm] = skill.error;
  // (une arme sur pied tremble moins)
  const braced = manning({ turret: around.turret ?? null }, bot) ? 0.5 : 1;
  const error =
    (calm + (wild - calm) * Math.max(0, 1 - brain.seen / BOT.settle)) * braced;
  const goalYaw = Math.atan2(-x, -z) + Math.sin(wobble * 2.3) * error;
  const drop = chain
    ? chain.y - eye.y
    : enemy.body.y + (aimAt - sunk * high) * grown - eye.y + fall;
  const goalPitch =
    Math.atan2(drop, chain ? Math.hypot(x, z) : gap) +
    Math.sin(wobble * 3.1 + 2) * error * 0.6;
  const left = turnTo(body.yaw, goalYaw, dt, out);
  out.pitch += clamp(goalPitch - body.pitch, BOT.turn * 0.6 * dt);

  // (une bombe lancée de trop près le blesserait aussi)
  const near =
    (blast ? gap > BOT.fuse : !melee || gap < range - 0.2) &&
    !mateAhead(bot, enemy, around, gap, blast);
  const ready = !trap && near && brain.react <= 0 && brain.pause <= 0;
  const steady = Math.abs(left) < (melee ? 0.3 : 0.08);
  const goal = melee ? brain.draw : Math.max(BOT.draw[0], brain.draw);
  if (pull && weapon.drawn < goal) {
    out.fire = weapon.drawn > 0 || ready;
  } else if (pull && !(steady && near)) {
    out.fire = true;
  } else if (pull || (ready && steady)) {
    out.fire = !pull;
    // (une arme automatique se tient : il ne souffle qu'après la rafale)
    if (!pull && interval < 0.15) {
      brain.burst -= dt;
      if (brain.burst > 0) {
        return gap;
      }
      brain.burst = between(rng, BOT.burst);
    }
    // (une lame : des coups vifs, et de temps en temps un coup armé à fond)
    brain.draw = melee
      ? rng() < BOT.heavy
        ? 1
        : 0.08
      : between(rng, BOT.draw);
    // (à deux revolvers, il tire plus souvent)
    const haste = melee ? 0.3 : hold === "pair" ? 0.6 : 1;
    brain.pause = between(rng, skill.pause) * haste;
    brain.aimAt = AIM_AT[Math.floor(rng() * AIM_AT.length)]!;
  }
  return gap;
}

/** Tir allié permis : un des siens est sur la ligne, ou trop près de l'explosion */
function mateAhead(
  bot: Fighter,
  enemy: Fighter,
  { fighters, rules }: Surroundings,
  gap: number,
  blast = 0,
): boolean {
  if (!rules?.friendly) {
    return false;
  }
  const { x, z, yaw } = bot.body;
  return fighters.some((mate) => {
    if (!mate.alive || !allied(bot, mate)) {
      return false;
    }
    const dx = mate.body.x - x;
    const dz = mate.body.z - z;
    const ahead = -dx * Math.sin(yaw) - dz * Math.cos(yaw);
    const aside = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw));
    const near = Math.hypot(
      mate.body.x - enemy.body.x,
      mate.body.z - enemy.body.z,
    );
    return (ahead > 0 && ahead < gap && aside < 0.7) || near < blast;
  });
}

function fight(
  bot: Fighter,
  enemy: Fighter,
  brain: Brain,
  around: Surroundings,
  dt: number,
  out: PlayerInput,
): void {
  const { rng } = brain;
  const { body } = bot;
  const gap = aim(bot, enemy, brain, around, dt, out);
  // Collé à un obstacle, en sortant de son abri : il s'en écarte d'abord
  if (!around.nav.walkable(body.x, body.z, body.y)) {
    const cell = around.nav.near(body.x, body.y, body.z);
    if (cell >= 0) {
      const x = around.nav.x(cell) - body.x;
      const z = around.nav.z(cell) - body.z;
      const far = Math.hypot(x, z) || 1;
      const sin = Math.sin(body.yaw);
      const cos = Math.cos(body.yaw);
      out.moveX = ((x * cos - z * sin) / far) * BOT.speed;
      out.moveY = ((-x * sin - z * cos) / far) * BOT.speed;
      return;
    }
  }

  brain.strafeFor -= dt;
  if (brain.strafeFor <= 0) {
    brain.strafeFor = 0.6 + rng() * 1.2;
    brain.strafe = rng() < 0.2 ? 0 : rng() < 0.5 ? -1 : 1;
    brain.hop = rng() < 0.12;
  }
  out.jump = brain.hop;
  brain.hop = false;
  const { melee } = bot.weapon.def;
  const blast = areaOf(bot.weapon.def);
  const [close, away] =
    enemy.sick || (enemy.giant && !melee)
      ? BOT.wary
      : melee
        ? [BOT.contact - 0.4, BOT.contact]
        : [BOT.near + blast * 0.75, BOT.far + blast * 0.75];
  const scared =
    (enemy.sick && gap < BOT.panic) ||
    (enemy.giant && !melee && gap < BOT.dread);
  const top = melee || scared ? BOT.charge : BOT.speed;
  const ahead = gap > away ? 1 : gap < close ? -1 : 0;
  // (jamais dans un mur ni dans le vide)
  const sin = Math.sin(body.yaw);
  const cos = Math.cos(body.yaw);
  const free = (right: number, front: number) =>
    around.nav.straight(
      ...([body.x, body.y, body.z] as const),
      body.x + (right * cos - front * sin) * 0.9,
      body.z + (-right * sin - front * cos) * 0.9,
    );
  if (brain.strafe !== 0 && !free(brain.strafe, 0)) {
    brain.strafe = free(-brain.strafe, 0) ? -brain.strafe : 0;
  }
  out.moveX = brain.strafe * BOT.speed;
  out.moveY = ahead !== 0 && free(0, ahead) ? ahead * top : 0;
  const pace = Math.hypot(out.moveX, out.moveY);
  if (pace > top) {
    out.moveX *= top / pace;
    out.moveY *= top / pace;
  }
}

/** Où aller quand il ne voit personne : au hasard, ou du côté d'un adversaire */
function wander(
  bot: Fighter,
  fighters: readonly Fighter[],
  { nav, climb = 0 }: Surroundings,
  rng: Rng,
): number {
  let cell = nav.anywhere(rng);
  if (rng() > BOT.flair) {
    // (les étages sont petits : sans cela, presque personne n'y monterait)
    const elsewhere = climb > 0 && rng() < climb ? 14 : 0;
    const { y } = bot.body;
    for (let i = 0; i < elsewhere && Math.abs(nav.height(cell) - y) < 2; i++) {
      cell = nav.anywhere(rng);
    }
    return cell;
  }
  const others = fighters.filter(
    (f) => f !== bot && f.alive && !allied(bot, f),
  );
  const prey = others[Math.floor(rng() * others.length)];
  // (à quelques mètres près : il a entendu quelque chose par là)
  const near = prey
    ? nav.near(
        prey.body.x + (rng() - 0.5) * 8,
        prey.body.y,
        prey.body.z + (rng() - 0.5) * 8,
      )
    : -1;
  return near >= 0 ? near : cell;
}

/** L'envie d'une balade, là où personne ne va */
function stroll(
  bot: Fighter,
  brain: Brain,
  { nav, nooks }: Surroundings,
): Brain["tour"] {
  const { rng, tour } = brain;
  const { x, y, z } = bot.body;
  const done =
    tour && Math.hypot(tour.x - x, tour.z - z) < 2 && Math.abs(tour.y - y) < 1;
  if (tour && !done) {
    return tour;
  }
  brain.tour = null;
  const secret = nooks && !bot.giant ? nooks.peek(rng, x, y, z) : -1;
  if (nooks && !bot.giant && (secret >= 0 || rng() < BOT.stroll)) {
    const cell = secret >= 0 ? secret : nooks.quiet(rng, y);
    const [px, pz] = [nav.x(cell), nav.z(cell)];
    brain.tour = { x: px, y: nav.height(cell), z: pz, wait: 0 };
  }
  return brain.tour;
}

/** Près de celui que personne n'a touché depuis longtemps, à son étage ; -1 sinon */
function lair(
  bot: Fighter,
  fighters: readonly Fighter[],
  nav: Nav,
  rng: Rng,
): number {
  const calm = ({ since, hurtAge }: Fighter) => Math.min(since, hurtAge);
  let prey: Fighter | null = null;
  for (const f of fighters) {
    const foe = f !== bot && f.alive && !allied(bot, f);
    if (foe && calm(f) > (prey ? calm(prey) : BOT.calm)) {
      prey = f;
    }
  }
  if (!prey || rng() > BOT.hunt) {
    return -1;
  }
  const { x, y, z } = prey.body;
  return nav.near(x + (rng() - 0.5) * 4, y, z + (rng() - 0.5) * 4);
}

/** Une arme qui l'intéresse, là, et qu'il peut prendre sans grimper */
function handy(bot: Fighter, { x, y, z, wait, gives }: Pickup, nav: Nav) {
  if (wait > 0 || !wants(bot, gives)) {
    return false;
  }
  const cell = nav.near(x, y, z);
  return cell >= 0 && Math.abs(nav.height(cell) - y) < 0.5;
}

/** L'arme piégée : il la laisse aux curieux */
const baited = ({
  pickups,
  trap,
}: Pick<Surroundings, "pickups" | "trap">): Pickup | undefined =>
  trap ? pickups[trap.spot.pickup] : undefined;

/** En chemin, une arme tout près et tout droit : il fait le détour */
function glimpse(
  bot: Fighter,
  brain: Brain,
  around: Pick<Surroundings, "nav" | "pickups" | "trap">,
): void {
  const { x, y, z } = bot.body;
  // (en balade, il a le temps)
  const pressed = brain.errand && brain.errand !== brain.tour;
  if (pressed || brain.enemy || bot.vip) {
    return;
  }
  for (const p of around.pickups) {
    if (
      Math.hypot(p.x - x, p.z - z) < BOT.detour &&
      Math.abs(p.y - y) < 1 &&
      p !== baited(around) &&
      // (pas pour refaire le plein : il n'arriverait jamais nulle part)
      !owned(bot, p.gives) &&
      handy(bot, p, around.nav) &&
      around.nav.straight(x, y, z, p.x, p.z) &&
      around.nav.path(bot.body, p, brain.path)
    ) {
      brain.errand = p;
      brain.at = Math.min(1, brain.path.length);
      return;
    }
  }
}

/** Une arme au sol qui lui fait envie ; celles posées sur des caisses, il les ignore */
function temptation(
  bot: Fighter,
  around: Pick<Surroundings, "pickups" | "nav" | "trap">,
  rng: Rng,
): Pickup | null {
  const { pickups, nav } = around;
  const bait = baited(around);
  if (rng() > BOT.greed) {
    return null;
  }
  const free = pickups.filter(
    (p) => !p.loot && p !== bait && handy(bot, p, nav),
  );
  // (de deux qui lui plaisent, la plus proche)
  const far = ({ x, z }: Pickup) => Math.hypot(x - bot.body.x, z - bot.body.z);
  const any = () => free[Math.floor(rng() * free.length)] ?? null;
  const [a, b] = [any(), any()];
  return a && b && far(b) < far(a) ? b : a;
}

/** Le soin le plus proche s'il est blessé, sinon parfois une armure */
function remedy(
  bot: Fighter,
  kits: readonly Kit[],
  nav: Nav,
  rng: Rng,
): Kit | null {
  const ill = bot.health < BOT.ail;
  if (bot.giant || bot.vip) {
    return null;
  }
  if (!ill && (bot.armor > BOT.bare || rng() > BOT.shield)) {
    return null;
  }
  const kind = ill ? "health" : "armor";
  const { x, z } = bot.body;
  let best: Kit | null = null;
  let least = Infinity;
  for (const kit of kits) {
    const far = Math.hypot(kit.x - x, kit.z - z);
    if (kit.gives === kind && kit.wait === 0 && needs(bot, kind)) {
      const cell = nav.near(kit.x, kit.y, kit.z);
      // (celui du toit de la chapelle demande de sauter)
      const high = cell < 0 || Math.abs(nav.height(cell) - kit.y) > 0.5;
      if (far < least && !high) {
        best = kit;
        least = far;
      }
    }
  }
  return best;
}

/** Il saute : devant l'obstacle à chevaucher, au pied du rebord, puis à portée de main */
function hops(
  { x, y, z, yaw, grounded }: Fighter["body"],
  brain: Brain,
  dirX: number,
  dirZ: number,
  blocks: readonly Block[],
  nav: Nav,
  out: PlayerInput,
): boolean {
  if (!leaps(brain, nav)) {
    return false;
  }
  const { path, at } = brain;
  const p = { x, y, z };
  out.hoist = nav.hoists(path[at - 1]!, path[at]!);
  if (!out.hoist) {
    return findVault(p, dirX, dirZ, blocks) !== null;
  }
  const [low, high] = grounded ? [BODY.stride, nav.high] : [];
  const [frontX, frontZ] = [-Math.sin(yaw), -Math.cos(yaw)];
  return findLedge(p, frontX, frontZ, blocks, low, high) !== null;
}

/** La prochaine case est de l'autre côté d'un obstacle à chevaucher, ou au-dessus */
const leaps = ({ path, at }: Brain, nav: Nav): boolean =>
  at > 0 && at < path.length && nav.leaps(path[at - 1]!, path[at]!);

/** Va là où l'adversaire a disparu, sinon se promène */
function travel(
  bot: Fighter,
  brain: Brain,
  around: Surroundings,
  dt: number,
  out: PlayerInput,
): void {
  const { nav, kits, fighters } = around;
  const { body } = bot;
  const { path } = brain;
  const { sand } = around;
  if (busyHolding(bot, around)) {
    // (il surveille les alentours en attendant que la zone soit prise)
    path.length = 0;
    out.yaw = body.yaw + dt * 1.4;
    out.pitch += clamp(-body.pitch, 2 * dt);
    return;
  }
  brain.stray -= dt;
  if (brain.stray > 0 && !drowning(body, nav, around)) {
    turnTo(body.yaw, brain.veer, dt, out);
    out.moveY = BOT.speed;
    out.jump = true;
    return;
  }
  const { errand } = brain;
  const duty = brain.trail > BOT.chase ? dutyOf(bot, around) : null;
  if (
    duty &&
    errand &&
    Math.hypot(errand.x - duty.x, errand.z - duty.z) >
      duty.around + BOT.astray &&
    !leaps(brain, nav)
  ) {
    // (son rôle a changé, ou ce qu'il suit a bougé)
    path.length = 0;
  }
  if (
    sand &&
    sand.holder !== bot &&
    errand &&
    brain.trail > BOT.chase &&
    Math.hypot(errand.x - sand.x, errand.z - sand.z) > BOT.astray
  ) {
    path.length = 0;
  }
  const there = brain.at >= path.length;
  if (there && brain.whim >= 0 && around.works) {
    if (tinker(bot, brain, around.works, dt, out)) {
      return;
    }
  }
  if (there) {
    const rush = dutyOf(bot, around)?.rush === true;
    const cure = rush ? null : remedy(bot, kits, nav, brain.rng);
    const call = cure ? null : callOf(bot, around, brain.rng);
    const chase =
      !cure && !call && brain.enemy !== null && brain.lost < BOT.memory;
    brain.enemy = null;
    // (avec la seule arme du départ, s'équiper d'abord)
    const keen = !call || (!rush && brain.rng() < BOT.arming);
    const { next } = brain;
    const idle = !cure && !call && !chase && !bot.vip;
    const look = idle ? (next ?? curiosity(bot, brain, around)) : null;
    const tour = idle && !look ? stroll(bot, brain, around) : null;
    const poor =
      !bot.vip &&
      !chase &&
      !cure &&
      !look &&
      !tour &&
      keen &&
      bot.bag.length === 0;
    const arm = poor ? temptation(bot, around, brain.rng) : null;
    const quest = call && !arm ? { ...call, wait: 0 } : null;
    const set = chase || cure || arm || quest || look || tour;
    const post = set ? null : vacancy(around, brain.rng);
    const den = set || post ? -1 : lair(bot, fighters, nav, brain.rng);
    const free = !set && !post && den < 0;
    brain.next = null;
    const cell = free ? wander(bot, fighters, around, brain.rng) : den;
    const treat =
      set || bot.vip ? null : craving(bot, around.boosts ?? [], nav, brain.rng);
    const bait =
      cure ??
      treat ??
      tour ??
      arm ??
      quest ??
      post ??
      (free ? temptation(bot, around, brain.rng) : null);
    brain.errand = bait;
    const goal = chase
      ? { x: brain.lastX, y: brain.lastY, z: brain.lastZ }
      : (bait ??
        look ?? { x: nav.x(cell), y: nav.height(cell), z: nav.z(cell) });
    const known = nav.path(body, goal, path);
    brain.whim = known ? brain.whim : -1;
    brain.tour = known ? brain.tour : null;
    if (!known && cure) {
      // (hors d'atteinte d'ici : il part ailleurs, et réessaiera)
      const far = wander(bot, fighters, around, brain.rng);
      const away = { x: nav.x(far), y: nav.height(far), z: nav.z(far) };
      nav.path(body, away, path);
      brain.errand = null;
    }
    brain.at = brain.careful > 0 ? 0 : Math.min(1, path.length);
    // (déjà coincé : le temps de se mettre en route, avant de le croire encore)
    brain.markFor = brain.balked ? 1 : 0;
    brain.markX = brain.balked ? body.x : brain.markX;
    brain.markZ = brain.balked ? body.z : brain.markZ;
    brain.trail = 0;
  }
  const pace = dutyOf(bot, around)?.rush ? BOT.dash : BOT.speed;
  follow(bot, brain, around, dt, out, pace);
}

/** La tourelle est libre, et l'envie lui prend d'y aller */
function vacancy({ turret }: Surroundings, rng: Rng) {
  if (!turret?.live || turret.by || rng() > BOT.gunner) {
    return null;
  }
  const { x, y, z } = turret;
  return { x, y, z, wait: 0 };
}

/** Contaminé, ou de la horde : il va droit sur le vivant le plus proche */
function stalk(
  bot: Fighter,
  brain: Brain,
  around: Surroundings,
  dt: number,
  out: PlayerInput,
): void {
  const prey = preyOf(bot, around.fighters);
  if (prey) {
    chase(bot, prey, brain, around, dt, out);
  }
}

/** Une lame en main, et l'adversaire en vue mais hors d'atteinte : perché, ou derrière un muret */
function walled(
  { body, weapon }: Fighter,
  { body: other }: Fighter,
  nav: Nav,
): boolean {
  const { x, y, z } = other;
  const level = Math.abs(y - body.y) < 1.5;
  const near = Math.hypot(x - body.x, z - body.z) < BOT.contact;
  return (
    weapon.def.melee === true &&
    !(near && level) &&
    !nav.straight(body.x, body.y, body.z, x, z, nav.heightAt(x, z, y))
  );
}

/** Tout droit si c'est libre, sinon par le chemin, en se hissant s'il le faut */
function chase(
  bot: Fighter,
  prey: Fighter,
  brain: Brain,
  around: Surroundings,
  dt: number,
  out: PlayerInput,
): void {
  const { nav, blocks, waters } = around;
  const { body } = bot;
  const { path } = brain;
  const { x, y, z } = prey.body;
  const gap = Math.hypot(x - body.x, z - body.z);
  const level = Math.abs(y - body.y) < 1;
  if (
    gap < 9 &&
    level &&
    nav.straight(body.x, body.y, body.z, x, z, nav.heightAt(x, z, y))
  ) {
    path.length = 0;
    // (il court en crochets, pour ne pas s'offrir aux tirs)
    const wild = gap > 3 && !bot.feral ? Math.sin(brain.wobble * 4) * 0.5 : 0;
    // (mais au bord d'un lac, tout droit)
    const sway = !waters || beside(bot, nav, Math.sign(wild)) ? wild : 0;
    const left = turnTo(body.yaw, Math.atan2(body.x - x, body.z - z), dt, out);
    out.moveY = BOT.stalk * Math.max(0.15, Math.cos(left));
    out.moveX = sway;
    return;
  }
  // (pas au pied d'un muret : il oublierait de l'enjamber)
  const late = brain.trail > BOT.chase && !leaps(brain, nav);
  if (brain.at >= path.length || late) {
    nav.path(body, prey.body, path);
    brain.at = Math.min(1, path.length);
    brain.trail = 0;
  }
  const { works } = around;
  follow(bot, brain, { nav, blocks, works }, dt, out, BOT.stalk);
}

/** De ce côté (1 : à sa droite), ni mur, ni vide, ni eau profonde */
function beside({ body }: Fighter, nav: Nav, side: number): boolean {
  const { x, y, z, yaw } = body;
  const [far, sin, cos] = [side * 0.9, Math.sin(yaw), Math.cos(yaw)];
  return nav.straight(x, y, z, x + cos * far, z - sin * far);
}

/** Devant lui, une eau trop profonde pour y marcher */
function drowning(
  { x, y, z, yaw }: Fighter["body"],
  nav: Nav,
  { waters }: Pick<Surroundings, "waters">,
): boolean {
  const [ax, az] = [x - Math.sin(yaw) * 1.4, z - Math.cos(yaw) * 1.4];
  return depthAt({ waters }, ax, -Infinity, az) > 0 && !nav.walkable(ax, az, y);
}

/** Avance le long de son chemin */
export function follow(
  bot: Fighter,
  brain: Brain,
  around: Pick<Surroundings, "nav" | "blocks"> & Partial<Surroundings>,
  dt: number,
  out: PlayerInput,
  pace: number,
): void {
  const { nav, blocks } = around;
  const { body } = bot;
  const { path } = brain;
  if (brain.at >= path.length || crossing(bot, brain, around, dt, out)) {
    return;
  }
  // Coupe les virages : la case la plus lointaine atteignable tout droit
  brain.careful -= dt;
  const ahead = brain.careful > 0 ? 0 : 5;
  // (jamais au-delà d'un téléporteur ou d'une plateforme à prendre)
  const link = linkAhead(brain, nav)?.at ?? Infinity;
  // (au bord d'un trou, sa case est déjà celle d'en bas : il lui reste à tomber)
  const below = nav.heightAt(body.x, body.z, body.y);
  const brim = body.grounded && body.y - below > 1;
  let most = brim ? 0 : Math.min(path.length - 1, brain.at + ahead, link);
  // (ni au-delà d'un obstacle à franchir : l'autre côté peut être à un autre étage)
  for (let i = Math.max(1, brain.at); i <= most; i++) {
    if (nav.leaps(path[i - 1]!, path[i]!)) {
      most = i - 1;
    }
  }
  for (let i = most; i > brain.at; i--) {
    if (
      // (jamais par-dessus un trou où il faut tomber)
      !(brain.balked && drops(path, brain.at, i, nav)) &&
      nav.straight(
        ...([body.x, body.y, body.z] as const),
        ...([nav.x(path[i]!), nav.z(path[i]!), nav.height(path[i]!)] as const),
      )
    ) {
      brain.at = i;
      break;
    }
  }
  const cell = path[brain.at]!;
  let x = nav.x(cell) - body.x;
  let z = nav.z(cell) - body.z;
  const above = body.y - nav.height(cell) > 1;
  const hole = brain.balked && above;
  if (hole) {
    // (il est plus large que cette case : il avance encore, jusqu'à tomber)
    const last = path[brain.at - 1] ?? cell;
    x += (nav.x(cell) - nav.x(last)) * 0.9;
    z += (nav.z(cell) - nav.z(last)) * 0.9;
  }
  const far = Math.hypot(x, z);
  // (il n'y est pas tant qu'il n'est pas tombé)
  if (!above && far < 0.3 && brain.at !== link) {
    brain.at++;
  }
  // Une fenêtre ou une rambarde sur son chemin : il la chevauche
  out.jump = hops(body, brain, x, z, blocks, nav, out);
  const left = turnTo(body.yaw, Math.atan2(-x, -z), dt, out);
  out.pitch += clamp(-body.pitch, 2 * dt);
  // (il ralentit pour tourner)
  const gentle = hole ? Math.min(1, 0.12 + far) : 1;
  out.moveY = pace * gentle * Math.max(hole ? 0 : 0.15, Math.cos(left));

  // (planté là par son propre geste, il n'est pas coincé)
  brain.markFor -= body.pace > 0 ? dt : 0;
  if (brain.markFor <= 0) {
    if (around.pickups) {
      const { pickups, trap } = around;
      glimpse(bot, brain, { nav, pickups, trap });
    }
    const moved = Math.hypot(body.x - brain.markX, body.z - brain.markZ);
    if (moved < 0.4) {
      out.jump = true;
      path.length = 0;
      // (une fois passe ; deux de suite, il se méfie)
      if (++brain.balks > 1) {
        brain.careful = 2.5;
        brain.balked = true;
      }
    }
    if (moved >= 0.4) {
      brain.balks = 0;
    } else if (brain.balks > 2) {
      // (rien n'y fait : il s'écarte au hasard, et repartira de là)
      brain.balks = 0;
      brain.stray = 0.8;
      brain.veer = brain.rng() * Math.PI * 2;
    }
    brain.markFor = 1;
    brain.markX = body.x;
    brain.markZ = body.z;
  }
}

/** Entre ces deux cases du chemin, on tombe d'un étage */
function drops(
  path: readonly number[],
  from: number,
  to: number,
  nav: Nav,
): boolean {
  for (let i = Math.max(1, from); i <= to; i++) {
    if (nav.height(path[i - 1]!) - nav.height(path[i]!) > 1) {
      return true;
    }
  }
  return false;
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
