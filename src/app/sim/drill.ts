import type { Nav } from "./nav";
import type { PropKind, PropSpot } from "./props";
import { castRay } from "./ray";
import type { Rng } from "./rng";
import type { Block, Spot } from "./room";
import { type StealthPlan, scoreOf, stepStealth } from "./stealth";
import { TARGET, Target, createTarget } from "./targets";
import type { ShotHit } from "./trace";
import type { World, WorldEvent } from "./world";

/** Un point au sol, à cette hauteur ou juste en dessous */
export interface Place {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Le stand de tir : un poste, et là où des cartons peuvent surgir */
export interface RangePlan {
  readonly kind: "range";
  readonly start: Spot;
  readonly spots: readonly Place[];
  /** Combien de temps un carton reste debout, au début puis à la fin (s) */
  readonly stay: readonly [first: number, last: number];
}

/** Le casse-tout : les objets de cette boîte, et ceux qu'on ajoute */
export interface SmashPlan {
  readonly kind: "smash";
  readonly start: Spot;
  readonly min: readonly [number, number, number];
  readonly max: readonly [number, number, number];
  /** Posés sur ce qu'il y a sous ce point */
  readonly extras: readonly (Place & { readonly kind: PropKind })[];
}

/** La course : des anneaux à passer dans l'ordre */
export interface RacePlan {
  readonly kind: "race";
  readonly start: Spot;
  readonly rings: readonly Place[];
}

export type DrillPlan = RangePlan | SmashPlan | RacePlan | StealthPlan;

export const DRILL = {
  /** Le compte à rebours avant de commencer (s) */
  ready: 3,
} as const;

export const RANGE = {
  /** On ne quitte pas son poste (m) */
  pen: 2,
  /** Plus loin, un carton ne se voit plus assez bien (m) */
  far: 25,
  /** Temps mort entre deux vagues (s) */
  rest: 0.45,
  /** Des passants, parmi les bandits */
  friends: 0.3,
  /** De la mouche au bord : le rayon, et ce qu'il vaut */
  rings: [
    [0.11, 100],
    [0.27, 50],
    [Infinity, 20],
  ],
  penalty: 100,
  /** Un cran de plus toutes les trois touches, jusqu'à cinq fois les points */
  series: 3,
  most: 5,
  /** Combien de dessins de chaque sorte (render/cards-view.ts) */
  looks: 3,
} as const;

export const SMASH = {
  /** Au-delà, l'enchaînement retombe (s) */
  chain: 2.5,
  points: 10,
  most: 10,
  /** Ce que vaut chaque seconde qui reste */
  second: 20,
  /** Les derniers se montrent */
  last: 6,
} as const;

export const RACE = {
  /** Le rayon d'un anneau, et la hauteur de son centre (m) */
  radius: 1.3,
  up: 1.15,
} as const;

export type DrillEvent =
  /** Trois, deux, un… puis zéro : partez */
  | { type: "ready"; count: number }
  /** Un carton surgit */
  | { type: "pop"; target: Target }
  /** Des points, en plus ou en moins ; `times` : ce qui les multipliait */
  | { type: "gain"; points: number; times: number; friend: boolean }
  /** Un anneau passé ; combien il en reste */
  | { type: "ring"; at: number; left: number };

export interface Drill {
  readonly plan: DrillPlan;
  /** Avant le départ (s) */
  wait: number;
  score: number;
  /** Ce qui s'enchaîne, et depuis quand (s) */
  streak: number;
  since: number;
  done: boolean;
  /** Casse-tout : les objets à casser, dans `world.props` */
  readonly aims: readonly number[];
  /** Course : les anneaux, posés sur le sol, et le prochain */
  readonly rings: readonly Place[];
  next: number;
  /** Stand de tir : avant la prochaine vague (s) */
  pause: number;
}

const inBox = (
  { x, y, z }: Place,
  { min, max }: Pick<SmashPlan, "min" | "max">,
): boolean => [x, y, z].every((v, k) => v >= min[k]! && v <= max[k]!);

/** Les tailles des objets qu'on ajoute (m) */
const SIZES: Readonly<Partial<Record<PropKind, PropSpot["size"]>>> = {
  ...{ bottle: [0.1, 0.34, 0.1], jug: [0.26, 0.32, 0.26] },
  ...{ melon: [0.42, 0.3, 0.3], vase: [0.24, 0.42, 0.24] },
  ...{ lamp: [0.26, 0.4, 0.26], plant: [0.6, 1.1, 0.6] },
  screen: [0.5, 0.44, 0.44],
};

/** Les objets de l'épreuve, posés sur la table ou le sol d'en dessous */
export function extrasOf(
  plan: DrillPlan | null,
  blocks: readonly Block[],
): PropSpot[] {
  if (plan?.kind !== "smash") {
    return [];
  }
  return plan.extras.flatMap(({ kind, x, y, z }, i) => {
    const down = { x, y, z, dx: 0, dy: -1, dz: 0 };
    const under = castRay(down, blocks, [], 6);
    const size = SIZES[kind]!;
    return under
      ? [{ kind, size, x, z, y: under.y + size[1] / 2, turn: i * 0.9 }]
      : [];
  });
}

/** Sur le sol le plus proche ; les cartes changent parfois un peu */
const ground = ({ x, y, z }: Place, nav: Nav): Place => {
  const cell = nav.near(x, y, z);
  return cell < 0 ? { x, y, z } : { x, z, y: nav.height(cell) };
};

/** Un carton posé là se voit de ce poste, pas trop loin */
export function inSight(
  start: Place,
  { x, y, z }: Place,
  blocks: readonly Block[],
): boolean {
  const eye = { x: start.x, y: start.y + 1.6, z: start.z };
  const [dx, dy, dz] = [x - eye.x, y + TARGET.center - eye.y, z - eye.z];
  const far = Math.hypot(dx, dy, dz);
  const ray = { ...eye, dx: dx / far, dy: dy / far, dz: dz / far };
  return far <= RANGE.far && !castRay(ray, blocks, [], far);
}

/** Les cartons du stand : seulement ceux qu'on voit de son poste */
export function cardsOf(
  plan: DrillPlan | null,
  nav: Nav,
  blocks: readonly Block[],
): Target[] {
  if (plan?.kind !== "range") {
    return [];
  }
  const { start, spots } = plan;
  return spots
    .map((spot) => ground(spot, nav))
    .filter((spot) => inSight(start, spot, blocks))
    .map(({ x, y, z }) => {
      const yaw = Math.atan2(start.x - x, start.z - z);
      const card = { friend: false, look: 0, stay: 0 };
      return { ...createTarget({ x, y, z, yaw }), up: false, card };
    });
}

export function createDrill(
  plan: DrillPlan,
  props: readonly PropSpot[],
  nav: Nav,
): Drill {
  const aims =
    plan.kind === "smash"
      ? props.flatMap((prop, at) => (inBox(prop, plan) ? at : []))
      : [];
  const rings =
    plan.kind === "race" ? plan.rings.map((one) => ground(one, nav)) : [];
  return { plan, aims, rings, ...fresh(plan) };
}

/** L'infiltration commence tout de suite, et ses points ne font que baisser */
const fresh = ({ kind }: DrillPlan) => ({
  ...{
    wait: kind === "stealth" ? 0 : DRILL.ready,
    score: 0,
    streak: 0,
    since: Infinity,
  },
  ...{ done: false, next: 0, pause: 0 },
});

export function resetDrill({ drill, targets }: World): void {
  if (drill) {
    Object.assign(drill, fresh(drill.plan));
    targets.forEach((card) =>
      Object.assign(card, { up: false, since: Infinity }),
    );
  }
}

/** Par combien l'enchaînement multiplie les points, maintenant */
export const timesOf = ({ plan, streak, since }: Drill): number =>
  plan.kind === "range"
    ? Math.min(RANGE.most, 1 + Math.floor(streak / RANGE.series))
    : since < SMASH.chain
      ? Math.min(SMASH.most, streak)
      : 0;

/** Combien d'objets ou d'anneaux il reste */
export const leftOf = ({ drill, props }: World): number =>
  !drill
    ? 0
    : drill.plan.kind === "race"
      ? drill.rings.length - drill.next
      : drill.aims.filter((at) => !props[at]!.broken).length;

/** Ce qu'il faut aller chercher, du plus pressé au moins pressé, dans `out` */
export function aimsOf(
  { drill, props, targets, stealth }: World,
  out: Place[],
): readonly Place[] {
  out.length = 0;
  if (drill?.plan.kind === "stealth") {
    const { stages, goal } = drill.plan;
    // (avant, c'est au radar de guider : rien ne traîne au milieu de l'image)
    if (stealth?.stage === stages.length - 1) {
      out.push(goal);
    }
  } else if (drill?.plan.kind === "race") {
    const ring = drill.rings[drill.next];
    if (ring) {
      out.push(ring);
    }
  } else if (drill?.plan.kind === "range") {
    out.push(...targets.filter(({ up, card }) => up && !card?.friend));
  } else if (drill) {
    // (seulement les derniers : chercher fait partie du jeu)
    const left = drill.aims.filter((at) => !props[at]!.broken);
    if (left.length <= SMASH.last) {
      out.push(...left.map((at) => props[at]!));
    }
  }
  return out;
}

/** Où revenir après une chute : le départ, ou le dernier anneau passé */
export function backTo({ plan, rings, next }: Drill): Spot {
  const last = rings[next - 1];
  const ahead = rings[next];
  return last && ahead
    ? { ...last, yaw: Math.atan2(last.x - ahead.x, last.z - ahead.z) }
    : plan.start;
}

type Emit = (event: WorldEvent) => void;

/** Le compte à rebours ; vrai tant qu'on n'est pas parti */
export function holdDrill(drill: Drill, dt: number, emit: Emit): boolean {
  if (drill.wait <= 0) {
    return false;
  }
  const before = Math.ceil(drill.wait);
  const first = drill.wait === DRILL.ready;
  drill.wait = Math.max(0, drill.wait - dt);
  const count = Math.ceil(drill.wait);
  if (first || count !== before) {
    emit({ type: "ready", count });
  }
  return true;
}

export function stepDrill(world: World, dt: number, emit: Emit): void {
  const { drill, match, me } = world;
  if (!drill || !match) {
    return;
  }
  drill.since += dt;
  switch (drill.plan.kind) {
    case "range":
      return stepRange(world, drill, dt, emit);
    case "race":
      return stepRace(drill, me.body, emit);
    case "stealth":
      drill.done ||= stepStealth(world, dt, emit);
      drill.score = scoreOf(world.stealth!.run, match.played);
      return;
    case "smash":
      if (drill.since >= SMASH.chain) {
        drill.streak = 0;
      }
      if (!drill.done && leftOf(world) === 0) {
        drill.done = true;
        const points = Math.ceil(match.left) * SMASH.second;
        drill.score += points;
        emit({ type: "gain", points, times: 1, friend: false });
      }
  }
}

function stepRace(drill: Drill, { x, y, z }: Place, emit: Emit): void {
  const ring = drill.rings[drill.next];
  const { radius, up } = RACE;
  // (le milieu du corps dans l'anneau, d'où qu'il vienne)
  if (
    ring &&
    Math.hypot(x - ring.x, y + 0.9 - ring.y - up, z - ring.z) < radius
  ) {
    const at = drill.next++;
    const left = drill.rings.length - drill.next;
    drill.done = left === 0;
    emit({ type: "ring", at, left });
  }
}

function stepRange(world: World, drill: Drill, dt: number, emit: Emit): void {
  const { targets, me, match, rng } = world;
  const { start, stay } = drill.plan as RangePlan;
  const { body } = me;
  const [x, z] = [body.x - start.x, body.z - start.z];
  const far = Math.hypot(x, z);
  if (far > RANGE.pen) {
    body.x = start.x + (x / far) * RANGE.pen;
    body.z = start.z + (z / far) * RANGE.pen;
  }
  let foes = 0;
  for (const target of targets) {
    const card = target.card!;
    target.since += dt;
    if (!target.up) {
      continue;
    }
    if (target.since >= card.stay) {
      Object.assign(target, { up: false, since: 0 });
      // (un bandit reparti sans être touché)
      drill.streak = card.friend ? drill.streak : 0;
    } else {
      foes += card.friend ? 0 : 1;
    }
  }
  if (foes > 0) {
    drill.pause = RANGE.rest;
    return;
  }
  drill.pause -= dt;
  if (drill.pause > 0) {
    return;
  }
  const { played, left } = match!;
  const part = played / (played + left);
  const long = stay[0] + (stay[1] - stay[0]) * part;
  rise(targets, part < 0.2 ? 1 : part < 0.6 ? 2 : 3, long, rng, emit);
}

/** Une vague : au moins un bandit, et parfois un passant */
function rise(
  targets: readonly Target[],
  count: number,
  stay: number,
  rng: Rng,
  emit: Emit,
): void {
  const free = targets.filter(({ up, since }) => !up && since > 0.6);
  for (let i = 0; i < count && free.length > 0; i++) {
    const at = Math.floor(rng() * free.length);
    const target = free.splice(at, 1)[0]!;
    const friend = i > 0 && rng() < RANGE.friends * 1.5;
    const look = Math.floor(rng() * RANGE.looks);
    // (un seul coup suffit)
    Object.assign(target, { up: true, since: 0, health: 0 });
    Object.assign(target.card!, { friend, look, stay: stay * (0.9 + i * 0.1) });
    emit({ type: "pop", target });
  }
}

/** Ce que l'épreuve retient de ce qui vient d'arriver */
export function hearDrill(world: World, event: WorldEvent, emit: Emit): void {
  const { drill } = world;
  if (!drill) {
    return;
  }
  if (event.type === "smash" && drill.aims.includes(event.at)) {
    drill.streak = drill.since < SMASH.chain ? drill.streak + 1 : 1;
    drill.since = 0;
    score(drill, SMASH.points, timesOf(drill), emit);
  }
  if ((event.type === "shot" || event.type === "strike") && event.down) {
    judge(drill, event.hit!, emit);
  }
}

function judge(drill: Drill, { target, y, x, z }: ShotHit, emit: Emit): void {
  const { card } = target!;
  if (!card) {
    return;
  }
  if (card.friend) {
    drill.streak = 0;
    const points = -Math.min(RANGE.penalty, drill.score);
    drill.score += points;
    emit({ type: "gain", points, times: 1, friend: true });
    return;
  }
  const up = y - target!.y - TARGET.center;
  const off = Math.hypot(x - target!.x, up, z - target!.z);
  const [, points] = RANGE.rings.find(([most]) => off <= most)!;
  const times = timesOf(drill);
  drill.streak++;
  score(drill, points, times, emit);
}

function score(drill: Drill, worth: number, times: number, emit: Emit): void {
  const points = worth * times;
  drill.score += points;
  emit({ type: "gain", points, times, friend: false });
}
