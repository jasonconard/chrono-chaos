import type { Brain } from "./bot";
import type { Fighter } from "./fighter";
import { SHUT } from "./movers";
import type { Nav } from "./nav";
import { padOf } from "./pads";
import { SWITCH } from "./switches";
import type { Trap } from "./trap";
import type { Link } from "./ways";
import { flightOf } from "./weapon";
import { type Point, type Works, isCalled } from "./works";
import type { PlayerInput } from "./world";

export const TINKER = {
  /** Rien à faire : chance d'aller voir ce que fait un bouton (0 à 1) */
  curious: 0.35,
  /** Dérangé en route, combien de fois il y retourne */
  stubborn: 3,
  /** Le temps d'y arriver, une fois devant (s) */
  patience: 3,
  /** D'où il tire sur une cible (m), de la meilleure place à la moins bonne */
  range: [5, 6, 4, 3],
  /** Plus loin d'un bouton ou d'une dalle, il a été dérangé en route (m) */
  near: 2,
  /** Une plateforme : où il l'attend, et le temps qu'il lui faut pour y monter */
  quay: 2.4,
  board: 0.8,
  tired: 25,
} as const;

interface Around {
  readonly nav: Nav;
  readonly works?: Works | null;
}

/** Ce que commande ce déclencheur : où aller voir, une fois qu'il a servi */
function beyond(works: Works, at: number, { x, z }: Point): Point[] {
  const { portals, springs } = works.spec;
  const doors = works.movers.flatMap(({ spot }) => {
    const { min, max, along, by } = spot;
    if (!along || !by.includes(at)) {
      return [];
    }
    const [mx, mz] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
    // (de l'autre côté)
    const [dx, dz] =
      along === "x" ? [0, z > mz ? -1.8 : 1.8] : [x > mx ? -1.8 : 1.8, 0];
    return [{ x: mx + dx, y: min[1], z: mz + dz }];
  });
  return [
    ...doors,
    ...portals.flatMap(({ by, ends }) => (by.includes(at) ? [ends[1]] : [])),
    ...springs.flatMap(({ by, to }) => (by.includes(at) ? [to] : [])),
  ];
}

const commands = ({ spec }: Works, at: number): boolean =>
  [
    ...[...spec.movers, ...spec.portals, ...spec.springs].map(({ by }) => by),
    ...spec.lamps,
    spec.turret ?? [],
  ].some((by) => by.includes(at));

/** Une arme dont le coup part tout droit, assez loin */
const straight = ({ weapon: { def } }: Fighter): boolean =>
  !def.melee && !def.trap && !flightOf(def, 1);

/** D'où se servir de ce déclencheur ; nul : il ne peut pas */
function postOf(
  bot: Fighter,
  { switches }: Works,
  at: number,
  nav: Nav,
): Point | null {
  const { spot, on } = switches[at]!;
  const { kind, x, y, z, yaw } = spot;
  if (kind === "plate") {
    return on ? null : { x, y, z };
  }
  if (kind === "target" && !straight(bot)) {
    return null;
  }
  const floor = y - (kind === "button" ? 1.25 : 2.1);
  const from = kind === "button" ? [0.8] : TINKER.range;
  const [dx, dz] = [-Math.sin(yaw), -Math.cos(yaw)];
  const far = from.find((d) => nav.walkable(x + dx * d, z + dz * d, floor));
  return far === undefined
    ? null
    : { x: x + dx * far, y: floor, z: z + dz * far };
}

/** Un déclencheur l'intrigue : où aller pour s'en servir ; nul : il a mieux à faire */
export function curiosity(
  bot: Fighter,
  brain: Brain,
  { works = null, nav }: Around,
): Point | null {
  if (!works?.switches.length) {
    return null;
  }
  // (dérangé en route, il y retourne)
  let at = brain.whim;
  if (at < 0 || ++brain.tries > TINKER.stubborn) {
    const { rng } = brain;
    const pick = Math.floor(rng() * works.switches.length);
    at = rng() < TINKER.curious && commands(works, pick) ? pick : -1;
    brain.tries = 0;
  }
  const post = at < 0 ? null : postOf(bot, works, at, nav);
  brain.whim = post ? at : -1;
  return post;
}

/** Devant un déclencheur : il s'en sert ; faux quand c'est fait, ou qu'il y renonce */
export function tinker(
  { body }: Fighter,
  brain: Brain,
  works: Works,
  dt: number,
  out: PlayerInput,
): boolean {
  const { spot, on, left } = works.switches[brain.whim]!;
  const [x, z] = [spot.x - body.x, spot.z - body.z];
  const far = Math.hypot(x, z);
  if (far > (spot.kind === "target" ? TINKER.range[1] + 1 : TINKER.near)) {
    return false;
  }
  brain.fiddle += dt;
  const done =
    spot.kind === "plate" ? on : spot.kind === "target" ? left > 0 : false;
  if (done || brain.fiddle > TINKER.patience) {
    settle(brain, works, body, done);
    return false;
  }
  if (spot.kind === "plate") {
    steer(body, x, z, 0.35, out);
    return true;
  }
  const off = face(body, spot, dt, out);
  if (spot.kind === "target") {
    out.fire = off < 0.03 && brain.fiddle % 0.5 < 0.1;
    return true;
  }
  if (far > SWITCH.reach - 0.3) {
    steer(body, x, z, 0.35, out);
  } else if (off < 0.3) {
    out.use = true;
    settle(brain, works, body, true);
  }
  return true;
}

/** Tourne les yeux vers ce point ; rend ce qu'il lui reste à tourner (rad) */
function face(
  { x, y, z, yaw, pitch }: Fighter["body"],
  to: Point,
  dt: number,
  out: PlayerInput,
): number {
  const [dx, dz] = [to.x - x, to.z - z];
  const turn = wrap(Math.atan2(-dx, -dz) - yaw);
  const up = Math.atan2(to.y - y - 1.6, Math.hypot(dx, dz)) - pitch;
  const pace = Math.min(1, 12 * dt);
  out.yaw = yaw + turn * pace;
  out.pitch = pitch + up * pace;
  return Math.max(Math.abs(turn), Math.abs(up));
}

/** Enfermé sous le plafond piégé : il tire sur la poulie, en s'en approchant */
export function jam(
  bot: Fighter,
  { spot: { pulley }, since }: Trap,
  dt: number,
  out: PlayerInput,
): void {
  const { body } = bot;
  const off = face(body, pulley, dt, out);
  const [x, z] = [pulley.x - body.x, pulley.z - body.z];
  if (Math.hypot(x, z) > 1.5) {
    steer(body, x, z, 0.5, out);
  }
  if (straight(bot)) {
    out.fire = off < 0.05 && since % 0.5 < 0.1;
    out.reload = bot.weapon.ammo === 0;
  } else {
    // (un arc ou une épée n'y feraient rien de sûr : il cherche mieux dans son sac)
    out.swap = bot.bag.length > 0 && since % 0.6 < dt;
  }
}

/** Il a fini : il ira voir ce que ça a changé */
function settle(brain: Brain, works: Works, body: Point, done: boolean): void {
  const seen = done ? beyond(works, brain.whim, body) : [];
  brain.next = seen[Math.floor(brain.rng() * seen.length)] ?? null;
  brain.whim = -1;
  brain.fiddle = 0;
}

/** Vers ce point, sans tourner la tête */
function steer(
  { yaw }: { readonly yaw: number },
  x: number,
  z: number,
  pace: number,
  out: PlayerInput,
): void {
  const far = Math.hypot(x, z) || 1;
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  out.moveX = ((x * cos - z * sin) / far) * pace;
  out.moveY = ((-x * sin - z * cos) / far) * pace;
}

/** Il avance vers une porte sans fil, fermée, tout près */
export const facesLeaf = (
  works: Works | null | undefined,
  body: Point,
  { x, z }: { readonly x: number; readonly z: number },
): boolean =>
  (works?.movers ?? []).some(({ spot, want }) => {
    const { min, max, along, by } = spot;
    if (!along || by.length > 0 || want === 1) {
      return false;
    }
    const dx = body.x - (min[0] + max[0]) / 2;
    const dz = body.z - (min[2] + max[2]) / 2;
    const [side, out, pace] = along === "x" ? [dx, dz, z] : [dz, dx, x];
    const half = (along === "x" ? max[0] - min[0] : max[2] - min[2]) / 2;
    return (
      Math.abs(body.y - min[1]) < 1 &&
      Math.abs(out) < SHUT.close &&
      Math.abs(side) < half + 0.2 &&
      pace * Math.sign(out) < -0.1
    );
  });

/** Le prochain mécanisme de son chemin : on y entre par la case `at` */
export function linkAhead(
  { path, at }: Brain,
  nav: Nav,
): { readonly at: number; readonly link: Link } | null {
  // (parti du bord même : le saut est déjà derrière lui, mais pas encore fait)
  const first = nav.linkAt(path[at - 1] ?? -1, path[at] ?? -1);
  if (first?.kind === "jump") {
    return { at: at - 1, link: first };
  }
  for (let i = at; i < Math.min(path.length - 1, at + 12); i++) {
    const link = nav.linkAt(path[i]!, path[i + 1]!);
    if (link) {
      return { at: i, link };
    }
  }
  return null;
}

/** Il laisse faire le mécanisme, ou l'attend ; faux s'il doit marcher */
export function crossing(
  { body }: Fighter,
  brain: Brain,
  { nav, works = null }: Around,
  dt: number,
  out: PlayerInput,
): boolean {
  const { path } = brain;
  const hold = () => {
    // (il ne se croit pas coincé)
    brain.markFor = 1;
    brain.markX = brain.markZ = Infinity;
    return true;
  };
  if (body.thrown || body.beyond) {
    brain.flown = true;
    return hold();
  }
  const next = linkAhead(brain, nav);
  const away = (i: number) =>
    Math.hypot(nav.x(path[i]!) - body.x, nav.z(path[i]!) - body.z);
  if (brain.flown) {
    brain.flown = false;
    const flying = next?.link.kind === "fling" || next?.link.kind === "jump";
    if (next && flying && away(next.at + 1) < 2) {
      // (le chemin repart d'ici : ce vol-là n'est plus à faire)
      path.splice(0, next.at + 1);
      brain.at = 0;
      return false;
    }
    path.length = 0;
    return hold();
  }
  if (body.pad !== brain.pad) {
    brain.pad = body.pad;
    if (body.pad >= 0) {
      // (il sort d'un téléporteur ; sans l'avoir voulu, il cherche un autre chemin)
      const { kind, at = -1, end } = next?.link ?? {};
      if (next && kind === "warp" && body.pad === padOf(at, end ? 0 : 1)) {
        brain.at = next.at + 1;
        return false;
      }
      path.length = 0;
      return hold();
    }
  }
  if (next?.link.kind === "jump") {
    return jumps(body, brain, nav, next, dt, out, hold);
  }
  return next?.link.kind === "ride" && works
    ? rides(body, brain, works, next, dt, out, hold)
    : false;
}

/** Va au bord du vide, se tourne vers l'autre côté, et saute */
function jumps(
  body: Fighter["body"],
  brain: Brain,
  nav: Nav,
  { at, link }: { readonly at: number; readonly link: Link },
  dt: number,
  out: PlayerInput,
  hold: () => boolean,
): boolean {
  brain.at = Math.min(brain.at, at);
  const { from, to, over = null } = link;
  const near =
    Math.hypot(from.x - body.x, from.z - body.z) < (over ? RAIL : EDGE);
  if (brain.at < at || !near || Math.abs(from.y - body.y) > 0.3) {
    return false;
  }
  // (une rambarde se chevauche de face)
  const ahead = over
    ? { x: body.x + over.x - from.x, y: to.y, z: body.z + over.z - from.z }
    : to;
  if (
    face(body, { ...ahead, y: body.y + 1.6 }, dt, out) < 0.4 &&
    body.grounded
  ) {
    out.jump = true;
    out.fly = { ...to, rail: !!over };
  }
  return hold();
}
/** Assez près du bord pour sauter (m) */
const EDGE = 0.4;
/** Et pour en chevaucher la rambarde (m) */
const RAIL = 0.15;

/** Attend la plateforme à côté, y monte quand elle est à quai, et descend à l'arrivée */
function rides(
  body: Fighter["body"],
  brain: Brain,
  works: Works,
  { at, link }: { readonly at: number; readonly link: Link },
  dt: number,
  out: PlayerInput,
  hold: () => boolean,
): boolean {
  const { from, end } = link;
  const { spot, block, k, goal, rest } = works.movers[link.at]!;
  const { min, max } = block;
  const [mx, mz] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
  const half = (max[0] - min[0]) / 2;
  const aside = Math.max(Math.abs(body.x - mx), Math.abs(body.z - mz));
  const aboard = aside < half && Math.abs(body.y - max[1]) < 0.1;
  if (aboard && k === (end ? 0 : 1)) {
    brain.at = at + 1;
    brain.wait = 0;
    return false;
  }
  const [x, z] = [mx - body.x, mz - body.z];
  const called = isCalled(works, spot.by) ? 1 : 0;
  if (aboard) {
    if (spot.by.length > 0 && k === end && called === end) {
      press(body, works, spot.by, dt, out);
    } else if (Math.hypot(x, z) > 0.35) {
      steer(body, x, z, 0.3, out);
    }
    return hold();
  }
  const far = Math.hypot(from.x - body.x, from.z - body.z);
  if (far > TINKER.quay) {
    return false;
  }
  // (à boutons, elle l'attend tant que personne ne l'appelle ailleurs)
  const stays = spot.by.length > 0 ? called === end : rest > TINKER.board;
  if (k === end && goal === end && stays) {
    steer(body, x, z, 0.6, out);
    return hold();
  }
  brain.wait += dt;
  if (spot.by.length > 0 && called !== end) {
    // (elle est à l'autre bout, et n'en vient pas)
    if (press(body, works, spot.by, dt, out)) {
      return hold();
    }
  }
  if (brain.wait > TINKER.tired) {
    brain.wait = 0;
    brain.path.length = 0;
  } else if (
    Math.max(Math.abs(from.x - body.x), Math.abs(from.z - body.z)) <
    half + 0.5
  ) {
    // (pas dessous : elle va s'y poser)
    steer(body, body.x - from.x || 1, body.z - from.z, 0.35, out);
  }
  return hold();
}

/** Appuie sur le plus proche des boutons qu'il a en face ; faux s'il n'y en a pas */
function press(
  body: Fighter["body"],
  { switches }: Works,
  by: readonly number[],
  dt: number,
  out: PlayerInput,
): boolean {
  let [best, near]: [Point | null, number] = [null, 3];
  for (const at of by) {
    const { spot } = switches[at]!;
    const [x, z] = [spot.x - body.x, spot.z - body.z];
    const front = x * Math.sin(spot.yaw) + z * Math.cos(spot.yaw);
    const far = Math.hypot(x, z);
    const level = Math.abs(spot.y - body.y - 1.6) < SWITCH.tall;
    if (spot.kind === "button" && level && front > 0.05 && far < near) {
      [best, near] = [spot, far];
    }
  }
  if (!best) {
    return false;
  }
  const off = face(body, best, dt, out);
  if (near > SWITCH.reach - 0.15) {
    steer(body, best.x - body.x, best.z - body.z, 0.3, out);
  } else if (off < 0.3) {
    out.use = true;
  }
  return true;
}

const wrap = (angle: number) =>
  angle - Math.PI * 2 * Math.round(angle / (Math.PI * 2));
