import {
  BoxGeometry,
  Color,
  Group,
  MeshBasicMaterial,
  Vector3,
} from "three/webgpu";
import { type Reactive, outOf } from "../../craft/reactions";
import { type Cage, FREE, keep, nowhere } from "./cage";
import { Pool } from "./pool";
import type { Hurt, Reaction } from "./reaction";

/** Une fournée, et combien il en vole à la fois dans toute la carte */
export const SHEETS = 10;
const BATCHES = 4;
/** Une feuille toutes les (s), et ce qu'elle reste par terre (s) */
const EVERY = 0.11;
const LYING = 5;
const GRAVITY = 9;
/** Une feuille tombe à plat : elle ne va jamais plus vite que cela (m/s) */
const FALL = 0.95;
/** Une A4, un peu plus grande que nature (m) */
const SIZE = [0.24, 0.004, 0.33] as const;
const PAPER = new Color("#f4f1e8");

interface Sheet {
  readonly at: Vector3;
  readonly speed: Vector3;
  readonly light: Color;
  /** Avant de partir, puis depuis qu'elle est par terre (s) ; négatif : elle n'est pas là */
  wait: number;
  lying: number;
  floor: number;
  /** Comment elle se balance */
  phase: number;
  turn: number;
  live: boolean;
  cage: Cage;
}

/** Les photocopieuses touchées : une dizaine de feuilles giclent, planent et retombent */
export class FlyingSheets implements Reaction {
  readonly root = new Group();
  private readonly pool = new Pool(
    new BoxGeometry(...SIZE),
    new MeshBasicMaterial(),
    SHEETS * BATCHES,
  );
  private readonly sheets: readonly Sheet[] = Array.from(
    { length: SHEETS * BATCHES },
    () => ({
      ...{ at: new Vector3(), speed: new Vector3(), light: new Color() },
      ...{ wait: 0, lying: 0, floor: 0, phase: 0, turn: 0, live: false },
      cage: FREE,
    }),
  );
  /** Ce qu'il reste à chaque objet avant de pouvoir recommencer (s) */
  private readonly busy: Float32Array;
  private readonly color = new Color();
  private batch = 0;

  constructor(
    private readonly all: readonly Reactive[],
    private readonly walls = nowhere,
  ) {
    this.busy = new Float32Array(all.length);
    this.root.add(this.pool.mesh);
  }

  start(at: number, { light }: Hurt): boolean {
    if (this.busy[at]! > 0) {
      return false;
    }
    this.busy[at] = SHEETS * EVERY + 0.6;
    const one = this.all[at]!;
    const [x0, , , x1, y1, z1] = one.boxes[0]!;
    let cage: Cage | null = null;
    const from = this.batch * SHEETS;
    this.batch = (this.batch + 1) % BATCHES;
    for (let i = 0; i < SHEETS; i++) {
      const sheet = this.sheets[from + i]!;
      // Par la fente du capot, en haut et devant
      const side = (x0 + x1) / 2 + (x1 - x0) * 0.3 * (random() - 0.5);
      const exit = outOf(one, [side, y1 + 0.02, z1 - 0.06]);
      const ahead = outOf(one, [side + (random() - 0.5) * 1.3, y1, z1 + 1]);
      const push = 0.9 + random() * 0.9;
      sheet.at.set(exit.x, exit.y, exit.z);
      // (les dix sortent du même endroit)
      cage ??= this.walls(exit.x, exit.y + 0.05, exit.z);
      sheet.cage = cage;
      sheet.speed.set(
        ...([(ahead.x - exit.x) * push, 2.6 + random() * 1.3] as const),
        (ahead.z - exit.z) * push,
      );
      sheet.light.copy(light);
      Object.assign(sheet, { wait: i * EVERY, lying: 0, live: true });
      // (l'une sur l'autre, jamais au même endroit)
      sheet.floor = one.y + 0.012 + i * 0.004;
      sheet.phase = random() * 6;
      sheet.turn = random() * 6;
      this.pool.hide(from + i);
    }
    return true;
  }

  update(dt: number): void {
    for (let at = 0; at < this.busy.length; at++) {
      this.busy[at] = Math.max(0, this.busy[at]! - dt);
    }
    let some = false;
    for (let i = 0; i < this.sheets.length; i++) {
      const sheet = this.sheets[i]!;
      if (sheet.live) {
        some = this.fly(sheet, i, dt) || some;
      }
    }
    this.pool.show(some);
  }

  clear(): void {
    this.busy.fill(0);
    this.sheets.forEach((sheet, i) => {
      sheet.live = false;
      this.pool.hide(i);
    });
  }

  private fly(sheet: Sheet, i: number, dt: number): boolean {
    if (sheet.wait > 0) {
      sheet.wait -= dt;
      return true;
    }
    const { at, speed } = sheet;
    const { pose } = this.pool;
    const down = at.y <= sheet.floor;
    if (down) {
      at.y = sheet.floor;
      sheet.lying += dt;
      if (sheet.lying > LYING) {
        sheet.live = false;
        this.pool.hide(i);
        return false;
      }
    } else {
      sheet.phase += dt * 5;
      sheet.turn += dt * 1.1;
      speed.y = Math.max(-FALL, speed.y - GRAVITY * dt);
      // (l'air la freine, et elle glisse d'un côté puis de l'autre)
      const drag = Math.exp(-1.5 * dt);
      speed.x *= drag;
      speed.z *= drag;
      const sway = speed.y < 0 ? Math.cos(sheet.phase) * 0.45 : 0;
      at.x += (speed.x + sway * Math.cos(sheet.turn)) * dt;
      at.y += speed.y * dt;
      at.z += (speed.z - sway * Math.sin(sheet.turn)) * dt;
      keep(at, speed, sheet.cage);
    }
    const tilt = down ? 0 : Math.sin(sheet.phase) * 0.75;
    pose.position.copy(at);
    pose.rotation.set(tilt * 0.6, sheet.turn, tilt);
    pose.scale.setScalar(Math.min(1, (LYING - sheet.lying) * 4));
    this.pool.put(i);
    // (vue de biais, une feuille est plus sombre)
    const shade = 1 - Math.abs(tilt) * 0.35;
    this.color.copy(PAPER).multiply(sheet.light).multiplyScalar(shade);
    this.pool.tint(i, this.color);
    return true;
  }
}

const random = () => Math.random();
