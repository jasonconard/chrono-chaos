import type { Fighter } from "./fighter";
import { eyeOf } from "./player";
import { type Ray, castRay } from "./ray";
import type { Room } from "./room";
import { type World, type WorldEvent, hurt } from "./world";

/** Où il est assis, et vers où il regarde (rad) */
export type Perch = readonly [x: number, y: number, z: number, turn: number];

export const CATS_RULE = {
  /** Il se ramasse : le temps de se cacher (s) */
  crouch: 0.5,
  /** Vitesse du bond (m/s), sa durée au moins et au plus (s), et sa hauteur (m) */
  ...{ pace: 13, least: 0.35, most: 1.6, high: 1.6 },
  /** Plus loin, il se contente de regarder (m) */
  reach: 24,
  /** Accroché au visage (s), et quand il griffe */
  cling: 1.8,
  scratches: [0.25, 0.85, 1.45],
  damage: 22,
  /** Il rentre (s), puis boude (s) */
  ...{ home: 0.8, sulk: 10 },
  /** Une balle qui passe à cette distance de lui compte (m) */
  near: 0.4,
} as const;

export interface Cat {
  readonly perch: Perch;
  x: number;
  y: number;
  z: number;
  /** Assis, ramassé, en l'air, accroché à un visage, ou sur le retour */
  mode: "sit" | "crouch" | "leap" | "cling" | "home";
  /** Depuis quand (s) */
  since: number;
  /** Celui qui l'a dérangé */
  prey: Fighter | null;
  /** D'où part son bond, et combien de temps il dure (s) */
  readonly from: { x: number; y: number; z: number };
  time: number;
  /** Avant de réagir encore (s) */
  sulk: number;
}

export type CatEvent =
  /** Dérangé, il crache ; puis il atteint un visage */
  | { type: "hiss"; who: Fighter; at: number }
  | { type: "pounce"; who: Fighter; at: number }
  /** Il bondit, pour `time` secondes ; il rentre */
  | { type: "bound"; at: number; time: number }
  | { type: "scram"; at: number };

type Emit = (event: WorldEvent) => void;

export const createCats = ({ cats = [] }: Pick<Room, "cats">): Cat[] =>
  cats.map((perch) => {
    const [x, y, z] = perch;
    return {
      ...{ perch, x, y, z, mode: "sit", since: 0, prey: null },
      ...{ from: { x, y, z }, time: 0, sulk: 0 },
    };
  });

export function resetCats(cats: readonly Cat[]): void {
  for (const cat of cats) {
    const [x, y, z] = cat.perch;
    Object.assign(cat, { x, y, z, mode: "sit", since: 0, prey: null, sulk: 0 });
  }
}

/** Un tir de `by` passe par là, avant de s'arrêter à `far` mètres */
export function provoke(
  { cats, mirror }: Pick<World, "cats" | "mirror">,
  by: Fighter,
  ray: Ray,
  far: number,
  emit: Emit,
): void {
  // (en ligne, l'hôte seul les fâche)
  if (mirror) {
    return;
  }
  cats.forEach((cat, at) => {
    const [dx, dy, dz] = [cat.x - ray.x, cat.y + 0.3 - ray.y, cat.z - ray.z];
    const along = dx * ray.dx + dy * ray.dy + dz * ray.dz;
    const aside = Math.sqrt(
      Math.max(0, dx * dx + dy * dy + dz * dz - along * along),
    );
    if (along > 0 && along < far + 0.3 && aside < CATS_RULE.near) {
      anger(cat, at, by, emit);
    }
  });
}

/** Une explosion les dérange aussi */
export function startle(
  { cats, mirror }: Pick<World, "cats" | "mirror">,
  by: Fighter,
  { x, y, z }: { x: number; y: number; z: number },
  reach: number,
  emit: Emit,
): void {
  if (mirror) {
    return;
  }
  cats.forEach((cat, at) => {
    if (Math.hypot(cat.x - x, cat.y - y, cat.z - z) < reach) {
      anger(cat, at, by, emit);
    }
  });
}

function anger(cat: Cat, at: number, by: Fighter, emit: Emit): void {
  const { x, z } = by.body;
  const close = Math.hypot(cat.x - x, cat.z - z) < CATS_RULE.reach;
  if (cat.mode === "sit" && cat.sulk === 0 && by.alive && close) {
    turn(cat, "crouch");
    cat.prey = by;
    emit({ type: "hiss", who: by, at });
  }
}

function turn(cat: Cat, mode: Cat["mode"]): void {
  cat.mode = mode;
  cat.since = 0;
  const { x, y, z } = cat;
  Object.assign(cat.from, { x, y, z });
}

const face = { x: 0, y: 0, z: 0 };
const ray: Ray = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };

/** Voit-il ce visage ? Pose aussi `face`, et rend la distance ; nulle s'il est caché */
function sees({ room }: World, cat: Cat, prey: Fighter): number | null {
  eyeOf(prey.body, face);
  const y = cat.y + 0.4;
  const [dx, dy, dz] = [face.x - cat.x, face.y - y, face.z - cat.z];
  const far = Math.max(0.01, Math.hypot(dx, dy, dz));
  Object.assign(ray, { x: cat.x, y, z: cat.z });
  Object.assign(ray, { dx: dx / far, dy: dy / far, dz: dz / far });
  return castRay(ray, room.blocks, [], far) ? null : far;
}

/** De `from` à `to`, en cloche */
function fly(cat: Cat, to: typeof face, k: number, high: number): void {
  const { from } = cat;
  cat.x = from.x + (to.x - from.x) * k;
  cat.y = from.y + (to.y - from.y) * k + Math.sin(Math.PI * k) * high;
  cat.z = from.z + (to.z - from.z) * k;
}

/** Une glissade ou une roulade le décroche */
const shakes = ({ mode }: Fighter["body"]["stance"]): boolean =>
  mode === "slide" || mode === "roll" || mode === "vault";

/** En l'air ou accroché : il suit ce visage */
function follow(cat: Cat, prey: Fighter): void {
  if (cat.mode === "leap") {
    const k = Math.min(1, cat.since / cat.time);
    const high = CATS_RULE.high * Math.min(1, cat.time);
    fly(cat, eyeOf(prey.body, face), k, high);
  } else if (cat.mode === "cling") {
    Object.assign(cat, eyeOf(prey.body, face));
  }
}

function bound(cat: Cat, time: number): void {
  turn(cat, "leap");
  cat.time = time;
}

/** Chez un invité : ce que l'hôte raconte d'un chat */
export function tellCat(cat: Cat, event: CatEvent): void {
  if (event.type === "hiss") {
    turn(cat, "crouch");
    cat.prey = event.who;
  } else if (event.type === "scram") {
    turn(cat, "home");
  } else if (event.type === "bound") {
    bound(cat, event.time);
  } else {
    cat.prey = event.who;
    turn(cat, "cling");
  }
}

export function stepCats(world: World, dt: number, emit: Emit): void {
  world.cats.forEach((cat, at) => {
    if (cat.mode === "sit") {
      cat.sulk = Math.max(0, cat.sulk - dt);
      return;
    }
    const before = cat.since;
    cat.since += dt;
    if (cat.mode === "home") {
      const [x, y, z] = cat.perch;
      const k = Math.min(1, cat.since / CATS_RULE.home);
      fly(cat, { x, y, z }, k, 1);
      if (k === 1) {
        Object.assign(cat, { x, y, z, mode: "sit", prey: null });
        cat.sulk = CATS_RULE.sulk;
      }
      return;
    }
    const prey = cat.prey!;
    if (world.mirror) {
      follow(cat, prey);
      return;
    }
    const leave = () => {
      turn(cat, "home");
      emit({ type: "scram", at });
    };
    if (!prey.alive) {
      leave();
    } else if (cat.mode === "crouch" && cat.since >= CATS_RULE.crouch) {
      const far = sees(world, cat, prey);
      if (far === null) {
        leave();
        return;
      }
      const { pace, least, most } = CATS_RULE;
      bound(cat, Math.min(most, Math.max(least, far / pace)));
      emit({ type: "bound", at, time: cat.time });
    } else if (cat.mode === "leap") {
      if (sees(world, cat, prey) === null) {
        leave();
        return;
      }
      follow(cat, prey);
      if (cat.since >= cat.time) {
        turn(cat, "cling");
        emit({ type: "pounce", who: prey, at });
      }
    } else if (cat.mode === "cling") {
      follow(cat, prey);
      const over = cat.since >= CATS_RULE.cling;
      if (over || shakes(prey.body.stance)) {
        leave();
      } else if (
        CATS_RULE.scratches.some((t) => before < t && cat.since >= t)
      ) {
        // (personne n'y gagne de point)
        hurt(
          ...([world, prey, prey, "torso", "L", CATS_RULE.damage] as const),
          ...([emit, "cat"] as const),
        );
      }
    }
  });
}
