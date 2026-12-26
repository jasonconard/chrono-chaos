import type { Fighter } from "./fighter";
import type { MoveInput } from "./player";
import type { Ray } from "./ray";
import { type Gun, holdAim, manning, release, take } from "./turret";
import { type WeaponDef, createWeapon } from "./weapon";
import type { Camera, CameraSpot, Screen, ScreenSpot, Works } from "./works";
import type { World, WorldEvent } from "./world";

type Emit = (event: WorldEvent) => void;

export const SCREEN = {
  /** D'où l'on s'assoit (m) */
  reach: 1.2,
  /** Jusqu'où tourne une caméra : de chaque côté, vers le bas et vers le haut (rad) */
  ...{ arc: 1.25, down: 1.1, up: 0.25 },
  /** Vers où elle regarde d'abord (rad) */
  rest: -0.35,
  /** Son objectif dépasse du mur, et ce qu'on peut en toucher (m) */
  ...{ out: 0.35, round: 0.3 },
  /** Cassée, elle revient après (s) */
  mend: 30,
  /** Sans fil, un ordinateur montre les premières */
  most: 3,
} as const;

/** Moins forte qu'une tourelle : on tire de haut, à l'abri des regards */
export const CAMERA_GUN: WeaponDef = {
  ...{ id: "minigun", hold: "rifle", damage: 12, interval: 0.11 },
  ...{ magazine: 36, spare: 999, reload: 3, range: 60 },
  ...{ fades: [20, 50], kick: 0.002 },
};

export const createScreen = (spot: ScreenSpot): Screen => ({
  ...{ spot, by: null, own: null, rest: 0, cooled: 0 },
  weapon: createWeapon(CAMERA_GUN),
  ...{ cam: 0, yaw: 0, pitch: 0 },
});

export const createCamera = (spot: CameraSpot): Camera => ({ spot, left: 0 });

type Post = Pick<World, "works">;

/** L'ordinateur où il est assis */
export const screenOf = ({ works }: Post, who: Fighter): Screen | null =>
  works?.screens.find(({ by }) => by === who) ?? null;

/** À une tourelle ou devant un ordinateur : ce qu'il a en main n'est pas à lui */
export const seated = (
  world: Pick<World, "works" | "turret">,
  who: Fighter,
): boolean => manning(world, who) || screenOf(world, who) !== null;

/** Les caméras de cet ordinateur : celles de ses fils, ou les premières */
export const camsOf = (
  { cameras }: Works,
  { spot: { cams } }: Screen,
): readonly number[] =>
  cams.length > 0 ? cams : [...cameras.keys()].slice(0, SCREEN.most);

/** La prochaine caméra en état, après celle-ci ou elle-même en dernier ; -1 : aucune */
function nextCam(works: Works, screen: Screen, from: number): number {
  const cams = camsOf(works, screen);
  const at = cams.indexOf(from);
  const turn = cams.map((_, k) => cams[(at + 1 + k) % cams.length]!);
  return turn.find((cam) => works.cameras[cam]!.left === 0) ?? -1;
}

/** L'ordinateur libre devant lui ; nul s'il n'y en a pas, ou s'il ne montre rien */
function screenNear({ works }: Post, who: Fighter): Screen | null {
  const { body, alive, sick, feral } = who;
  if (!works || !alive || sick || feral) {
    return null;
  }
  const near = works.screens.find(
    ({ by, spot: { x, y, z } }) =>
      by === null &&
      Math.abs(body.y - y) < 0.6 &&
      Math.hypot(body.x - x, body.z - z) < SCREEN.reach,
  );
  return near && nextCam(works, near, -1) >= 0 ? near : null;
}

export const canWatch = (world: Post, who: Fighter): boolean =>
  screenNear(world, who) !== null;

/** Montre cette caméra, droit devant elle */
function tune(works: Works, screen: Screen, cam: number, emit: Emit): void {
  screen.cam = cam;
  screen.yaw = works.cameras[cam]!.spot.yaw;
  screen.pitch = SCREEN.rest;
  emit({ type: "watch", who: screen.by!, at: cam });
}

/** S'assoit devant l'ordinateur d'à côté ; faux s'il n'y en a pas */
export function sitDown(world: Post, who: Fighter, emit: Emit): boolean {
  const screen = screenNear(world, who);
  if (!screen) {
    return false;
  }
  take(screen, who);
  emit({ type: "swap", who });
  tune(world.works!, screen, nextCam(world.works!, screen, -1), emit);
  return true;
}

/** Se lève, s'il était assis */
export function standFrom(world: Post, who: Fighter, emit: Emit): void {
  const screen = screenOf(world, who);
  if (screen) {
    release(screen);
    screen.cam = 0;
    emit({ type: "swap", who });
    emit({ type: "watch", who, at: -1 });
  }
}

/**
 * Assis : il tourne la caméra, ou passe à la suivante. Faux s'il se lève, ou s'il ne reste
 * plus une caméra.
 */
export function attend(
  world: Post,
  screen: Screen,
  wish: MoveInput & { swap?: boolean; use?: boolean },
  emit: Emit,
): boolean {
  const works = world.works!;
  const who = screen.by!;
  const broken = works.cameras[screen.cam]!.left > 0;
  const next =
    broken || wish.swap ? nextCam(works, screen, screen.cam) : screen.cam;
  if (who.sick || wish.use || wish.jump || next < 0) {
    standFrom(world, who, emit);
    wish.use = wish.jump = false;
    return false;
  }
  if (next !== screen.cam) {
    tune(works, screen, next, emit);
    return true;
  }
  holdAim(works.cameras[next]!.spot, wish, SCREEN);
  screen.yaw = wish.yaw;
  screen.pitch = wish.pitch;
  return true;
}

/** Ce que voit la caméra, si quelqu'un est assis là : d'où partent ses tirs */
export function lensOf(world: Post, who: Fighter): Ray | null {
  const screen = screenOf(world, who);
  if (!screen) {
    return null;
  }
  const { yaw, pitch, cam } = screen;
  const { x, y, z, yaw: out } = world.works!.cameras[cam]!.spot;
  return {
    ...{ x: x - Math.sin(out) * SCREEN.out, y },
    z: z - Math.cos(out) * SCREEN.out,
    dx: -Math.sin(yaw) * Math.cos(pitch),
    dy: Math.sin(pitch),
    dz: -Math.cos(yaw) * Math.cos(pitch),
  };
}

/** Un tir passe par là, avant de s'arrêter à `far` mètres : il casse les caméras */
export function shootCameras(
  { works, match }: World,
  by: Fighter,
  ray: Ray,
  far: number,
  emit: Emit,
): void {
  if (match?.over) {
    return;
  }
  works?.cameras.forEach((camera, at) => {
    const { x, y, z, yaw } = camera.spot;
    const [px, py, pz] = [
      x - Math.sin(yaw) * SCREEN.out * 0.5 - ray.x,
      y - ray.y,
      z - Math.cos(yaw) * SCREEN.out * 0.5 - ray.z,
    ];
    const t = px * ray.dx + py * ray.dy + pz * ray.dz;
    const gap = Math.hypot(px - ray.dx * t, py - ray.dy * t, pz - ray.dz * t);
    if (
      camera.left === 0 &&
      t > 0 &&
      t <= far + SCREEN.round &&
      gap <= SCREEN.round
    ) {
      camera.left = SCREEN.mend;
      emit({ type: "blind", at, by });
    }
  });
}

/** Les caméras cassées reviennent, les canons refroidissent */
export function stepScreens(
  { works }: Post,
  dt: number,
  cool: (gun: Gun, dt: number) => void,
): void {
  works?.cameras.forEach((one) => (one.left = Math.max(0, one.left - dt)));
  works?.screens.forEach((screen) => cool(screen, dt));
}
