import type { Fighter } from "./fighter";
import type { Ray } from "./ray";
import { rouse } from "./surprises";
import type { Switch } from "./works";
import type { World, WorldEvent } from "./world";

type Emit = (event: WorldEvent) => void;

export const SWITCH = {
  /** D'où l'on atteint un bouton : à plat, et en hauteur depuis les yeux (m) */
  reach: 1.6,
  tall: 1.3,
  /** Rayon d'une cible, un peu large (m) ; une rafale ne la bascule qu'une fois (s) */
  round: 0.38,
  pause: 0.6,
  /** Elle dépasse du mur : la balle s'arrête juste derrière (m) */
  ease: 0.3,
  /** Une dalle : son demi-côté, un peu large (m), et ce qu'elle tient de plus (s) */
  half: 0.55,
  hold: 3,
} as const;

/** Bascule un déclencheur ; faux s'il l'est déjà */
export function setSwitch(
  world: World,
  at: number,
  on: boolean,
  by: Fighter,
  emit: Emit,
): boolean {
  const one = world.works?.switches[at];
  if (!one || one.on === on) {
    return false;
  }
  one.on = on;
  emit({ type: "switch", by, at, on });
  rouse(world, at, by, emit);
  return true;
}

/** Le bouton qu'on peut manœuvrer d'ici, en face et devant soi ; -1 sinon */
export function buttonAt(
  { works }: Pick<World, "works">,
  { body }: Pick<Fighter, "body">,
): number {
  return (works?.switches ?? []).findIndex(({ spot }) => {
    if (spot.kind !== "button") {
      return false;
    }
    const [x, z] = [spot.x - body.x, spot.z - body.z];
    const far = Math.hypot(x, z);
    const front = x * Math.sin(spot.yaw) + z * Math.cos(spot.yaw);
    const ahead = -x * Math.sin(body.yaw) - z * Math.cos(body.yaw);
    return (
      far <= SWITCH.reach &&
      Math.abs(spot.y - body.y - 1.6) < SWITCH.tall &&
      front > 0 &&
      ahead > far * 0.5
    );
  });
}

/** Un tir passe par là, avant de s'arrêter à `far` mètres : il bascule les cibles */
export function shootSwitches(
  world: World,
  by: Fighter,
  ray: Ray,
  far: number,
  emit: Emit,
): void {
  const { works, mirror, match } = world;
  if (!works || mirror || match?.over) {
    return;
  }
  works.switches.forEach((one, at) => {
    const { kind, x, y, z, yaw } = one.spot;
    // (vers où elle regarde : on ne la touche que de face)
    const [nx, nz] = [-Math.sin(yaw), -Math.cos(yaw)];
    const into = ray.dx * nx + ray.dz * nz;
    if (kind !== "target" || one.left > 0 || into > -1e-6) {
      return;
    }
    const t = ((x - ray.x) * nx + (z - ray.z) * nz) / into;
    const gap = Math.hypot(
      ray.x + ray.dx * t - x,
      ray.y + ray.dy * t - y,
      ray.z + ray.dz * t - z,
    );
    if (t > 0 && t <= far + SWITCH.ease && gap <= SWITCH.round) {
      one.left = SWITCH.pause;
      setSwitch(world, at, !one.on, by, emit);
    }
  });
}

const treads = ({ spot }: Switch, { alive, body }: Fighter): boolean =>
  alive &&
  body.grounded &&
  Math.abs(body.x - spot.x) < SWITCH.half &&
  Math.abs(body.z - spot.z) < SWITCH.half &&
  Math.abs(body.y - spot.y) < 0.3;

/** Les dalles s'enfoncent et remontent. L'hôte seul en décide. */
export function stepSwitches(world: World, dt: number, emit: Emit): void {
  const { works, fighters, mirror } = world;
  if (!works || mirror) {
    return;
  }
  works.switches.forEach((one, at) => {
    one.left = Math.max(0, one.left - dt);
    if (one.spot.kind !== "plate") {
      return;
    }
    const by = fighters.find((fighter) => treads(one, fighter));
    if (by) {
      one.left = SWITCH.hold;
      setSwitch(world, at, true, by, emit);
    } else if (one.left === 0) {
      setSwitch(world, at, false, world.me, emit);
    }
  });
}
