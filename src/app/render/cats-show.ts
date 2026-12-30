import { Object3D } from "three/webgpu";
import type { Cat, Perch } from "../sim/cats";

/** Un chat, en trois morceaux qui bougent (design/decors/chat.py) */
export const CAT_PARTS = ["cat", "head", "tail"] as const;
export type CatPart = (typeof CAT_PARTS)[number];

/** À quelle distance des yeux un chat s'accroche (m) */
const CLING = 0.5;

/** De combien une tête tourne pour regarder quelqu'un : jamais jusque dans son dos */
export function glance(dx: number, dz: number, turn: number): number {
  const free = Math.atan2(dx, dz) - turn;
  const near = Math.atan2(Math.sin(free), Math.cos(free));
  return Math.max(-1.35, Math.min(1.35, near));
}

/** Les gestes des chats : assis, ils suivent des yeux ; dérangés, ils bondissent */
export class CatsShow {
  private readonly pose = new Object3D();
  /** Où regarde chaque chat (rad) */
  private readonly gaze: number[] = [];
  private time = 0;
  /** Le chat qui bouge : couché vers l'avant (rad), et tassé (1 : pas du tout) */
  private tilt = 0;
  private squat = 1;

  /** `put` pose ce morceau du chat `i` là où en est `pose` */
  constructor(
    private readonly put: (name: CatPart, i: number, pose: Object3D) => void,
  ) {}

  update(dt: number, { position }: Object3D, cats: readonly Cat[]): void {
    this.time += dt;
    const { pose, time, gaze } = this;
    cats.forEach((cat, i) => {
      const busy = cat.mode !== "sit";
      const [x, y, z, turn] = busy ? this.act(cat) : cat.perch;
      const [dx, dz] = [position.x - x, position.z - z];
      // (il ne s'intéresse qu'à ce qui passe à portée de moustache)
      const near = Math.hypot(dx, dz) < 14;
      const idle = Math.sin(Math.floor(time * 0.4 + i) * 7.3) * 0.7;
      const goal = busy ? 0 : near ? glance(dx, dz, turn) : idle;
      const old = gaze[i] ?? 0;
      const look = old + (goal - old) * Math.min(1, dt * (busy ? 20 : 5));
      gaze[i] = look;
      const tilt = busy ? this.tilt : 0;
      const squat = busy ? this.squat : 1;
      const set = () => {
        pose.position.set(x, y, z);
        pose.rotation.set(tilt, turn, 0, "YXZ");
        pose.scale.setScalar(1);
      };
      set();
      pose.scale.y = squat;
      this.put("cat", i, pose);
      set();
      pose.translateY(0.37 * squat).translateZ(0.06);
      pose.rotation.y += look;
      this.put("head", i, pose);
      set();
      pose.translateY(0.05).translateZ(-0.2);
      // (fâché, elle fouette)
      pose.rotation.y += busy
        ? Math.sin(time * 14 + i) * 0.7
        : Math.sin(time * 1.3 + i * 2) * 0.45;
      this.put("tail", i, pose);
    });
  }

  /** Ramassé, en l'air, ou accroché à un visage : où il est, et vers où il regarde */
  private act(cat: Cat): Perch {
    const { mode, since, prey, x, y, z } = cat;
    [this.tilt, this.squat] = [0, 1];
    if (!prey) {
      return [x, y, z, cat.perch[3]];
    }
    const { body } = prey;
    const facing = Math.atan2(body.x - x, body.z - z);
    if (mode === "crouch") {
      this.squat = 0.72 + Math.sin(this.time * 40) * 0.02;
      return [x, y, z, facing];
    }
    if (mode === "leap") {
      this.tilt = -0.7 + 0.9 * Math.min(1, since / cat.time);
      return [x, y, z, facing];
    }
    if (mode === "home") {
      return [x, y, z, facing + Math.PI];
    }
    // (devant les yeux, tourné vers eux ; il se débat)
    const wild = Math.sin(this.time * 23);
    const [sin, cos] = [Math.sin(body.yaw), Math.cos(body.yaw)];
    this.tilt = 0.12 + wild * 0.1;
    return [
      x - sin * CLING + cos * wild * 0.04,
      y - 0.38 + Math.abs(Math.sin(this.time * 17)) * 0.05,
      z - cos * CLING - sin * wild * 0.04,
      body.yaw + wild * 0.18,
    ];
  }
}
