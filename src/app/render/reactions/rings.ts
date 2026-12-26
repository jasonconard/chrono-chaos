import { BoxGeometry, Color, Group, MeshBasicMaterial } from "three/webgpu";
import { type Reactive, outOf } from "../../craft/reactions";
import { Pool } from "./pool";
import type { Reaction } from "./reaction";

/** Il sonne autant de fois, toutes les (s), et chaque fois autant (s) */
export const RINGS = 3;
const EVERY = 1.7;
const LONG = 0.86;
/** Son voyant bat autant de fois par seconde, comme la sonnerie */
const BEAT = 9;
const RED = new Color("#ff4a32");

/** Les téléphones touchés : ils sonnent trois fois, leur voyant avec, puis se taisent */
export class Rings implements Reaction {
  readonly root = new Group();
  private readonly pool: Pool;
  /** Depuis qu'il sonne (s) ; négatif : il se tait */
  private readonly since: Float32Array;

  constructor(
    private readonly all: readonly Reactive[],
    private readonly onRing: (at: number) => void,
  ) {
    this.since = new Float32Array(all.length).fill(-1);
    this.pool = new Pool(
      ...([
        new BoxGeometry(0.05, 0.03, 0.05),
        new MeshBasicMaterial(),
      ] as const),
      Math.max(1, all.length),
    );
    this.root.add(this.pool.mesh);
    all.forEach((_, at) => this.pool.tint(at, RED));
  }

  start(at: number): boolean {
    if (this.since[at]! >= 0) {
      return false;
    }
    this.since[at] = 0;
    this.onRing(at);
    return true;
  }

  update(dt: number): void {
    let some = false;
    for (let at = 0; at < this.since.length; at++) {
      const last = this.since[at]!;
      if (last < 0) {
        continue;
      }
      const now = last + dt;
      const turn = Math.floor(now / EVERY);
      this.since[at] = turn < RINGS ? now : -1;
      if (turn < RINGS && turn > Math.floor(last / EVERY)) {
        this.onRing(at);
      }
      const into = now - turn * EVERY;
      const lit =
        turn < RINGS && into < LONG && Math.floor(into * BEAT * 2) % 2 === 0;
      this.light(at, lit);
      some ||= lit;
    }
    this.pool.show(some);
  }

  clear(): void {
    for (let at = 0; at < this.since.length; at++) {
      this.since[at] = -1;
      this.pool.hide(at);
    }
  }

  /** Le voyant, au bord du combiné */
  private light(at: number, on: boolean): void {
    if (!on) {
      this.pool.hide(at);
      return;
    }
    const one = this.all[at]!;
    const [, , z0, x1, y1] = one.boxes[0]!;
    const spot = outOf(one, [x1 - 0.06, y1 + 0.01, z0 + 0.06]);
    this.pool.pose.position.set(spot.x, spot.y, spot.z);
    this.pool.pose.rotation.set(0, (one.turn * Math.PI) / 180, 0);
    this.pool.pose.scale.setScalar(one.scale);
    this.pool.put(at);
  }
}
