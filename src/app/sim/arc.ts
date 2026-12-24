import type { Fighter } from "./fighter";
import { STEP } from "./fixed-loop";
import type { Ray } from "./ray";
import { ShotHit, trace } from "./trace";
import { areaOf, flightOf } from "./weapon";
import { World, sightOf } from "./world";

/** Points gardés au plus, et pas de simulation entre deux */
const POINTS = 60;
const EVERY = 2;

/** Le chemin annoncé d'une bombe : des points (x, y, z), puis ce qu'elle touche */
export interface Path {
  readonly points: Float32Array;
  count: number;
  hit: ShotHit | null;
}

export const createPath = (): Path => ({
  ...{ points: new Float32Array(POINTS * 3), count: 0, hit: null },
});

const leg: Ray = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };

/** Où tomberait la bombe en relâchant maintenant : les mêmes calculs que le vol */
export function traceArc(world: World, by: Fighter, out: Path): void {
  const { def, drawn } = by.weapon;
  const { charge } = def;
  out.count = 0;
  out.hit = null;
  if (!charge || areaOf(def) === 0 || drawn === 0 || !by.alive) {
    return;
  }
  const from = sightOf(by);
  const { speed } = flightOf(def, Math.max(charge.least, drawn))!;
  let { x, y, z } = from;
  let vy = from.dy * speed;
  const vx = from.dx * speed;
  const vz = from.dz * speed;
  while (out.count < POINTS && !out.hit) {
    out.points.set([x, y, z], out.count * 3);
    out.count++;
    leg.x = x;
    leg.y = y;
    leg.z = z;
    for (let i = 0; i < EVERY; i++) {
      vy -= charge.fall * STEP;
      x += vx * STEP;
      y += vy * STEP;
      z += vz * STEP;
    }
    const far = Math.hypot(x - leg.x, y - leg.y, z - leg.z);
    leg.dx = (x - leg.x) / far;
    leg.dy = (y - leg.y) / far;
    leg.dz = (z - leg.z) / far;
    out.hit = trace(world, by, leg, far);
  }
  // (le trait va jusqu'au point touché)
  if (out.hit && out.count < POINTS) {
    out.points.set([out.hit.x, out.hit.y, out.hit.z], out.count * 3);
    out.count++;
  }
}
