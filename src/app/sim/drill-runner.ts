import { type Place, leftOf } from "./drill";
import { doorAt } from "./doors";
import { flightOf, pullOf } from "./weapon";
import { castRay } from "./ray";
import { createRng } from "./rng";
import { TARGET } from "./targets";
import { PlayerInput, World, command } from "./world";

/** Comment joue celui qui essaie un défi à la place du joueur */
export interface Knack {
  /** Le temps de réagir (s), la vitesse du poignet (rad/s) */
  readonly react: number;
  readonly turn: number;
  /** L'erreur de visée (rad), et la part de la vitesse à la course */
  readonly shake: number;
  readonly pace: number;
}

const SHARP: Knack = { react: 0.25, turn: 7, shake: 0.004, pace: 1 };

const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
/** Où se tenir pour l'atteindre : à son étage, le plus près possible, sans grimper */
function beside({ nav, me }: World, { x, y, z }: Place): Place {
  const way: number[] = [];
  let best: Place = { x, y, z };
  let least = Infinity;
  nav.eachCell((cell) => {
    const spot = { x: nav.x(cell), y: nav.height(cell), z: nav.z(cell) };
    const far = Math.hypot(spot.x - x, spot.z - z);
    const near = far < least && spot.y < y && spot.y > y - 3.2;
    if (near && nav.path(me.body, spot, way)) {
      least = far;
      best = spot;
    }
  });
  return best;
}

const clamp = (v: number, most: number) => Math.min(most, Math.max(-most, v));

/**
 * Il joue un défi tout seul, pour vérifier qu'il se finit et régler ses médailles
 * (drills.spec.ts). Le jeu ne s'en sert pas.
 */
export function createRunner(knack: Knack = SHARP, seed = 1) {
  const rng = createRng(seed);
  const path: number[] = [];
  let at = 0;
  let goal: unknown = null;
  let wait = 0;
  let target: unknown = null;
  let spot: Place = { x: 0, y: 0, z: 0 };
  let still = 0;
  let mark = { x: 0, z: 0 };
  let shake = [0, 0];

  const look = (
    world: World,
    x: number,
    z: number,
    y: number | null,
    dt: number,
    out: PlayerInput,
  ) => {
    const { body } = world.me;
    const yaw = Math.atan2(body.x - x, body.z - z);
    const left = wrap(yaw - body.yaw);
    out.yaw = body.yaw + clamp(left, knack.turn * dt);
    const rise =
      y === null
        ? 0
        : Math.atan2(y - body.y - 1.6, Math.hypot(x - body.x, z - body.z));
    out.pitch = body.pitch + clamp(rise - body.pitch, knack.turn * dt);
    return Math.max(Math.abs(left), Math.abs(rise - body.pitch));
  };

  const walk = (world: World, to: Place, dt: number, out: PlayerInput) => {
    const { nav, me, doors } = world;
    const { body } = me;
    if (goal !== to) {
      goal = to;
      nav.path(body, to, path);
      at = 0;
    }
    for (let i = Math.min(path.length - 1, at + 6); i > at; i--) {
      if (
        nav.straight(body.x, body.y, body.z, nav.x(path[i]!), nav.z(path[i]!))
      ) {
        at = i;
        break;
      }
    }
    const cell = path[at];
    const [x, z] =
      cell === undefined ? [to.x, to.z] : [nav.x(cell), nav.z(cell)];
    if (Math.hypot(x - body.x, z - body.z) < 0.35 && at < path.length) {
      at++;
    }
    const off = look(world, x, z, null, dt, out);
    // (il freine pour tourner, sinon il tourne en rond)
    out.moveY = knack.pace * (off > 0.6 ? 0.2 : Math.cos(off));
    out.jump = cell !== undefined && at > 0 && nav.leaps(path[at - 1]!, cell);
    const door = doorAt(doors, body);
    out.use = door >= 0 && !doors[door]!.open;
    // Coincé : il saute, et cherche un autre chemin
    still += dt;
    if (still > 0.7) {
      if (Math.hypot(mark.x - body.x, mark.z - body.z) < 0.4) {
        out.jump = true;
        goal = null;
      }
      still = 0;
      mark = { x: body.x, z: body.z };
    }
  };

  const shoot = (
    world: World,
    to: Place,
    key: unknown,
    dt: number,
    out: PlayerInput,
  ) => {
    if (goal !== key) {
      goal = key;
      wait = knack.react;
      shake = [rng() - 0.5, rng() - 0.5].map((v) => v * 2 * knack.shake) as [
        number,
        number,
      ];
    }
    wait -= dt;
    if (wait < -0.8) {
      // (raté : il corrige)
      goal = null;
    }
    if (wait > 0) {
      return;
    }
    const { me } = world;
    const far = Math.hypot(to.x - me.body.x, to.z - me.body.z);
    // (une flèche tombe en chemin)
    const flight = flightOf(me.weapon.def, 1);
    const drop = flight ? (flight.fall * (far / flight.speed) ** 2) / 2 : 0;
    const off = look(
      world,
      to.x + shake[0]! * far,
      to.z + shake[1]! * far,
      to.y + drop + shake[1]! * far,
      dt,
      out,
    );
    const { drawn, def } = me.weapon;
    // (un arc, une lame ou une lunette : tenir à fond, puis lâcher)
    out.fire = pullOf(def) ? drawn < 1 || off > 0.02 : off < 0.02;
  };

  const smash = (world: World, dt: number, out: PlayerInput) => {
    const { drill, props, me, room } = world;
    const { body, weapon } = me;
    const reach = weapon.def.melee ? weapon.def.range * 0.95 : 9;
    let best: Place | null = null;
    let least = Infinity;
    for (const i of drill!.aims) {
      const prop = props[i]!;
      const far = Math.hypot(
        prop.x - body.x,
        prop.y - body.y - 1,
        prop.z - body.z,
      );
      const score = prop === goal ? far - 1.5 : far;
      if (!prop.broken && score < least) {
        least = score;
        best = prop;
      }
    }
    if (!best) {
      return;
    }
    const way = [best.x - body.x, best.y - body.y - 1.6, best.z - body.z];
    const far = Math.hypot(...way);
    const [dx, dy, dz] = way.map((v) => v / far) as [number, number, number];
    const eye = { x: body.x, y: body.y + 1.6, z: body.z, dx, dy, dz };
    if (far < reach && !castRay(eye, room.blocks, [], far - 0.25)) {
      shoot(world, best, best, dt, out);
      return;
    }
    if (target !== best) {
      target = best;
      spot = beside(world, best);
    }
    if (Math.hypot(spot.x - body.x, spot.z - body.z) < 0.4) {
      shoot(world, best, best, dt, out);
    } else {
      walk(world, spot, dt, out);
    }
  };
  return (world: World, dt: number): PlayerInput => {
    const out = command();
    const { drill, me, targets } = world;
    Object.assign(out, { yaw: me.body.yaw, pitch: me.body.pitch });
    if (!drill || drill.wait > 0) {
      return out;
    }
    if (drill.plan.kind === "race") {
      const ring = drill.rings[drill.next];
      if (ring) {
        walk(world, ring, dt, out);
      }
    } else if (drill.plan.kind === "smash") {
      if (leftOf(world) > 0) {
        smash(world, dt, out);
      }
    } else {
      const foe =
        targets.find((one) => one === goal && one.up) ??
        targets.find((one) => one.up && !one.card!.friend);
      if (foe) {
        shoot(world, { ...foe, y: foe.y + TARGET.center }, foe, dt, out);
      }
    }
    return out;
  };
}
