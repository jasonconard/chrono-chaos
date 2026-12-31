import type { WatchTrial } from "../../game/watch-trial";
import type { Guard } from "../../sim/guard";
import { surfaceAt } from "../../sim/collide";
import type { Block } from "../../sim/room";
import { SIGHT, fan } from "../../sim/senses";
import { eyeOf } from "../../sim/player";

/** La zone montrée (m) */
const ZONE = { x: -29, z: -23, wide: 58, high: 46 } as const;
/** Côté d'une case de la carte de croyance (m) */
const CELL = 0.5;
/** De près : ce qu'on voit en hauteur (m) */
const CLOSE = 22;
/** Finesse du fond (px par mètre) */
const FINE = 24;

export const TINTS = ["#ff9a3d", "#c98bff"] as const;
const RGB = [
  [255, 122, 40],
  [170, 90, 255],
] as const;
const COLORS = {
  ...{ out: "#071522", floor: "#16364c", low: "#33617d", wall: "#6f91a8" },
  ...{ me: "#35e0ff", text: "#eafaff", alert: "#ff4a36" },
} as const;

const NAMES = [
  ["Salle de jeux", -13, -12],
  ["Restaurants", 6.6, -10.6],
  ["Cour", 25.4, -16.4],
  ["Avenue", -23.4, -0.6],
  ["Supérette", -6, 11.4],
  ["Hôtel", 13.6, 8],
] as const;

type Pen = CanvasRenderingContext2D;
type Point = readonly [x: number, y: number];

/** Le plan de la carte vu d'en haut, avec ce que chaque garde voit, entend et croit */
export class GuardsPlan {
  private readonly pen: Pen | null;
  private readonly floors = new Map<number, HTMLCanvasElement>();
  private readonly heat = document.createElement("canvas");
  private readonly cone = new Float32Array(61);
  private readonly eye = { x: 0, y: 0, z: 0, yaw: 0 };
  /** Le dernier objet lancé, et depuis quand (s) */
  private mark: { readonly x: number; readonly z: number; age: number } | null =
    null;
  close = false;
  private scale = 1;
  private left = 0;
  private top = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly trial: WatchTrial,
  ) {
    this.pen = canvas.getContext("2d");
    this.heat.width = ZONE.wide / CELL;
    this.heat.height = ZONE.high / CELL;
  }

  /** Du doigt à la carte (m) */
  at(clientX: number, clientY: number): Point {
    const box = this.canvas.getBoundingClientRect();
    const k = this.canvas.width / box.width || 1;
    return [
      ((clientX - box.left) * k - this.left) / this.scale + ZONE.x,
      ((clientY - box.top) * k - this.top) / this.scale + ZONE.z,
    ];
  }

  drop(x: number, z: number): void {
    this.mark = { x, z, age: 0 };
  }

  /** `shown` : le garde dont on montre les pensées ; nul : les deux */
  draw(dt: number, shown: number | null): void {
    const { pen, canvas, trial } = this;
    if (!pen) {
      return;
    }
    this.fit();
    pen.fillStyle = COLORS.out;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    const floor = this.storey();
    const [x, y] = this.to(ZONE.x, ZONE.z);
    const size = [ZONE.wide * this.scale, ZONE.high * this.scale] as const;
    pen.drawImage(this.ground(floor), x, y, ...size);
    pen.imageSmoothingEnabled = false;
    trial.guards.forEach((guard, i) => {
      if (guard.belief.known && (shown === null || shown === i)) {
        pen.drawImage(this.beliefs(guard, i, floor), x, y, ...size);
      }
    });
    pen.imageSmoothingEnabled = true;
    this.names();
    this.noise(dt);
    trial.guards.forEach((guard, i) => {
      pen.globalAlpha = this.near(guard.fighter.body.y, floor) ? 1 : 0.35;
      this.round(guard, i);
      this.sight(guard, i);
      pen.globalAlpha = 1;
    });
    trial.guards.forEach((guard, i) => {
      if (shown === null || shown === i) {
        this.ghost(guard, i);
      }
      this.body(guard, i);
    });
    this.player();
  }

  private fit(): void {
    const { canvas } = this;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const wide = Math.round(canvas.clientWidth * ratio);
    const high = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== wide || canvas.height !== high) {
      [canvas.width, canvas.height] = [wide, high];
    }
    const whole = Math.min(wide / ZONE.wide, high / ZONE.high);
    this.scale = this.close ? Math.max(whole, high / CLOSE) : whole;
    // (au milieu, ou sur vous sans montrer le dehors)
    const slide = (size: number, long: number, me: number) => {
      const free = size - long * this.scale;
      return free >= 0
        ? free / 2
        : Math.min(0, Math.max(free, size / 2 - me * this.scale));
    };
    const { x, z } = this.trial.me;
    this.left = slide(wide, ZONE.wide, x - ZONE.x);
    this.top = slide(high, ZONE.high, z - ZONE.z);
  }

  private to(x: number, z: number): Point {
    return [
      (x - ZONE.x) * this.scale + this.left,
      (z - ZONE.z) * this.scale + this.top,
    ];
  }

  /** L'étage où l'on est : une hauteur de 3,4 m chacun */
  private storey(): number {
    return Math.max(0, Math.round((this.trial.me.y - 0.6) / 3.4)) * 3.4;
  }

  private near(y: number, floor: number): boolean {
    return y > floor - 1.7 && y < floor + 2.8;
  }

  /** Les sols et les murs de cet étage, dessinés une fois */
  private ground(floor: number): HTMLCanvasElement {
    const known = this.floors.get(floor);
    if (known) {
      return known;
    }
    const image = document.createElement("canvas");
    image.width = ZONE.wide * FINE;
    image.height = ZONE.high * FINE;
    this.floors.set(floor, image);
    const pen = image.getContext("2d");
    if (!pen) {
      return image;
    }
    const { blocks } = this.trial.world.room;
    const solid = blocks.filter(({ edge }) => edge !== "beyond");
    const paint = (color: string, keep: (block: Block) => boolean) => {
      pen.fillStyle = color;
      for (const block of solid.filter(keep)) {
        const { min, max } = block;
        pen.fillRect(
          ...([(min[0] - ZONE.x) * FINE, (min[2] - ZONE.z) * FINE] as const),
          ...([(max[0] - min[0]) * FINE, (max[2] - min[2]) * FINE] as const),
        );
      }
    };
    const top = (block: Block) => surfaceAt(block, block.min[0], block.min[2]);
    const over = ({ min, max }: Block, y: number) => min[1] < y && max[1] > y;
    paint(COLORS.floor, (b) => !b.rise && Math.abs(top(b) - floor) < 0.4);
    paint(COLORS.low, (b) => !b.open && over(b, floor + 0.55));
    paint(COLORS.wall, (b) => !b.rise && !b.open && over(b, floor + 1.5));
    return image;
  }

  private beliefs(guard: Guard, i: number, floor: number): HTMLCanvasElement {
    const { heat } = this;
    const pen = heat.getContext("2d")!;
    const image = pen.createImageData(heat.width, heat.height);
    const { weights, ways } = guard.belief;
    const [r, g, b] = RGB[i % RGB.length]!;
    weights.forEach((w, n) => {
      if (w < 0.04 || !this.near(ways.ys[n]!, floor)) {
        return;
      }
      const x = Math.floor((ways.xs[n]! - ZONE.x) / CELL);
      const z = Math.floor((ways.zs[n]! - ZONE.z) / CELL);
      if (x >= 0 && z >= 0 && x < heat.width && z < heat.height) {
        image.data.set([r, g, b, 12 + 178 * w ** 4], (z * heat.width + x) * 4);
      }
    });
    pen.putImageData(image, 0, 0);
    return heat;
  }

  private names(): void {
    const pen = this.pen!;
    pen.font = `600 ${Math.max(11, this.scale * 1.25)}px "Chakra Petch", sans-serif`;
    pen.textAlign = "center";
    pen.fillStyle = COLORS.text;
    pen.globalAlpha = 0.65;
    for (const [name, x, z] of NAMES) {
      pen.fillText(name, ...this.to(x, z));
    }
    pen.globalAlpha = 1;
  }

  /** Jusqu'où l'on entend vos pas, et l'objet qui vient de tomber */
  private noise(dt: number): void {
    const pen = this.pen!;
    const { world, me } = this.trial;
    const ring = (x: number, z: number, reach: number, force: number) => {
      pen.beginPath();
      pen.arc(...this.to(x, z), reach * this.scale, 0, Math.PI * 2);
      pen.globalAlpha = 0.1 * force;
      pen.fillStyle = COLORS.me;
      pen.fill();
      pen.globalAlpha = 0.7 * force;
      pen.strokeStyle = COLORS.me;
      pen.lineWidth = 1.5;
      pen.stroke();
      pen.globalAlpha = 1;
    };
    const { loud } = world.watch!;
    if (loud > 0) {
      ring(me.x, me.z, loud, 1);
    }
    const { mark } = this;
    if (mark && (mark.age += dt) < 1.2) {
      ring(mark.x, mark.z, 10 * Math.min(1, mark.age * 4), 1 - mark.age / 1.2);
    }
  }

  private line(points: readonly Point[], shut = false): void {
    const pen = this.pen!;
    pen.beginPath();
    points.forEach(([x, z]) => pen.lineTo(...this.to(x, z)));
    if (shut) {
      pen.closePath();
    }
  }

  private round({ round, goal, fighter }: Guard, i: number): void {
    const pen = this.pen!;
    pen.strokeStyle = TINTS[i % TINTS.length]!;
    pen.lineWidth = 1.5;
    pen.globalAlpha *= 0.55;
    pen.setLineDash([2, 6]);
    this.line(
      round.map(({ x, z }) => [x, z]),
      true,
    );
    pen.stroke();
    pen.setLineDash([]);
    if (goal) {
      // (là où il va)
      const { x, z } = fighter.body;
      this.line([
        [x, z],
        [goal.x, goal.z],
      ]);
      pen.stroke();
    }
    pen.globalAlpha = 1;
  }

  private sight({ fighter, mood }: Guard, i: number): void {
    const pen = this.pen!;
    const { body } = fighter;
    const { eye, cone, trial } = this;
    const { room, doors } = trial.world;
    eyeOf(body, eye);
    eye.yaw = body.yaw;
    fan(eye, body.y, { blocks: room.blocks, doors }, cone);
    const last = cone.length - 1;
    this.line(
      [
        [eye.x, eye.z],
        ...Array.from(cone, (far, n): Point => {
          const yaw = eye.yaw + SIGHT.half * (1 - (2 * n) / last);
          return [eye.x - Math.sin(yaw) * far, eye.z - Math.cos(yaw) * far];
        }),
      ],
      true,
    );
    pen.fillStyle = mood === "alert" ? COLORS.alert : TINTS[i % TINTS.length]!;
    pen.globalAlpha *= 0.3;
    pen.fill();
    pen.globalAlpha = 1;
  }

  /** Là où il vous croit */
  private ghost(guard: Guard, i: number): void {
    const pen = this.pen!;
    const ghost = this.trial.ghost(guard);
    if (!ghost) {
      return;
    }
    const [x, y] = this.to(ghost.x, ghost.z);
    const size = this.dot() * 1.1;
    pen.strokeStyle = TINTS[i % TINTS.length]!;
    pen.lineWidth = 2.5;
    pen.setLineDash([4, 3]);
    pen.beginPath();
    pen.arc(x, y - size * 0.8, size * 0.55, 0, Math.PI * 2);
    pen.moveTo(x + size, y + size);
    pen.arc(x, y + size, size, 0, Math.PI, true);
    pen.closePath();
    pen.stroke();
    pen.setLineDash([]);
  }

  private dot(): number {
    return Math.max(7, this.scale * 0.5);
  }

  private body({ fighter, gauge, mood }: Guard, i: number): void {
    const pen = this.pen!;
    const [x, y] = this.to(fighter.body.x, fighter.body.z);
    const size = this.dot();
    pen.fillStyle = TINTS[i % TINTS.length]!;
    pen.strokeStyle = COLORS.out;
    pen.lineWidth = 2;
    pen.beginPath();
    pen.arc(x, y, size, 0, Math.PI * 2);
    pen.fill();
    pen.stroke();
    if (gauge > 0.01) {
      pen.strokeStyle = mood === "alert" ? COLORS.alert : "#ffd42a";
      pen.lineWidth = 3.5;
      pen.beginPath();
      const from = -Math.PI / 2;
      pen.arc(x, y, size + 4, from, from + Math.PI * 2 * gauge);
      pen.stroke();
    }
  }

  private player(): void {
    const pen = this.pen!;
    const { x, z, yaw, stance } = this.trial.me;
    const [px, py] = this.to(x, z);
    const size = this.dot() * (stance.mode === "crouch" ? 0.75 : 1);
    pen.save();
    pen.translate(px, py);
    pen.rotate(-yaw);
    pen.fillStyle = COLORS.me;
    pen.strokeStyle = COLORS.out;
    pen.lineWidth = 2;
    pen.beginPath();
    pen.moveTo(0, -size * 1.5);
    pen.lineTo(size, size);
    pen.lineTo(0, size * 0.5);
    pen.lineTo(-size, size);
    pen.closePath();
    pen.fill();
    pen.stroke();
    pen.restore();
  }
}
