import { ARMS } from "./armory";
import { blastAt } from "./blast";
import type { Fighter } from "./fighter";
import { type Ray, castRay } from "./ray";
import type { Block, Room } from "./room";
import type { WeaponDef } from "./weapon";
import type { World, WorldEvent } from "./world";

/** Les modèles de design/vehicles */
export type CarModel =
  | ("taxi_jp" | "kei" | "sport" | "keitruck")
  | ("sedan" | "cab30" | "coupe" | "truck30" | "milk" | "finned");

type Volume = Pick<Block, "min" | "max">;

/** Une voiture garée : les blocs de la carte la portent, elle ne bouge pas */
export interface CarSpot {
  readonly model: CarModel;
  /** Son milieu, au sol */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Où est l'avant */
  readonly nose: NonNullable<Block["rise"]>;
  /** Son angle exact (rad), quand elle n'est pas garée tout droit (éditeur) */
  readonly yaw?: number;
  /** Le modèle, à cette échelle ; sans elle, 1 */
  readonly scale?: number;
  /** Un peu plus bas que le sol : ses blocs y descendent parfois */
  readonly body: Volume;
  /** Ce qu'il faut toucher */
  readonly engine: Volume;
}

export const CAR = {
  /** Ce que le moteur encaisse avant de prendre feu : six balles de revolver */
  engine: 300,
  /** Le temps de s'éloigner (s) */
  burn: 2,
  /** Comme de la dynamite */
  def: { ...ARMS.dynamite, damage: 120, blast: 4.5, mild: 1 } as WeaponDef,
  /** La balle s'éteint juste sur la tôle (m) */
  ease: 0.08,
  /** Un bot s'écarte un peu plus loin que le souffle (m) */
  fear: 1,
} as const;

/** Dans l'ordre : on ne revient jamais en arrière */
const MODES = ["whole", "smoke", "burn", "wreck"] as const;
export type CarMode = (typeof MODES)[number];

export interface Car {
  readonly spot: CarSpot;
  mode: CarMode;
  /** Ce que le moteur a déjà encaissé */
  hurt: number;
  /** Depuis quand elle est dans cet état (s) */
  since: number;
  /** Qui y a mis le feu */
  by: Fighter | null;
}

export interface CarEvent {
  readonly type: "engine";
  readonly at: number;
  readonly by: Fighter;
  readonly state: Exclude<CarMode, "whole">;
}

type Emit = (event: WorldEvent) => void;

/**
 * Gare une voiture : demi-longueur, demi-largeur et hauteur, puis où commence le capot,
 * devant le milieu, et sa hauteur (m).
 */
export function carAt(
  model: CarModel,
  x: number,
  y: number,
  z: number,
  nose: CarSpot["nose"],
  [long, wide, tall]: readonly [number, number, number],
  [hood, top]: readonly [number, number],
): CarSpot {
  const part = (from: number, to: number, high: number, low = 0): Volume => {
    const foot = y - low;
    const [a, b] = nose[1] === "+" ? [from, to] : [-to, -from];
    return nose[0] === "x"
      ? { min: [x + a, foot, z - wide], max: [x + b, y + high, z + wide] }
      : { min: [x - wide, foot, z + a], max: [x + wide, y + high, z + b] };
  };
  const [body, engine] = [part(-long, long, tall, 0.2), part(hood, long, top)];
  return { model, x, y, z, nose, body, engine };
}

export const createCars = ({ cars = [] }: Room): Car[] =>
  cars.map((spot) => ({ spot, mode: "whole", hurt: 0, since: 0, by: null }));

export function mendCars(cars: readonly Car[]): void {
  for (const car of cars) {
    Object.assign(car, { mode: "whole", hurt: 0, since: 0, by: null });
  }
}

/** Le milieu du moteur, là où ça brûle et d'où part le souffle */
export function engineOf({ engine: { min, max } }: CarSpot) {
  return {
    x: (min[0] + max[0]) / 2,
    y: min[1] + 0.9,
    z: (min[2] + max[2]) / 2,
  };
}

/** Du point au moteur (m) */
function gapTo(
  { engine: { min, max } }: CarSpot,
  ...at: readonly [x: number, y: number, z: number]
): number {
  const off = at.map((v, k) => Math.max(min[k]! - v, 0, v - max[k]!));
  return Math.hypot(...off);
}

function enter(
  world: World,
  at: number,
  state: CarEvent["state"],
  by: Fighter,
  emit: Emit,
): void {
  const car = world.cars[at]!;
  Object.assign(car, { mode: state, since: 0, by });
  emit({ type: "engine", at, by, state });
  if (state !== "wreck") {
    return;
  }
  const from = engineOf(car.spot);
  const { def } = CAR;
  emit({ type: "burst", by, def, ...from });
  // (sa propre carrosserie n'abrite personne)
  const spot = { ...from, nx: 0, ny: 1, nz: 0 };
  blastAt(world, by, def, spot, null, emit, car.spot.body);
}

const intact = ({ mode }: Car) => mode === "whole" || mode === "smoke";

/** L'hôte seul décide */
const closed = ({ mirror, match }: World) => mirror || match?.over;

/** Un tir est passé par là, et s'est arrêté à `far` mètres */
export function shootCars(
  world: World,
  by: Fighter,
  ray: Ray,
  far: number,
  damage: number,
  emit: Emit,
): void {
  if (closed(world)) {
    return;
  }
  const { ease } = CAR;
  world.cars.forEach((car, at) => {
    if (!intact(car)) {
      return;
    }
    const { min, max } = car.spot.engine;
    const skin: Block = {
      look: "sand",
      min: [min[0] - ease, min[1] - ease, min[2] - ease],
      max: [max[0] + ease, max[1] + ease, max[2] + ease],
    };
    if (!castRay(ray, [skin], [], far)) {
      return;
    }
    car.hurt += damage;
    if (car.hurt >= CAR.engine) {
      enter(world, at, "burn", by, emit);
    } else if (car.hurt >= CAR.engine / 2 && car.mode === "whole") {
      enter(world, at, "smoke", by, emit);
    }
  });
}

/** Une explosion y met le feu d'un coup */
export function blastCars(
  world: World,
  by: Fighter,
  { x, y, z }: { x: number; y: number; z: number },
  reach: number,
  emit: Emit,
): void {
  if (closed(world)) {
    return;
  }
  world.cars.forEach((car, at) => {
    if (intact(car) && gapTo(car.spot, x, y, z) < reach) {
      enter(world, at, "burn", by, emit);
    }
  });
}

export function stepCars(world: World, dt: number, emit: Emit): void {
  world.cars.forEach((car, at) => {
    car.since += dt;
    if (closed(world)) {
      return;
    }
    if (car.mode === "burn" && car.since >= CAR.burn) {
      enter(world, at, "wreck", car.by!, emit);
    } else if (intact(car)) {
      const fire = world.fires.find(
        ({ left, x, y, z, radius }) =>
          left > 0 && gapTo(car.spot, x, y, z) < radius,
      );
      if (fire?.by) {
        enter(world, at, "burn", fire.by, emit);
      }
    }
  });
}

/** La voiture en feu trop près de lui ; un bot s'en écarte */
export const menaces = (
  { mode, spot }: Car,
  { x, y, z }: { x: number; y: number; z: number },
): boolean =>
  mode === "burn" && gapTo(spot, x, y, z) < CAR.def.blast! + CAR.fear;

export const packCar = ({ by, at, state }: CarEvent) =>
  ["engine", by.id, at, MODES.indexOf(state)] as const;

/** L'hôte l'a dit ; `tell` reçoit l'explosion */
export function applyCar(
  world: World,
  by: Fighter,
  at: unknown,
  mode: unknown,
  tell: Emit,
): WorldEvent | null {
  const car = typeof at === "number" ? world.cars[at] : undefined;
  const state = typeof mode === "number" ? MODES[mode] : undefined;
  if (!car || !state || state === "whole" || car.mode === "wreck") {
    return null;
  }
  let event: WorldEvent | null = null;
  enter(world, at as number, state, by, (e) =>
    e.type === "engine" ? (event = e) : tell(e),
  );
  return event;
}
