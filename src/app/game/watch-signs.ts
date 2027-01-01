import type { Guard, Mood } from "../sim/guard";
import type { Player } from "../sim/player";
import { SIGHT } from "../sim/senses";
import { STEALTH } from "../sim/stealth";
import { type Ghost, ghostsOf } from "../sim/watch";
import { LENS, type Lens, lensFan } from "../sim/watchers";
import type { World } from "../sim/world";
import { RADAR } from "./radar";

/** Un garde sur le cadran. Réutilisé d'une image à l'autre. */
export interface GuardSign {
  /** De -1 à 1 : à droite, et devant ; au-delà, hors du cadran */
  x: number;
  y: number;
  /** Un étage plus haut, le même, ou plus bas */
  level: -1 | 0 | 1;
  mood: Mood;
  asleep: boolean;
  /** Sa jauge, de 0 à 1, et de quel côté il est (rad, positif à droite) */
  gauge: number;
  angle: number;
  /** Il me voit en ce moment */
  sees: boolean;
  /** Une caméra : un carré sur le cadran ; aveugle, elle est `asleep` */
  readonly camera: boolean;
  /** Le bord de son regard, de gauche à droite : x puis y */
  readonly edge: Float32Array;
}

interface Point {
  x: number;
  y: number;
}

/** Ce que les gardes voient et croient, vu d'au-dessus et de soi */
export interface WatchSigns {
  readonly guards: readonly GuardSign[];
  /** Où ils vous croient */
  readonly ghosts: readonly Point[];
  /** La suite du trajet, ramenée au bord si elle est loin */
  readonly goal: Point;
  /** D'où l'on m'entend, sur le rayon du cadran */
  ring: number;
}

/** Croire demande de relire toute la carte : pas à chaque image (s) */
const PONDER = 0.2;

export class WatchReader {
  private readonly signs;
  private readonly found: Ghost[] = [];
  private age = PONDER;

  constructor(
    guards: readonly Guard[],
    private readonly lenses: readonly Lens[] = [],
  ) {
    const sign = (rays: number, camera: boolean) => ({
      ...{ x: 0, y: 0, level: 0 as -1 | 0 | 1, mood: "calm" as Mood },
      ...{ asleep: false, gauge: 0, angle: 0, sees: false, camera },
      edge: new Float32Array(rays * 2),
    });
    this.signs = {
      guards: [
        ...guards.map(({ cone }) => sign(cone.length, false)),
        ...lenses.map(() => sign(LENS.rays, true)),
      ],
      ghosts: [] as Point[],
      goal: { x: 0, y: 0 },
      ring: 0,
    };
  }

  /** Valable jusqu'au prochain appel */
  step(world: World, dt: number): WatchSigns {
    const { signs } = this;
    const { body } = world.me;
    world.watch!.guards.forEach((guard, i) =>
      this.read(guard, body, signs.guards[i]!),
    );
    this.lenses.forEach((lens, i) =>
      this.film(lens, world, signs.guards[world.watch!.guards.length + i]!),
    );
    signs.ring = world.watch!.loud / RADAR.range;
    this.age += dt;
    if (this.age >= PONDER) {
      this.age = 0;
      ghostsOf(world, this.found);
    }
    signs.ghosts.length = this.found.length;
    this.found.forEach((ghost, i) =>
      see(body, ghost.x, ghost.z, (signs.ghosts[i] ??= { x: 0, y: 0 })),
    );
    const { plan, stage } = world.stealth!;
    const { x, z } = plan.stages[stage]!.next;
    see(body, x, z, signs.goal);
    const far = Math.max(1, Math.hypot(signs.goal.x, signs.goal.y));
    signs.goal.x /= far;
    signs.goal.y /= far;
    return signs;
  }

  /** Une caméra : elle a la couleur de son voyant */
  private film(lens: Lens, { me: { body }, room }: World, out: GuardSign) {
    const { spot: at, gauge, red, blind, sees } = lens;
    see(body, at.x, at.z, out);
    out.angle = Math.atan2(out.x, out.y);
    out.level = levelOf(at.floor - body.y);
    out.asleep = blind > 0;
    out.mood = red > 0 ? "alert" : gauge > 0 ? "search" : "calm";
    out.gauge = red > 0 && !sees ? 0 : gauge;
    out.sees = sees && blind === 0;
    // (celles des autres étages ne se dessinent pas : pas de rayons pour rien)
    if (out.level === 0 && !out.asleep && Math.hypot(out.x, out.y) < 1.6) {
      lensFan(lens, room, edge);
      for (let i = 0; i < edge.length; i += 2) {
        see(body, edge[i]!, edge[i + 1]!, spot);
        out.edge[i] = spot.x;
        out.edge[i + 1] = spot.y;
      }
    }
  }

  private read(guard: Guard, me: Player, out: GuardSign): void {
    const { fighter, cone, mood, gauge, rate } = guard;
    const { x, y, z, yaw } = fighter.body;
    see(me, x, z, out);
    out.angle = Math.atan2(out.x, out.y);
    out.level = levelOf(y - me.y);
    out.asleep = !fighter.alive;
    out.mood = mood;
    out.gauge = mood === "alert" ? 1 : gauge;
    out.sees = rate > 0 && fighter.alive;
    const last = cone.length - 1;
    for (let i = 0; i <= last; i++) {
      const at = yaw + SIGHT.half * (1 - (2 * i) / last);
      const far = cone[i]!;
      see(me, x - Math.sin(at) * far, z - Math.cos(at) * far, spot);
      out.edge[2 * i] = spot.x;
      out.edge[2 * i + 1] = spot.y;
    }
  }
}

const levelOf = (up: number) =>
  up > STEALTH.floor ? 1 : up < -STEALTH.floor ? -1 : 0;

const edge = new Float32Array(LENS.rays * 2);
const spot: Point = { x: 0, y: 0 };

/** Un endroit du monde, vu de soi : à droite, et devant */
function see({ x, z, yaw }: Player, ax: number, az: number, out: Point): void {
  const [dx, dz] = [(ax - x) / RADAR.range, (az - z) / RADAR.range];
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  out.x = dx * cos - dz * sin;
  out.y = -dx * sin - dz * cos;
}
