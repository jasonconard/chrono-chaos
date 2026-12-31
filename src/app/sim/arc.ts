import { Bouncer, meet, rebound } from "./arrows";
import type { Fighter } from "./fighter";
import { STEP } from "./fixed-loop";
import { beamFrom } from "./mines";
import { heftIn } from "./player";
import type { Ray } from "./ray";
import type { ShotHit } from "./trace";
import { areaOf, flightOf } from "./weapon";
import { World, sightOf } from "./world";

/** Points gardés au plus, et pas de simulation entre deux */
const POINTS = 64;
const EVERY = 2;

/** Le chemin annoncé d'une bombe : des points (x, y, z), puis ce qu'elle touche */
export interface Path {
  readonly points: Float32Array;
  count: number;
  /** Là où elle explose ou se colle ; nul : elle se perd au loin */
  hit: ShotHit | null;
  /** Longueur du rayon d'une mine collée là (m) ; 0 : pas de rayon */
  beam: number;
}

export const createPath = (): Path => ({
  ...{ points: new Float32Array(POINTS * 3), count: 0, hit: null, beam: 0 },
});

const leg: Ray = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };
const bomb: Bouncer = {
  ...{ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 },
  still: false,
};

/** Où tomberait la bombe en relâchant maintenant : les mêmes calculs que le vol */
export function traceArc(world: World, by: Fighter, out: Path): void {
  const { def, drawn } = by.weapon;
  const { charge, flight, steady, trap } = def;
  out.count = out.beam = 0;
  out.hit = null;
  const aims = areaOf(def) > 0 || def.lure;
  if (!(charge ?? steady) || !aims || drawn === 0 || !by.alive) {
    return;
  }
  const from = sightOf(by);
  const { speed, fall } = flightOf(def, Math.max(charge?.least ?? 0, drawn))!;
  Object.assign(bomb, { x: from.x, y: from.y, z: from.z, still: false });
  bomb.vx = from.dx * speed;
  bomb.vy = from.dy * speed;
  bomb.vz = from.dz * speed;
  const fuse = flight?.fuse ? Math.round(flight.fuse / STEP) - 1 : Infinity;
  const most = Math.min(fuse, (POINTS - 2) * EVERY);
  const weight = heftIn(world.room);
  let last: ShotHit | null = null;
  mark(out);
  for (let step = 1; step <= most && !out.hit && !bomb.still; step++) {
    bomb.vy -= fall * weight * STEP;
    const pace = Math.hypot(bomb.vx, bomb.vy, bomb.vz);
    leg.x = bomb.x;
    leg.y = bomb.y;
    leg.z = bomb.z;
    leg.dx = bomb.vx / pace;
    leg.dy = bomb.vy / pace;
    leg.dz = bomb.vz / pace;
    const hit = meet(world, by, def, leg, pace * STEP);
    bomb.x += bomb.vx * STEP;
    bomb.y += bomb.vy * STEP;
    bomb.z += bomb.vz * STEP;
    if (hit && flight?.bounce && !hit.fighter && !hit.target) {
      rebound(bomb, { ...leg, ...hit }, flight.bounce);
      last = hit;
    } else if (hit) {
      out.hit = hit;
    }
    if (step % EVERY === 0 && !out.hit) {
      mark(out);
    }
  }
  if (out.hit) {
    // (le trait va jusqu'au point touché)
    mark(out, out.hit);
    out.beam = trap ? beamFrom(world, out.hit) : 0;
  } else if (last) {
    // (sa mèche finit là, par terre ou en l'air)
    mark(out);
    const { x, y, z } = bomb;
    out.hit = { ...last, x, y, z, nx: 0, ny: 1, nz: 0 };
  }
}

function mark(
  out: Path,
  { x, y, z }: { x: number; y: number; z: number } = bomb,
): void {
  const { points, count } = out;
  points[count * 3] = x;
  points[count * 3 + 1] = y;
  points[count * 3 + 2] = z;
  out.count++;
}
