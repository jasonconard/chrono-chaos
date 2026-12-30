import type { Fighter } from "./fighter";
import { flightTo } from "./leaps";
import { MOVE } from "./player";
import { standUp } from "./stance";
import { type PortalSpot, type SpringSpot, isLive } from "./works";
import type { World, WorldEvent } from "./world";

type Emit = (event: WorldEvent) => void;

export const PAD = {
  /** Au milieu d'un téléporteur ; et de combien il faut en sortir pour repartir (m) */
  portal: 0.6,
  leave: 0.2,
  /** Au milieu d'un tremplin (m) */
  spring: 0.6,
} as const;

/** Le rang d'un bout de téléporteur, tous à la suite */
export const padOf = (portal: number, end: 0 | 1): number => 2 * portal + end;

/** Il passe de l'un à l'autre, son élan et son regard tournés vers la sortie */
export function warp(
  { body }: Fighter,
  { ends }: PortalSpot,
  from: 0 | 1,
): void {
  const [entry, exit] = [ends[from], ends[from === 0 ? 1 : 0]];
  const turn = exit.yaw - body.yaw;
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const { vx, vz, stance } = body;
  if (stance.cover || stance.vault) {
    standUp(stance);
  }
  body.vx = vx * cos + vz * sin;
  body.vz = vz * cos - vx * sin;
  body.yaw = exit.yaw;
  body.x = exit.x;
  body.y = exit.y + Math.max(0, body.y - entry.y);
  body.z = exit.z;
  body.eyeLag = 0;
  body.soft = !body.grounded;
}

/** Il part vers l'arrivée ; en l'air, il ne se dirige plus */
export function fling(
  { body }: Fighter,
  { to }: SpringSpot,
  gravity: number,
  dt: number,
): void {
  const { vx, vy, vz } = flightTo(body, to, gravity);
  standUp(body.stance);
  body.vx = vx;
  body.vz = vz;
  // (la chute est comptée au début de chaque pas : un demi-pas d'avance l'annule)
  body.vy = vy + (gravity * dt) / 2;
  body.grounded = false;
  body.airTime = Infinity;
  body.flung = body.bounding = false;
  body.thrown = body.soft = true;
}

/** Chaque appareil emmène ceux qu'il déplace */
export function stepPads(world: World, dt: number, emit: Emit): void {
  const { works, fighters, room } = world;
  if (!works) {
    return;
  }
  for (const who of fighters) {
    if (who.remote || !who.alive) {
      continue;
    }
    takePortal(world, who, emit);
    const { body } = who;
    works.spec.springs.forEach((spring, at) => {
      const near =
        body.grounded &&
        Math.hypot(body.x - spring.x, body.z - spring.z) < PAD.spring &&
        Math.abs(body.y - spring.y) < 0.3;
      if (near && isLive(works, spring.by)) {
        fling(who, spring, room.gravity ?? MOVE.gravity, dt);
        emit({ type: "fling", who, at });
      }
    });
  }
}

function takePortal({ works }: World, who: Fighter, emit: Emit): void {
  const { body } = who;
  works!.spec.portals.forEach((portal, at) => {
    for (const end of [0, 1] as const) {
      const { x, y, z } = portal.ends[end];
      const gap = Math.hypot(body.x - x, body.z - z);
      const pad = padOf(at, end);
      if (body.pad === pad) {
        body.pad = gap > PAD.portal + PAD.leave ? -1 : pad;
      } else if (
        gap < PAD.portal &&
        Math.abs(body.y - y - 0.3) < 0.7 &&
        isLive(works!, portal.by)
      ) {
        warp(who, portal, end);
        body.pad = padOf(at, end === 0 ? 1 : 0);
        emit({ type: "warp", who, at, from: end });
        return;
      }
    }
  });
}
