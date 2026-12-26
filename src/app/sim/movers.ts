import { BODY } from "./collide";
import { createCamera, createScreen } from "./screens";
import { release } from "./turret";
import type { Fighter } from "./fighter";
import { trigger } from "./mines";
import { nearby } from "./nearby";
import type { Block } from "./room";
import { standUp } from "./stance";
import {
  type Mover,
  type MoverSpot,
  type Moving,
  type Works,
  type WorksSpec,
  isCalled,
} from "./works";
import type { World, WorldEvent } from "./world";

type Emit = (event: WorldEvent) => void;

/** Une porte, une herse, un passage secret */
export const SHUT = {
  /** Le temps de monter (s) */
  time: { door: 0.45, gate: 0.7, secret: 0.9 },
  /** D'où on l'ouvre à la main : en face, puis sans la regarder (m) */
  reach: 1.4,
  close: 0.75,
  /** Un passage secret sans fil reste ouvert (s) */
  linger: 5,
  /** Ouverte, ce qui en dépasse du linteau (m) */
  rim: 0.02,
} as const;

/** Une plateforme : sa vitesse (m/s) et son arrêt à chaque bout (s) */
export const LIFT = { speed: 2, pause: 1.5 } as const;
/** Ce dont elle s'éloigne d'un joueur distant, le temps que sa position arrive (m) */
const LAG = 0.9;

/** Ce que parcourt une porte ou une plateforme, d'un bout à l'autre */
const sweepOf = ({ min, max, way }: MoverSpot): Moving["sweep"] => {
  const low = min.map((v, k) => v + Math.min(0, way[k]!));
  const high = max.map((v, k) => v + Math.max(0, way[k]!));
  return {
    min: low as unknown as Block["min"],
    max: high as unknown as Block["max"],
  };
};

const moverOf = (spot: MoverSpot): Mover => ({
  ...{ spot, k: 0, goal: 0, want: 0, rest: restOf(spot) },
  block: {
    look: "plank",
    hidden: true,
    min: [...spot.min],
    max: [...spot.max],
    sweep: sweepOf(spot),
    ...(spot.kind === "gate" ? { open: true } : {}),
  },
});

const restOf = ({ kind, by }: MoverSpot): number =>
  kind === "platform" && by.length === 0 ? LIFT.pause : 0;

/** Les mécanismes d'une partie, au repos ; chaque partie a les siens */
export const createWorks = (
  spec: WorksSpec | undefined,
  online = false,
): Works | null =>
  spec
    ? {
        spec,
        switches: spec.switches.map((spot) => ({ spot, on: false, left: 0 })),
        movers: spec.movers.map(moverOf),
        screens: online ? [] : (spec.screens ?? []).map(createScreen),
        cameras: online ? [] : (spec.cameras ?? []).map(createCamera),
      }
    : null;

export function resetWorks(works: Works | null): void {
  works?.switches.forEach((one) => Object.assign(one, { on: false, left: 0 }));
  works?.movers.forEach((mover) => {
    Object.assign(mover, { goal: 0, want: 0, rest: restOf(mover.spot) });
    place(mover, 0);
  });
  works?.cameras.forEach((one) => (one.left = 0));
  works?.screens.forEach((screen) => {
    release(screen);
    screen.cam = 0;
  });
}

/** La met à cet endroit de son parcours */
export function place(mover: Mover, k: number): void {
  const { spot, block } = mover;
  const { min, max, way, kind } = spot;
  mover.k = k;
  if (kind === "platform") {
    for (let axis = 0; axis < 3; axis++) {
      block.min[axis] = min[axis]! + way[axis]! * k;
      block.max[axis] = max[axis]! + way[axis]! * k;
    }
    return;
  }
  block.min[1] = Math.min(max[1] - SHUT.rim, min[1] + (max[1] - min[1]) * k);
}

/** La même distance, du bord d'un bloc vu de haut */
const gapTo = (
  { min, max }: Pick<Block, "min" | "max">,
  { x, z }: { readonly x: number; readonly z: number },
): number =>
  Math.hypot(
    Math.max(min[0] - x, 0, x - max[0]),
    Math.max(min[2] - z, 0, z - max[2]),
  );

const tallOf = ({ height, grown }: Fighter["body"]): number =>
  (height ?? BODY.height) * (grown ?? 1);

/** Quelqu'un est dans le passage : pas seulement appuyé contre la porte */
const inside = ({ spot }: Mover, { alive, body }: Fighter): boolean =>
  alive &&
  gapTo(spot, body) < BODY.radius - 0.05 &&
  body.y < spot.max[1] &&
  body.y + tallOf(body) > spot.min[1];

/** Porté par cette plateforme */
const rides = ({ block }: Mover, { alive, body }: Fighter): boolean =>
  alive &&
  body.grounded &&
  Math.abs(body.y - block.max[1]) < 0.06 &&
  gapTo(block, body) === 0;

/** Réutilisé à chaque pas */
const next: Pick<Moving, "min" | "max"> = { min: [0, 0, 0], max: [0, 0, 0] };

/** Quelqu'un l'empêche d'avancer d'autant ; ou un passager toucherait le plafond */
function stuckBy(world: World, mover: Mover, step: readonly number[]): boolean {
  const { block } = mover;
  for (let axis = 0; axis < 3; axis++) {
    next.min[axis] = block.min[axis]! + step[axis]!;
    next.max[axis] = block.max[axis]! + step[axis]!;
  }
  return world.fighters.some((fighter) => {
    const { alive, body } = fighter;
    const head = body.y + tallOf(body);
    if (rides(mover, fighter)) {
      return (
        step[1]! > 0 &&
        nearby(world.room.blocks, body.x, body.z).some(
          (other) =>
            other !== block &&
            other.min[1] >= head - 0.05 &&
            other.min[1] < head + step[1]! &&
            gapTo(other, body) < BODY.radius - 0.02,
        )
      );
    }
    return (
      alive &&
      gapTo(next, body) < BODY.radius - 0.02 &&
      next.min[1] < head - 0.01 &&
      // (plus bas, il monte dessus)
      next.max[1] > body.y + BODY.stride
    );
  });
}

/** Il se met en route vers ce bout */
function send(world: World, at: number, goal: 0 | 1, emit: Emit): void {
  const mover = world.works!.movers[at]!;
  if (mover.goal !== goal) {
    mover.goal = goal;
    emit({ type: "move", at, goal });
  }
}

/** Ce qu'on y a planté : une flèche tombe, une mine saute */
function shake(world: World, { block }: Mover, emit: Emit): void {
  const near = (at: { x: number; y: number; z: number }) =>
    gapTo(block, at) < 0.06 &&
    at.y > block.min[1] - 0.06 &&
    at.y < block.max[1] + 0.06;
  for (const arrow of world.stuck) {
    if (arrow.left > 0 && near(arrow)) {
      arrow.left = 0;
    }
  }
  if (!world.mirror) {
    world.mines.forEach((mine, at) => {
      if (mine.live && near(mine)) {
        trigger(world, at, emit);
      }
    });
  }
}

/** Avance vers son but ; vrai s'il vient d'y arriver */
function advance(
  world: World,
  mover: Mover,
  step: number,
  emit: Emit,
): boolean {
  const { k, goal } = mover;
  if (k === goal) {
    return false;
  }
  shake(world, mover, emit);
  place(mover, goal ? Math.min(1, k + step) : Math.max(0, k - step));
  return mover.k === goal;
}

function stepDoor(world: World, at: number, dt: number, emit: Emit): void {
  const mover = world.works!.movers[at]!;
  const { spot } = mover;
  if (!world.mirror) {
    if (spot.by.length > 0) {
      mover.want = isCalled(world.works!, spot.by) ? 1 : 0;
    } else if (spot.kind === "secret" && mover.k === 1) {
      mover.rest = Math.max(0, mover.rest - dt);
      mover.want = mover.rest === 0 ? 0 : mover.want;
    }
    const held = mover.k > 0 && world.fighters.some((f) => inside(mover, f));
    send(world, at, held ? 1 : mover.want, emit);
  }
  advance(world, mover, dt / SHUT.time[spot.kind as "door"], emit);
}

function stepLift(world: World, at: number, dt: number, emit: Emit): void {
  const { works, mirror, fighters } = world;
  const mover = works!.movers[at]!;
  const { spot } = mover;
  if (mover.k === mover.goal) {
    mover.rest = Math.max(0, mover.rest - dt);
    if (!mirror && mover.rest === 0) {
      const { by } = spot;
      const called = isCalled(works!, by) ? 1 : 0;
      mover.want = by.length > 0 ? called : mover.goal ? 0 : 1;
      send(world, at, mover.want, emit);
    }
    return;
  }
  fighters.forEach((fighter) => settle(mover, fighter));
  const { way } = spot;
  const part = Math.min(
    (LIFT.speed * dt) / Math.max(0.01, Math.hypot(...way)),
    Math.abs(mover.goal - mover.k),
  );
  const step = way.map((v) => v * (mover.goal ? part : -part));
  if (!mirror && stuckBy(world, mover, step)) {
    send(world, at, mover.goal ? 0 : 1, emit);
    return;
  }
  const riders = fighters.filter((f) => !f.remote && rides(mover, f));
  if (advance(world, mover, part, emit)) {
    mover.rest = LIFT.pause;
  }
  carry(mover, riders, step[0]!, step[2]!);
}

/** Déplace ceux qui sont dessus d'autant ; chaque appareil déplace les siens */
function carry(
  { block }: Mover,
  riders: readonly Fighter[],
  dx: number,
  dz: number,
): void {
  for (const { body } of riders) {
    if (body.stance.mode === "vault") {
      continue;
    }
    if (body.stance.cover) {
      // (son abri ne le suit pas)
      standUp(body.stance);
    }
    body.x += dx;
    body.y = block.max[1];
    body.z += dz;
  }
}

/** L'hôte l'a dit : elle va là, et elle en est à ce point de son parcours */
export function guide(
  { works, fighters }: World,
  at: number,
  goal: 0 | 1,
  k: number,
): void {
  const mover = works!.movers[at]!;
  const riders = fighters.filter((f) => !f.remote && rides(mover, f));
  const [x, , z] = mover.block.min;
  place(mover, k);
  mover.goal = mover.want = goal;
  carry(mover, riders, mover.block.min[0] - x, mover.block.min[2] - z);
}

/**
 * La position d'un autre joueur arrive en retard : il semble s'enfoncer dans la plateforme
 * qui le porte, ou flotter au-dessus. On l'y repose.
 */
function settle({ block }: Mover, { remote, alive, body }: Fighter): void {
  const lag = Math.abs(body.y - block.max[1]);
  if (
    remote &&
    alive &&
    body.grounded &&
    lag < LAG &&
    gapTo(block, body) === 0
  ) {
    body.y = block.max[1];
  }
}

/** Portes et plateformes avancent. L'hôte décide des départs, les autres suivent. */
export function stepMovers(world: World, dt: number, emit: Emit): void {
  world.works?.movers.forEach(({ spot }, at) =>
    (spot.kind === "platform" ? stepLift : stepDoor)(world, at, dt, emit),
  );
}

/** La porte sans fil qu'on peut ouvrir ou fermer d'ici ; -1 sinon */
export function leafAt(
  { works }: Pick<World, "works">,
  { body }: Pick<Fighter, "body">,
): number {
  return (works?.movers ?? []).findIndex((mover) => {
    const { spot, want } = mover;
    const { min, max, along, by } = spot;
    if (!along || by.length > 0) {
      return false;
    }
    const x = body.x - (min[0] + max[0]) / 2;
    const z = body.z - (min[2] + max[2]) / 2;
    const [side, out] = along === "x" ? [x, z] : [z, x];
    const half = (along === "x" ? max[0] - min[0] : max[2] - min[2]) / 2;
    const far = Math.abs(out);
    const level = body.y < max[1] && body.y + tallOf(body) > min[1];
    if (!level || Math.abs(side) > half + 0.2 || far > SHUT.reach) {
      return false;
    }
    if (want === 1 && far < BODY.radius) {
      return false;
    }
    const ahead = along === "x" ? -Math.cos(body.yaw) : -Math.sin(body.yaw);
    return far < SHUT.close || -ahead * Math.sign(out) > 0.4;
  });
}

/** L'ouvre ou la ferme à la main */
export function setLeaf(
  world: World,
  at: number,
  open: boolean,
  emit: Emit,
): void {
  const mover = world.works?.movers[at];
  if (mover) {
    mover.want = open ? 1 : 0;
    mover.rest = SHUT.linger;
    send(world, at, mover.want, emit);
  }
}
