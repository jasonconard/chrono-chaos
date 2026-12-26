import type { Fighter } from "../sim/fighter";
import { castRay } from "../sim/ray";
import { isOut } from "../sim/score";
import type { World } from "../sim/world";

/** Où se tient la caméra : derrière, et au-dessus de la tête (m) */
const BACK = 3;
const UP = 0.6;
const HEAD = 1.5;
/** Le temps de le voir tomber avant d'en suivre un autre (s) */
const MOURN = 2.4;

interface Spot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Plus de vies : la caméra suit ceux qui jouent encore */
export class Spectator {
  readonly eye = { x: 0, y: 0, z: 0 };
  readonly aim = { x: 0, y: 0, z: 0 };
  who: Fighter;
  private yaw: number;

  constructor(private readonly world: World) {
    const { me } = world;
    this.who = me;
    this.yaw = me.body.yaw;
    if (me.killer && this.plays(me.killer)) {
      this.follow(me.killer);
    } else {
      this.next();
    }
  }

  /** Encore en jeu, et pas de la horde */
  private plays(who: Fighter): boolean {
    const { world } = this;
    return who !== world.me && !who.feral && !isOut(world, who);
  }

  /** Suit le survivant suivant */
  next(): void {
    const { fighters } = this.world;
    const from = fighters.indexOf(this.who);
    for (let i = 1; i <= fighters.length; i++) {
      const other = fighters[(from + i) % fighters.length]!;
      if (this.plays(other)) {
        this.follow(other);
        return;
      }
    }
  }

  /** `at` : sa place à l'image, qui avance entre deux pas de simulation */
  step(dt: number, at?: Spot): void {
    if (isOut(this.world, this.who) && this.who.since > MOURN) {
      this.next();
      at = undefined;
    }
    const { body } = this.who;
    const turn = body.yaw - this.yaw;
    const left = turn - Math.PI * 2 * Math.round(turn / (Math.PI * 2));
    this.yaw += left * (1 - Math.exp(-6 * dt));
    this.place(at ?? body);
  }

  private follow(who: Fighter): void {
    this.who = who;
    this.yaw = who.body.yaw;
    this.place(who.body);
  }

  private place({ x, y, z }: Spot): void {
    const { aim, eye, yaw } = this;
    Object.assign(aim, { x, y: y + HEAD, z });
    const far = Math.hypot(BACK, UP);
    const ray = {
      ...aim,
      dx: (Math.sin(yaw) * BACK) / far,
      dy: UP / far,
      dz: (Math.cos(yaw) * BACK) / far,
    };
    const wall = castRay(ray, this.world.room.blocks, [], far + 0.25);
    const k = wall ? Math.max(0.3, wall.t - 0.25) : far;
    eye.x = aim.x + ray.dx * k;
    eye.y = aim.y + ray.dy * k;
    eye.z = aim.z + ray.dz * k;
  }
}
