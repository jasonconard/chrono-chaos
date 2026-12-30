import { conceals } from "./doors";
import type { Fighter } from "./fighter";
import type { Level } from "./level";
import { knock } from "./perks";
import { MOVE } from "./player";
import type { Ray } from "./ray";
import { WEAVE } from "./stunt";
import { UP, type Vec, carry } from "./surface";
import { type Web, gapOf } from "./web";
import { type World, type WorldEvent, hurt } from "./world";
import type { ZoneHit } from "./zones";

export { WEAVE };

const FORCES: Readonly<Record<Level, number>> = {
  ...{ easy: 0.7, normal: 1, hard: 1.4 },
};
/** Ses hanches, d'où part la soie, au-dessus de sa surface (m) */
const HIPS = 1.1;
/** Combien de postes elle compare avant de choisir */
const TRIES = 14;

type Emit = (event: WorldEvent) => void;
type Who = Pick<Fighter, "stunt" | "body">;

export type WidowEvent =
  /** Elle part se suspendre au-dessus de là */
  | { type: "dangle"; by: Fighter; from: Vec; to: Vec }
  /** Son fil part vers là ; il prend quelqu'un */
  | { type: "silk"; by: Fighter; to: Vec }
  | { type: "snare"; by: Fighter; who: Fighter }
  /** Elle s'écrase au sol */
  | { type: "thud"; by: Fighter };

/** Où elle en est de sa chute : elle se balance, pend, tombe, ou se redresse */
export function plungeOf({
  stunt,
}: Pick<Fighter, "stunt">): "swing" | "hang" | "fall" | "down" | null {
  if (stunt?.trick !== "drop" || stunt.since === null) {
    return null;
  }
  const { swing, hang, land } = WEAVE.drop;
  const { since } = stunt;
  return since < swing
    ? "swing"
    : since < swing + hang
      ? "hang"
      : since < swing + land
        ? "fall"
        : "down";
}

/** Le fil qui la tient, du bas vers le haut ; nul quand elle ne pend pas */
export function stringOf(who: Who): readonly [Vec, Vec] | null {
  if (plungeOf(who) !== "hang") {
    return null;
  }
  const { x, y, z } = who.body;
  const low = y + 1.95;
  return [
    { x, y: low, z },
    { x, y: low + WEAVE.string.long, z },
  ];
}

/** L'ombre qui grandit sous elle, de 0 à 1 */
export function shadeOf(who: Who): (Vec & { readonly grown: number }) | null {
  const phase = plungeOf(who);
  const to = who.stunt?.to;
  if (!to || (phase !== "hang" && phase !== "fall")) {
    return null;
  }
  const { swing, land } = WEAVE.drop;
  return { ...to, grown: (who.stunt!.since! - swing) / land };
}

const gap2 = (ray: Ray, a: Vec, b: Vec): { t: number; far: number } => {
  // (la plus courte distance entre le tir et un segment)
  const u = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
  const w = { x: a.x - ray.x, y: a.y - ray.y, z: a.z - ray.z };
  const uu = dot(u, u);
  const d = { x: ray.dx, y: ray.dy, z: ray.dz };
  const [ud, wd, uw] = [dot(u, d), dot(w, d), dot(u, w)];
  const det = uu - ud * ud;
  const s = det < 1e-6 ? 0 : (ud * wd - uw) / det;
  const k = Math.max(0, Math.min(1, s));
  const t = wd + ud * k;
  const far = Math.hypot(
    w.x + u.x * k - d.x * t,
    w.y + u.y * k - d.y * t,
    w.z + u.z * k - d.z * t,
  );
  return { t, far };
};
const dot = (a: Vec, b: Vec): number => a.x * b.x + a.y * b.y + a.z * b.z;

/** Un tir dans le fil qui la tient : la zone « bras », que rien d'autre ne donne alors */
export function rayString(ray: Ray, who: Who, out: ZoneHit): boolean {
  const string = stringOf(who);
  if (!string) {
    return false;
  }
  const { t, far } = gap2(ray, ...string);
  if (t <= 0 || far > WEAVE.string.thick) {
    return false;
  }
  Object.assign(out, { t, zone: "arm", side: "R" });
  Object.assign(out, { nx: -ray.dx, ny: -ray.dy, nz: -ray.dz });
  return true;
}

/** Le cocon dans son dos ; et tout son ventre, quand elle est tombée à la renverse */
export function rayBulk(ray: Ray, { body, stunt }: Who, out: ZoneHit): boolean {
  const n = body.up ?? UP;
  const [sin, cos] = [Math.sin(body.yaw), Math.cos(body.yaw)];
  const balls: readonly (readonly [number, number, number])[] =
    stunt?.daze != null
      ? [
          [0.5, 0.45, 0.42],
          [0.5, -0.25, 0.4],
        ]
      : [[1.08, 0.48, 0.25]];
  let best = Infinity;
  for (const [high, back, size] of balls) {
    const at = carry(n, { x: sin * back, y: high, z: cos * back });
    const [x, y, z] = [
      body.x + at.x - ray.x,
      ...([body.y + at.y - ray.y, body.z + at.z - ray.z] as const),
    ];
    const along = x * ray.dx + y * ray.dy + z * ray.dz;
    const off = x * x + y * y + z * z - along * along;
    if (off < size * size) {
      const t = along - Math.sqrt(size * size - off);
      best = t > 0 ? Math.min(best, t) : best;
    }
  }
  if (best === Infinity) {
    return false;
  }
  Object.assign(out, { t: best, zone: "torso", side: "R" });
  Object.assign(out, { nx: -ray.dx, ny: -ray.dy, nz: -ray.dz });
  return true;
}

/** Vers où regarde ce qui la porte : l'invité le retrouve tout seul, d'après sa place */
export function lean({ web }: World, who: Fighter): void {
  const { body, stunt } = who;
  const free = !web || !!plungeOf(who) || stunt?.daze != null;
  body.up = free ? UP : web.upAt(body, body.up ?? UP);
}

/** Son geste et ses pas avancent ; `rest` : selon la difficulté */
export function stepWidow(
  world: World,
  who: Fighter,
  prey: Fighter | null,
  dt: number,
  emit: Emit,
  rest: number,
): void {
  const { web } = world;
  const { stunt, body } = who;
  if (!web || !stunt) {
    return;
  }
  Object.assign(body, { vx: 0, vy: 0, vz: 0, grounded: true });
  if (stunt.daze !== null) {
    return tumble(world, who, dt);
  }
  if (stunt.since === null) {
    stunt.wait = Math.max(0, stunt.wait - dt);
    if (prey && stunt.wait === 0 && choose(world, web, who, prey, emit)) {
      return;
    }
    prowl(world, web, who, prey, dt);
  } else {
    stunt.since += dt;
    if (stunt.trick === "drop") {
      plunge(world, who, stunt.since - dt, emit);
    } else {
      spin(world, web, who, prey, stunt.since - dt, emit);
    }
    const length = stunt.trick === "drop" ? WEAVE.drop.length : WEAVE.length;
    if (stunt.since >= length) {
      Object.assign(stunt, { since: null, to: null, from: null, trick: null });
      Object.assign(stunt, { wait: rest, done: false });
      forget(who);
    }
  }
  lean(world, who);
}

/** Son chemin ne vaut plus : elle n'est plus là où il commence */
export const forget = ({ stunt }: Fighter): void => {
  stunt!.route.path.length = 0;
  Object.assign(stunt!.route, { at: 0, think: 0 });
};

/** Son fil est coupé : elle tombe à la renverse */
function tumble(world: World, who: Fighter, dt: number): void {
  const { body, stunt } = who;
  const floor = stunt!.to?.y ?? body.y;
  body.y = Math.max(floor, body.y - 14 * dt);
  body.up = UP;
  if (body.y <= floor) {
    forget(who);
  }
}

const hipsOf = ({ body }: Who): Vec => {
  const n = body.up ?? UP;
  return {
    ...{ x: body.x + n.x * HIPS, y: body.y + n.y * HIPS },
    z: body.z + n.z * HIPS,
  };
};
const chestOf = ({ body: { x, y, z } }: Fighter): Vec => ({ x, y: y + 1.2, z });

/** Rien entre elle et sa proie, porte ni talisman compris */
function sees(
  { doors, wards }: World,
  web: Web,
  from: Vec,
  prey: Fighter,
): boolean {
  const to = chestOf(prey);
  const shut = [doors, wards?.spots ?? []].some((leaves) =>
    conceals(leaves, { ...from, y: from.y - 1 }, prey.body),
  );
  return !shut && web.open(from, to, 0.05);
}

/** Tomber dessus si la place le permet, sinon le fil ; jamais deux fois la chute de suite */
function choose(
  world: World,
  web: Web,
  who: Fighter,
  prey: Fighter,
  emit: Emit,
): boolean {
  const stunt = who.stunt!;
  const hips = hipsOf(who);
  const gap = gapOf(hips, chestOf(prey));
  if (gap > WEAVE.far || !sees(world, web, hips, prey)) {
    return false;
  }
  const high = (who.body.up ?? UP).y < 0.5;
  const spot = high && !stunt.route.fell ? above(web, hips, prey) : null;
  if (spot) {
    const { x, y, z } = who.body;
    const [from, to] = [
      { x, y, z },
      { x: spot.x, y: prey.body.y, z: spot.z },
    ];
    dangle(who, from, to);
    // (le point où elle pend : à la verticale de sa proie)
    stunt.left = spot.y - to.y;
    stunt.route.fell = true;
    emit({ type: "dangle", by: who, from, to });
    return true;
  }
  if (gap < WEAVE.near) {
    return false;
  }
  stunt.route.fell = false;
  Object.assign(stunt, { since: 0, done: false, to: null, trick: "silk" });
  emit({ type: "stunt", by: who, perk: "web" });
  return true;
}

/** Elle s'élance ; aussi chez un invité */
export function dangle({ stunt }: Fighter, from: Vec, to: Vec): void {
  Object.assign(stunt!, { since: 0, done: false, trick: "drop", from, to });
}

/** Où se suspendre au-dessus d'elle : de la place jusqu'en haut, et pour y aller */
function above(web: Web, hips: Vec, prey: Fighter): Vec | null {
  const { x, y, z, grounded } = prey.body;
  if (!grounded) {
    return null;
  }
  for (const high of [WEAVE.drop.high, WEAVE.drop.low]) {
    const at = { x, y: y + high, z };
    const top = { ...at, y: at.y + 2 };
    const mid = { ...at, y: at.y + HIPS };
    if (
      gapOf(hips, mid) < WEAVE.drop.far &&
      web.open({ x, y: y + 0.6, z }, top, 0.35) &&
      web.open(hips, mid, 0.25)
    ) {
      return at;
    }
  }
  return null;
}

/** Elle se balance, pend, tombe, et écrase ce qui est resté dessous */
function plunge(world: World, who: Fighter, was: number, emit: Emit): void {
  const { body } = who;
  const stunt = who.stunt!;
  const { from, to, left: high } = stunt;
  const { swing, hang, land, reach, damage } = WEAVE.drop;
  const since = stunt.since!;
  if (!from || !to) {
    return;
  }
  const u = Math.min(1, since / swing);
  const k = u * u * (3 - 2 * u);
  const fall = Math.max(0, Math.min(1, (since - swing - hang) / (land - hang)));
  body.x = from.x + (to.x - from.x) * k;
  body.z = from.z + (to.z - from.z) * k;
  body.y =
    fall > 0
      ? to.y + high * (1 - fall * fall)
      : from.y + (to.y + high - from.y) * k;
  if (stunt.done || since < swing + land || was >= since) {
    return;
  }
  stunt.done = true;
  who.clawing = 1.4;
  emit({ type: "thud", by: who });
  const force = (damage * FORCES[world.level]) / who.strength;
  for (const other of world.fighters) {
    if (other.feral || !other.alive || other.safe > 0) {
      continue;
    }
    const [dx, dz] = [other.body.x - body.x, other.body.z - body.z];
    const gap = Math.hypot(dx, dz);
    if (gap < reach && Math.abs(other.body.y - body.y) < 1.3) {
      const [x, z] = gap > 0.05 ? [dx / gap, dz / gap] : [0, 1];
      emit({ type: "claw", by: who, who: other });
      emit({ type: "buffet", by: who, who: other, dx: x, dz: z });
      knock(other, x, z);
      hurt(world, other, who, "torso", "R", force, emit);
    }
  }
}

/** Elle vise, lâche son fil, et prend ce qui se trouve encore là quand il arrive */
function spin(
  world: World,
  web: Web,
  who: Fighter,
  prey: Fighter | null,
  was: number,
  emit: Emit,
): void {
  const stunt = who.stunt!;
  const { silk, windup } = WEAVE;
  const since = stunt.since!;
  if (prey && since < silk.aim) {
    face(who, prey.body);
  }
  if (prey && since >= silk.aim && !stunt.to) {
    stunt.to = chestOf(prey);
  }
  const { to } = stunt;
  if (!to) {
    return;
  }
  if (was < windup && since >= windup) {
    emit({ type: "silk", by: who, to });
  }
  const hips = hipsOf(who);
  if (stunt.done || since < windup + gapOf(hips, to) / silk.speed) {
    return;
  }
  stunt.done = true;
  const force = (silk.damage * FORCES[world.level]) / who.strength;
  for (const other of world.fighters) {
    if (other.feral || !other.alive || other.safe > 0) {
      continue;
    }
    if (
      gapOf(chestOf(other), to) < silk.wide &&
      sees(world, web, hips, other)
    ) {
      other.snared = WEAVE.snare;
      emit({ type: "snare", by: who, who: other });
      hurt(world, other, who, "torso", "R", force, emit);
      return;
    }
  }
}

/** Se tourne vers là, sans quitter sa surface */
function face({ body }: Fighter, at: Vec): void {
  const n = body.up ?? UP;
  const way = carry(
    n,
    { x: at.x - body.x, y: at.y - body.y, z: at.z - body.z },
    true,
  );
  if (Math.hypot(way.x, way.z) > 0.05) {
    body.yaw = Math.atan2(-way.x, -way.z);
  }
}

/** Elle court de poste en poste, sur les murs et les plafonds, autour de sa proie */
function prowl(
  world: World,
  web: Web,
  who: Fighter,
  prey: Fighter | null,
  dt: number,
): void {
  const { body } = who;
  const { route } = who.stunt!;
  const { path } = route;
  route.think -= dt;
  if (prey && route.think <= 0) {
    route.think = 1.1 + world.rng() * 0.8;
    settle(world, web, who, prey);
  }
  let left = MOVE.speed * body.pace * dt;
  while (left > 0 && route.at < path.length) {
    const next = web.holds[path[route.at]!]!;
    const gap = gapOf(body, next);
    if (gap > left) {
      const k = left / gap;
      face(who, next);
      body.x += (next.x - body.x) * k;
      body.y += (next.y - body.y) * k;
      body.z += (next.z - body.z) * k;
      // (dans son repère à elle : c'est l'allure de ses pas qu'on y lit)
      const pace = MOVE.speed * body.pace;
      body.vx = -Math.sin(body.yaw) * pace;
      body.vz = -Math.cos(body.yaw) * pace;
      return;
    }
    left -= gap;
    Object.assign(body, { x: next.x, y: next.y, z: next.z });
    body.up = next.n;
    route.at++;
  }
  if (prey) {
    face(who, prey.body);
  }
}

/** Choisit un poste d'où la voir ; s'il n'y en a pas, elle descend la chercher */
function settle(world: World, web: Web, who: Fighter, prey: Fighter): void {
  const { route } = who.stunt!;
  const { rng } = world;
  const { near, far } = WEAVE.post;
  const start = web.closest(who.body);
  const spots = web.near(prey.body, far);
  let [best, most] = [-1, -Infinity];
  for (let i = 0; i < TRIES * 3 && spots.length > 0; i++) {
    const one = spots[Math.floor(rng() * spots.length)]!;
    const hold = web.holds[one]!;
    const gap = gapOf(hold, prey.body);
    if (hold.n.y > 0.5 || gap < near) {
      continue;
    }
    const hips = {
      ...{ x: hold.x + hold.n.x * HIPS, y: hold.y + hold.n.y * HIPS },
      z: hold.z + hold.n.z * HIPS,
    };
    const score =
      (sees(world, web, hips, prey) ? 0 : -40) -
      gapOf(hold, who.body) * 0.5 +
      (hold.y > prey.body.y + 2.5 ? 9 : 0) -
      (web.broad(hold) ? 0 : 7);
    if (score > most) {
      [best, most] = [one, score];
    }
  }
  const goal = most > -30 ? best : web.closest(prey.body);
  route.at = 0;
  if (!web.path(start, goal, route.path)) {
    route.path.length = 0;
  } else if (route.path.length > 1) {
    // (elle repart de là où elle est, pas du milieu de sa case)
    route.at = 1;
  }
}
