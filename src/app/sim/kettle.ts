import type { Fighter } from "./fighter";
import { type Ray, castRay } from "./ray";
import type { Block, Room } from "./room";
import { World, WorldEvent, hurt } from "./world";

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Un monstre plein de vapeur au-dessus d'une rue */
export interface KettleSpot {
  /** Son corps : un tir dessus le réveille */
  readonly body: Pick<Block, "min" | "max">;
  /** Entre ses yeux, là où l'on vise, et le bout de son bec */
  readonly eye: Point;
  readonly spout: Point;
  /** La bande ébouillantée, balayée dans le sens des x ; `max[1]` : jusqu'où monte la vapeur */
  readonly lane: Pick<Block, "min" | "max">;
}

export const KETTLE = {
  /** Il gronde, puis il balaie la rue, puis il se remplit (s) */
  growl: 1,
  blow: 2.8,
  rest: 20,
  /** Au torse : les deux tiers de la santé, jamais fatal à quelqu'un en pleine forme */
  damage: 85,
  /** Demi-largeur du jet au sol (m) */
  jet: 1.5,
  /** Ce qu'on pardonne autour de lui (m) */
  ease: 0.2,
} as const;

export interface Kettle {
  readonly spot: KettleSpot;
  mode: "ready" | "growl" | "blow" | "rest";
  /** Depuis quand il est dans cet état (s) */
  since: number;
  /** Qui l'a réveillé */
  by: Fighter | null;
  /** Ceux que ce jet a déjà brûlés */
  readonly scalded: Set<number>;
}

type Emit = (event: WorldEvent) => void;

export const createKettle = ({ kettle }: Room): Kettle | null =>
  kettle
    ? {
        ...{ spot: kettle, mode: "ready", since: 0, by: null },
        scalded: new Set(),
      }
    : null;

export function calm(one: Kettle | null): void {
  if (one) {
    enter(one, "ready");
    one.by = null;
  }
}

function enter(one: Kettle, mode: Kettle["mode"]): void {
  one.mode = mode;
  one.since = 0;
}

/** Il se réveille ; `by` l'a voulu */
export function annoy(one: Kettle, by: Fighter): void {
  enter(one, "growl");
  one.by = by;
  one.scalded.clear();
}

/** Où en est le jet, le long de la rue ; nul s'il ne souffle pas */
export const frontOf = ({ mode, since, spot }: Kettle): number | null => {
  const [from, to] = [spot.lane.min[0], spot.lane.max[0]];
  return mode === "blow"
    ? from + (to - from) * Math.min(1, since / KETTLE.blow)
    : null;
};

/** Ce point est-il dans la bande, à `margin` près ? */
export const inSteam = (
  { spot: { lane } }: Kettle,
  { x, y, z }: Point,
  margin: number,
): boolean =>
  x > lane.min[0] - margin &&
  x < lane.max[0] + margin &&
  z > lane.min[2] - margin &&
  z < lane.max[2] + margin &&
  y > lane.min[1] - 0.5 &&
  y < lane.max[1];

/** La bande n'est pas sûre : il gronde, ou le jet n'est pas encore passé par là */
export function scalds(
  one: Kettle | null,
  body: Point,
  margin: number,
): boolean {
  if (!one || (one.mode !== "growl" && one.mode !== "blow")) {
    return false;
  }
  const front = frontOf(one) ?? -Infinity;
  return front < body.x + KETTLE.jet && inSteam(one, body, margin);
}

/** Un tir est passé par là. En ligne, l'hôte seul en décide. */
export function tryKettle(
  { kettle, mirror, match }: World,
  by: Fighter,
  ray: Ray,
  far: number,
  emit: Emit,
): void {
  if (kettle?.mode !== "ready" || mirror || match?.over) {
    return;
  }
  // (son bloc arrête la balle : elle s'éteint juste sur sa peau)
  const { min, max } = kettle.spot.body;
  const { ease } = KETTLE;
  const skin = {
    look: "sand",
    min: [min[0] - ease, min[1] - ease, min[2] - ease],
    max: [max[0] + ease, max[1] + ease, max[2] + ease],
  } as const satisfies Block;
  if (castRay(ray, [skin], [], far)) {
    annoy(kettle, by);
    emit({ type: "growl", by });
  }
}

export function stepKettle(world: World, dt: number, emit: Emit): void {
  const { kettle: one } = world;
  if (!one || one.mode === "ready") {
    return;
  }
  one.since += dt;
  if (one.mode === "growl") {
    if (one.since >= KETTLE.growl) {
      enter(one, "blow");
    }
  } else if (one.mode === "blow") {
    if (!world.mirror) {
      scald(world, one, emit);
    }
    if (one.since >= KETTLE.blow) {
      enter(one, "rest");
    }
  } else if (one.since >= KETTLE.rest) {
    calm(one);
  }
}

function scald(world: World, one: Kettle, emit: Emit): void {
  const front = frontOf(one)!;
  for (const who of world.fighters) {
    const { body, id } = who;
    const near = Math.abs(body.x - front) < KETTLE.jet;
    if (who.alive && near && !one.scalded.has(id) && inSteam(one, body, 0.15)) {
      one.scalded.add(id);
      hurt(
        ...([world, who, one.by ?? who, "torso", "R", KETTLE.damage] as const),
        ...([emit, "burn"] as const),
      );
    }
  }
}
