import { settle } from "./countdown";
import { rouse, severs } from "./horde";
import { WEAPONS } from "./armory";
import { LAST, equip, give } from "./arsenal";
import { explode } from "./blast";
import { Arrow, Dart, damageOf, loose } from "./arrows";
import type { Fighter } from "./fighter";
import { revive } from "./fighter";
import { applyCar, packCar, shootCars } from "./cars";
import { snap, tryChain } from "./chandelier";
import { annoy, tryKettle } from "./kettle";
import { free, spring, tryPulley } from "./trap";
import { setDoor } from "./doors";
import { shatter, shootGlass } from "./glass";
import { provoke } from "./cats";
import { TURRET_GUN, dismount } from "./turret";
import { plunge } from "./abyss";
import { shootProps } from "./props";
import { LIFT, setMine, shootMines, trigger } from "./mines";
import { useBoost } from "./boosts";
import { useKit } from "./kits";
import { lay, take } from "./pickups";
import { fetched, plant } from "./quiver";
import { neckOf } from "./neck";
import { PERKS } from "./perks";
import { clampPitch } from "./player";
import type { Mode } from "./stance";
import { damageAt, flightOf, heft } from "./weapon";
import {
  ShotHit,
  World,
  WorldEvent,
  collapse,
  gush,
  hurt,
  sightOf,
  wound,
} from "./world";
import { shootSwitches } from "./switches";
import { applyLife, isLifeNews, packLife } from "./wire-life";
import { applyHorde, isHordeNews, packHorde } from "./wire-horde";
import { applyQuest, isQuestNews, packQuest } from "./wire-quests";
import { applyState, packState } from "./wire-modes";
import { applyRival, isRivalNews, packRival } from "./wire-rivals";
import { applyWork } from "./wire-works";
import type { Zone } from "./zones";

/**
 * La partie en listes de nombres, pour le réseau. Tout ce qui arrive est vérifié
 * avant de toucher au monde : un message abîmé est ignoré.
 */

const MODES: readonly Mode[] = [
  ...(["stand", "crouch", "slide", "cover", "roll", "vault"] as const),
];
const ZONE_LIST: readonly Zone[] = ["head", "torso", "arm", "leg", "foot"];

/** Position et posture de quelqu'un : de quoi le dessiner et le viser */
export type Pose = readonly number[];
const POSE = 17;

const isNumber = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);

const round = (v: number) => Math.round(v * 1000) / 1000;

export function packPose({ body, weapon, aim }: Fighter): Pose {
  const { x, y, z, vx, vz, grounded, stance } = body;
  // (au casque, les autres le voient pointer son arme là où va la main)
  const hand = weapon.def.melee ? null : aim;
  const yaw = hand ? Math.atan2(-hand.dx, -hand.dz) : body.yaw;
  const pitch = hand ? clampPitch(Math.asin(hand.dy)) : body.pitch;
  const { mode, hidden, side, drop, leanX, leanZ, cover } = stance;
  const flags = (grounded ? 1 : 0) + (hidden ? 2 : 0) + (side > 0 ? 4 : 0);
  return [
    ...[x, y, z, yaw, pitch, vx, vz, MODES.indexOf(mode), flags],
    ...[drop, leanX, leanZ, cover?.hide ?? 0, weapon.reloading],
    ...[weapon.drawn, WEAPONS.indexOf(weapon.def), cover?.peek ?? 0],
  ].map(round);
}

export const isPose = (value: unknown): value is Pose =>
  Array.isArray(value) &&
  value.length === POSE &&
  value.every((v) => typeof v === "number" && Math.abs(v) < 1e4);

/** Prend en main l'arme annoncée par un autre appareil, s'il la porte bien */
export function hold(fighter: Fighter, at: unknown): boolean {
  // (à la tourelle, qui n'est dans aucune liste : il la garde jusqu'à ce qu'il se lève)
  if (fighter.weapon.def === TURRET_GUN) {
    return at === -1;
  }
  const def = isNumber(at) ? WEAPONS[at] : undefined;
  // (à court de munitions, chacun sort la sienne)
  if (def === LAST) {
    give(fighter, def);
  }
  return equip(fighter, def);
}

/** Au-delà, c'est une réapparition : on ne glisse pas jusque-là (m) */
const JUMP = 1.5;

const angle = (a: number, b: number, k: number) => {
  const gap = b - a;
  return a + (gap - Math.PI * 2 * Math.round(gap / (Math.PI * 2))) * k;
};

/** Place quelqu'un entre deux poses reçues ; `k` : de 0 à 1 */
export function applyPose(
  fighter: Fighter,
  from: Pose,
  to: Pose,
  k: number,
): void {
  const { body } = fighter;
  const far = Math.hypot(to[0]! - from[0]!, to[2]! - from[2]!) > JUMP;
  const t = far ? 1 : k;
  const mid = (i: number) => from[i]! + (to[i]! - from[i]!) * t;
  body.x = mid(0);
  body.y = mid(1);
  body.z = mid(2);
  body.yaw = angle(from[3]!, to[3]!, t);
  body.pitch = mid(4);
  body.vx = mid(5);
  body.vz = mid(6);
  const now = t < 0.5 ? from : to;
  const flags = now[8]!;
  const { stance } = body;
  body.grounded = (flags & 1) !== 0;
  stance.mode = MODES[now[7]!] ?? "stand";
  stance.hidden = (flags & 2) !== 0;
  stance.side = (flags & 4) !== 0 ? 1 : -1;
  stance.drop = mid(9);
  stance.leanX = mid(10);
  stance.leanZ = mid(11);
  const hide = now[12]!;
  if (hide === 0) {
    stance.cover = null;
  } else if (stance.cover?.hide !== hide || stance.cover.peek !== now[16]) {
    const { x, z } = body;
    stance.cover = { x, z, hide, peek: now[16]!, leanX: 0, leanZ: 0 };
  }
  // (une arme qu'on ne lui connaît pas encore : la nouvelle va arriver)
  hold(fighter, now[15]);
  const { weapon } = fighter;
  weapon.reloading = now[13]!;
  weapon.drawn = mid(14);
}

/** Ce qu'un tir a touché : qui, où, puis le point et sa normale */
export type WireHit = readonly number[];
const HIT = 11;

export function packHit(world: World, hit: ShotHit | null): WireHit | null {
  if (!hit) {
    return null;
  }
  const { fighter, zone, side, block, t, x, y, z, nx, ny, nz } = hit;
  return [
    fighter?.id ?? -1,
    zone ? ZONE_LIST.indexOf(zone) : -1,
    side === "R" ? 1 : 0,
    block ? world.room.blocks.indexOf(block) : -1,
    ...[t, x, y, z, nx, ny, nz].map(round),
  ];
}

export function readHit(world: World, value: unknown): ShotHit | null {
  const ok =
    Array.isArray(value) &&
    value.length === HIT &&
    value.every((v) => typeof v === "number" && Number.isFinite(v));
  if (!ok) {
    return null;
  }
  const [who, zoneAt, right, blockAt, t, x, y, z, nx, ny, nz] = value as [
    ...[number, number, number, number, number, number],
    ...[number, number, number, number, number],
  ];
  const fighter = world.fighters[who] ?? null;
  const zone = fighter ? (ZONE_LIST[zoneAt] ?? null) : null;
  return {
    ...{ t, x, y, z, nx, ny, nz, fighter, zone, target: null },
    ...{ side: right ? "R" : "L", block: world.room.blocks[blockAt] ?? null },
    bull: zone === "head",
  };
}

/** Force annoncée d'un coup, ramenée entre 0 et 1 */
const powerOf = (value: unknown): number =>
  isNumber(value) ? Math.min(1, Math.max(0, value)) : 0;

/** Écart accepté entre le point annoncé et le corps vu par l'hôte (m) */
const DOUBT = 2;

/**
 * Le tir d'un joueur à distance, tel qu'il l'a vu chez lui. L'hôte lui fait
 * confiance si c'est plausible, puis décide des dégâts.
 */
export function claimShot(
  world: World,
  by: Fighter,
  value: unknown,
  power: unknown,
  emit: (event: WorldEvent) => void,
): void {
  // (contaminé, il n'a plus que ses mains)
  if (!by.alive || by.sick || world.match?.over) {
    return;
  }
  const hit = readHit(world, value);
  const { weapon } = by;
  const { def } = weapon;
  weapon.power = powerOf(power);
  emit({ type: "shot", by, hit, down: false });
  const eye = sightOf(by);
  gush(world, by, emit);
  if (hit) {
    // (vers le point qu'il a vu, pas vers là où il regarde maintenant)
    const [x, y, z] = [hit.x - eye.x, hit.y - eye.y, hit.z - eye.z];
    const length = Math.hypot(x, y, z) || 1;
    const way = { dx: x / length, dy: y / length, dz: z / length };
    tryChain(world, by, { ...eye, ...way }, length, emit);
    tryKettle(world, by, { ...eye, ...way }, length, emit);
    tryPulley(world, by, { ...eye, ...way }, length, emit);
    shootSwitches(world, by, { ...eye, ...way }, length, emit);
    shootGlass(world, by, { ...eye, ...way }, length, emit);
    shootProps(world, by, { ...eye, ...way }, length, emit);
    provoke(world, by, { ...eye, ...way }, length, emit);
    shootMines(world, { ...eye, ...way }, length, emit);
    if (!def.melee) {
      const force = damageAt(def, length) * heft(def, weapon.power);
      shootCars(world, by, { ...eye, ...way }, length, force, emit);
    }
  } else {
    tryChain(world, by, eye, def.range, emit);
    tryKettle(world, by, eye, def.range, emit);
    tryPulley(world, by, eye, def.range, emit);
    shootSwitches(world, by, eye, def.range, emit);
    shootGlass(world, by, eye, def.range, emit);
    shootProps(world, by, eye, def.range, emit);
    provoke(world, by, eye, def.range, emit);
    shootMines(world, eye, def.range, emit);
  }
  plant(world, def, eye, hit);
  // (la distance est mesurée ici : l'annonce ne peut pas la raccourcir)
  const far = hit ? Math.hypot(hit.x - by.body.x, hit.z - by.body.z) : 0;
  if (far < def.range + DOUBT) {
    const damage = damageAt(def, far) * heft(def, weapon.power);
    claimHit(world, by, hit, damage, emit);
  }
}

function claimHit(
  world: World,
  by: Fighter,
  hit: ShotHit | null,
  damage: number,
  emit: (event: WorldEvent) => void,
): void {
  const who = hit?.fighter;
  if (!hit || !who || !hit.zone || who === by) {
    return;
  }
  const { x, y, z, stance } = who.body;
  const gap = Math.hypot(hit.x - x - stance.leanX, hit.z - z - stance.leanZ);
  const up = hit.y - y;
  // (un cou étiré se touche loin de son corps)
  const far = neckOf(who) ? PERKS.stretch.far : 0;
  if (gap < DOUBT + far && up > -DOUBT && up < DOUBT + 1.8 + far / 3) {
    hurt(world, who, by, hit.zone, hit.side, damage, emit);
  }
}

/** Le départ d'une flèche : l'arme, son numéro, sa force, d'où et vers où */
export type WireArrow = readonly number[];
const ARROW = 9;

export const packArrow = (arrow: Arrow): WireArrow => {
  const { def, id, power, x, y, z, vx, vy, vz } = arrow;
  return [WEAPONS.indexOf(def), id, power, x, y, z, vx, vy, vz].map(round);
};

/** Fait partir ici la flèche d'un autre ; nul si l'annonce ne tient pas debout */
export function launch(
  world: World,
  by: Fighter,
  value: unknown,
  emit: (event: WorldEvent) => void,
): Dart | null {
  const ok =
    Array.isArray(value) && value.length === ARROW && value.every(isNumber);
  if (!ok) {
    return null;
  }
  const [at, id, force, x, y, z, vx, vy, vz] = value as [
    ...[number, number, number, number, number, number],
    ...[number, number, number],
  ];
  const speed = Math.hypot(vx, vy, vz);
  const near = Math.hypot(x - by.body.x, z - by.body.z) < DOUBT;
  if (speed < 1 || !near || !hold(by, at)) {
    return null;
  }
  const { def } = by.weapon;
  if (!flightOf(def, 1)) {
    return null;
  }
  const from = { x, y, z, dx: vx / speed, dy: vy / speed, dz: vz / speed };
  const power = Math.min(1, Math.max(def.charge?.least ?? 0, force));
  loose(world, by, from, power, emit, id);
  return { id, power, def, floor: by.body.y };
}

/** La flèche d'un joueur à distance a touché quelqu'un chez lui */
export function claimStrike(
  world: World,
  by: Fighter,
  dart: Dart,
  value: unknown,
  emit: (event: WorldEvent) => void,
): void {
  const hit = readHit(world, value);
  if (hit && !world.match?.over) {
    land(world, by, dart.id);
    emit({ type: "strike", by, arrow: dart, hit, down: false });
    const far = Math.hypot(hit.x - by.body.x, hit.z - by.body.z);
    const damage = damageOf(dart, hit.fighter?.body.y ?? dart.floor, far);
    claimHit(world, by, hit, damage, emit);
    explode(world, by, dart, hit, emit);
  }
}

/** Elle est arrivée : sa copie ne vole plus */
function land(world: World, by: Fighter, id: number): Dart | null {
  const arrow = world.arrows.find((a) => a.by === by && a.id === id);
  if (arrow) {
    arrow.live = false;
  }
  return arrow ?? null;
}

export type WireEvent = readonly [string, ...unknown[]];

/** Un événement à raconter aux autres ; nul s'il ne les regarde pas */
export function packEvent(world: World, event: WorldEvent): WireEvent | null {
  switch (event.type) {
    case "shot": {
      const { id, weapon } = event.by;
      return ["shot", id, packHit(world, event.hit), round(weapon.power)];
    }
    case "reload":
      return ["reload", event.by.id];
    case "loaded":
    case "click":
    case "swap":
      // (l'arme en main est dans la pose)
      return null;
    case "watch":
    case "blind":
      // (les ordinateurs sont hors service en ligne)
      return null;
    case "loose":
      return ["loose", event.by.id, packArrow(event.arrow)];
    case "strike":
      // (dans un mur, chacun le voit de lui-même)
      return event.hit.fighter
        ? ["strike", event.by.id, event.arrow.id, packHit(world, event.hit)]
        : null;
    case "hurt": {
      const { who, by, zone, side, crush, burn, cat, fall } = event;
      const right = side === "R" ? 1 : 0;
      const at = ZONE_LIST.indexOf(zone);
      const left = [who.health, who.armor].map(round);
      return [
        "hurt",
        who.id,
        by.id,
        at,
        right,
        ...left,
        crush ? 1 : burn ? 2 : cat ? 3 : fall ? 4 : 0,
      ];
    }
    case "respawn": {
      const { x, y, z, yaw } = event.who.body;
      return ["respawn", event.who.id, ...[x, y, z, yaw].map(round)];
    }
    case "pick":
    case "kit":
    case "boost":
      return [event.type, event.who.id, event.at];
    case "fetch": {
      const { who, def, x, y, z } = event;
      return ["fetch", who.id, WEAPONS.indexOf(def), ...[x, y, z].map(round)];
    }
    case "drop": {
      const { gives, x, y, z } = world.pickups[event.at]!;
      const what = WEAPONS.indexOf(gives);
      return ["drop", event.at, what, ...[x, y, z].map(round)];
    }
    case "snap":
    case "growl":
    case "spring":
    case "free":
      return [event.type, event.by.id];
    case "lunge":
      return ["lunge", event.at];
    case "expire":
      return ["expire", event.who.id];
    case "grab":
    case "spill":
    case "return":
    case "bank":
    case "crown":
    case "round":
      return packRival(world, event);
    case "seat":
    case "hiss":
    case "pounce":
    case "bound":
    case "scram":
      return packLife(event);
    case "take":
    case "lose":
    case "home":
    case "claim":
    case "infect":
      return packQuest(event);
    case "wave":
    case "calm":
    case "claw":
    case "stunt":
    case "howl":
    case "spit":
    case "splat":
    case "stumble":
    case "buffet":
    case "bow":
    case "drain":
    case "nip":
    case "daze":
    case "pool":
    case "crack":
    case "dangle":
    case "silk":
    case "snare":
    case "thud":
    case "offer":
    case "charm":
    case "seal":
    case "refuse":
    case "lapse":
    case "beg":
      return packHorde(event);
    case "crash":
    case "slam":
    case "behead":
      // (chacun le voit tomber de lui-même)
      return null;
    case "smash":
      // (chacun casse les siens)
      return null;
    case "ready":
    case "pop":
    case "gain":
    case "ring":
    case "mood":
    case "found":
    case "knock":
    case "wake":
    case "helmet":
    case "lens":
    case "can":
    case "radio":
      // (les défis se jouent seul)
      return null;
    case "plunge":
      return [
        ...(["plunge", event.who.id] as const),
        ...[event.by?.id ?? -1, event.wet ? 1 : 0],
      ];
    case "splash":
    case "bounce":
    case "burst":
    case "ignite":
    case "cloud":
    case "larsen":
      // (chacun le voit de lui-même)
      return null;
    case "mine": {
      const { x, y, z, nx, ny, nz } = world.mines[event.at]!;
      // (la paroi : elle est reposée de l'autre côté)
      const wall = [x - nx * LIFT, y - ny * LIFT, z - nz * LIFT];
      const where = [...wall, nx, ny, nz].map(round);
      return ["mine", event.by.id, event.at, where];
    }
    case "engine":
      return packCar(event);
    case "boom":
      return ["boom", event.by.id, event.at];
    case "shatter":
      return ["shatter", event.at, round(event.dx), round(event.dz)];
    case "door":
      return ["door", event.by.id, event.at, event.open ? 1 : 0];
    case "switch":
      return ["switch", event.by.id, event.at, event.on ? 1 : 0];
    case "move": {
      const { k } = world.works!.movers[event.at]!;
      return ["move", event.at, event.goal, round(k)];
    }
    case "warp":
      return ["warp", event.who.id, event.at, event.from];
    case "fling":
      return ["fling", event.who.id, event.at];
    case "tumble":
      // (la blessure suffit)
      return null;
    case "over":
      // (les scores de la fin : un état peut se perdre)
      return ["over", packState(world)];
  }
}

const WORKS = new Set(["switch", "move", "warp", "fling"]);

/**
 * Applique ce que l'hôte raconte, et le rend pour l'image et le son. `tell` reçoit ce
 * qui en découle ici : vitres, objets cassés, feu.
 */
export function applyEvent(
  world: World,
  wire: WireEvent,
  tell: (event: WorldEvent) => void = () => undefined,
): WorldEvent | null {
  const [type, a, b, c, d, e, f, g] = wire;
  const who = isNumber(a) ? world.fighters[a] : undefined;
  if (type === "over" && world.match) {
    applyState(world, a);
    world.match.over = true;
    return { type };
  }
  if (type === "shatter") {
    let event: WorldEvent | null = null;
    if (isNumber(a) && isNumber(b) && isNumber(c)) {
      shatter(world, a, b, c, (e) => (event = e));
    }
    return event;
  }
  if (type === "lunge") {
    const pane = isNumber(a) ? world.panes[a] : undefined;
    return pane ? { type, at: a as number } : null;
  }
  if (type === "drop") {
    const slot = isNumber(a) ? world.pickups[a] : undefined;
    const def = isNumber(b) ? WEAPONS[b] : undefined;
    const good = slot?.loot && def && isNumber(c) && isNumber(d) && isNumber(e);
    if (!good) {
      return null;
    }
    lay(slot, def, c, d, e);
    return { type, at: a as number };
  }
  if (isLifeNews(type)) {
    return applyLife(world, wire);
  }
  if (isHordeNews(type)) {
    return applyHorde(world, wire);
  }
  if (isQuestNews(type)) {
    return applyQuest(world, wire);
  }
  if (isRivalNews(type)) {
    return applyRival(world, wire);
  }
  if (WORKS.has(type)) {
    return applyWork(world, wire);
  }
  if (!who) {
    return null;
  }
  switch (type) {
    case "shot": {
      who.weapon.power = powerOf(c);
      const hit = readHit(world, b);
      who.noise = 0;
      plant(world, who.weapon.def, sightOf(who), hit);
      // (son nuage ou son larsen : chacun les refait chez soi)
      gush(world, who, tell);
      return { type, by: who, hit, down: false };
    }
    case "reload":
      return { type, by: who };
    case "snap":
      if (!world.chandelier) {
        return null;
      }
      snap(world.chandelier, who);
      return { type, by: who };
    case "growl":
      if (!world.kettle) {
        return null;
      }
      annoy(world.kettle, who);
      return { type, by: who };
    case "spring":
    case "free":
      if (!world.trap) {
        return null;
      }
      if (type === "spring") {
        spring(world.trap, who);
      } else {
        free(world.trap);
      }
      return { type, by: who };
    case "loose": {
      let event: WorldEvent | null = null;
      who.noise = 0;
      launch(world, who, b, (e) => (event = e));
      return event;
    }
    case "strike": {
      const hit = readHit(world, c);
      const arrow = isNumber(b) ? land(world, who, b) : null;
      if (hit && arrow) {
        explode(world, who, arrow, hit, tell);
      }
      return hit && arrow ? { type, by: who, arrow, hit, down: false } : null;
    }
    case "hurt": {
      const by = isNumber(b) ? world.fighters[b] : undefined;
      const zone = isNumber(c) ? ZONE_LIST[c] : undefined;
      if (!by || !zone || !isNumber(e) || !isNumber(f) || !who.alive) {
        return null;
      }
      const side = d ? "R" : "L";
      who.armor = f;
      const burn = g === 2;
      const dead = wound(who, by, zone, side, e, !burn);
      const cause = burn ? "burn" : g === 1 ? "crush" : g === 4 ? "fall" : null;
      if (dead) {
        settle(world, who, by, zone, g === 1);
      }
      who.headless = dead && severs(who, zone, cause);
      if (who.headless) {
        tell({ type: "behead", who, by });
      }
      const cat = g === 3 ? { cat: true } : g === 4 ? { fall: true } : {};
      return { type, who, by, zone, side, dead, crush: g === 1, burn, ...cat };
    }
    case "mine": {
      const spot = Array.isArray(c) && c.length === 6 && c.every(isNumber);
      let event: WorldEvent | null = null;
      if (isNumber(b) && spot) {
        const [x, y, z, nx, ny, nz] = c as [
          ...[number, number, number, number, number, number],
        ];
        const at = { x, y, z, nx, ny, nz };
        setMine(world, b, who, at, (e) => (event = e));
      }
      return event;
    }
    case "door": {
      let event: WorldEvent | null = null;
      if (isNumber(b)) {
        setDoor(world, b, c === 1, who, (e) => (event = e), true);
      }
      return event;
    }
    case "engine":
      return applyCar(world, who, b, c, tell);
    case "boom": {
      let event: WorldEvent | null = null;
      if (isNumber(b)) {
        trigger(world, b, (e) => (e.type === type ? (event = e) : tell(e)));
      }
      return event;
    }
    case "plunge":
      return who.alive
        ? plunge(
            ...([world, who] as const),
            (isNumber(b) && world.fighters[b]) || null,
            c === 1,
          )
        : null;
    case "expire":
      if (!who.alive) {
        return null;
      }
      who.clock = 0;
      collapse(who);
      return { type, who };
    case "respawn": {
      dismount(world.turret, who);
      if (isNumber(b) && isNumber(c) && isNumber(d) && isNumber(e)) {
        revive(who, { x: b, y: c, z: d, yaw: e });
        if (who.feral) {
          rouse(who);
        }
        return { type, who };
      }
      return null;
    }
    case "pick": {
      const pickup = isNumber(b) ? world.pickups[b] : undefined;
      if (!pickup || !isNumber(b)) {
        return null;
      }
      return { type, who, at: b, hand: take(who, pickup) };
    }
    case "fetch": {
      const def = isNumber(b) ? WEAPONS[b] : undefined;
      if (!def || !isNumber(c) || !isNumber(d) || !isNumber(e)) {
        return null;
      }
      const at = { x: c, y: d, z: e };
      return { type, who, def, ...at, hand: fetched(world, who, def, at) };
    }
    case "kit": {
      const kit = isNumber(b) ? world.kits[b] : undefined;
      if (!kit || !isNumber(b)) {
        return null;
      }
      useKit(who, kit);
      return { type, who, at: b };
    }
    case "boost": {
      const boost = isNumber(b) ? world.boosts[b] : undefined;
      if (!boost || !isNumber(b)) {
        return null;
      }
      useBoost(who, boost);
      return { type, who, at: b };
    }
    default:
      return null;
  }
}

/** Qui est concerné : ces nouvelles-là n'attendent pas */
export const concerns = (wire: WireEvent, id: number): boolean =>
  wire[0] === "loose" ||
  wire[0] === "drop" ||
  wire[0] === "mine" ||
  wire[0] === "boom" ||
  wire[0] === "engine" ||
  wire[0] === "door" ||
  wire[0] === "seal" ||
  wire[0] === "lapse" ||
  wire[0] === "switch" ||
  wire[0] === "move" ||
  wire[0] === "spring" ||
  wire[0] === "free" ||
  (wire[0] === "hurt" && (wire[1] === id || wire[2] === id)) ||
  (wire[0] === "buffet" && wire[2] === id) ||
  ([
    "respawn",
    "charm",
    "refuse",
    "plunge",
    "pick",
    "kit",
    "boost",
    "fetch",
    "expire",
    "take",
    "infect",
    "grab",
    "return",
    "bank",
    "crown",
  ].includes(wire[0]) &&
    wire[1] === id);
