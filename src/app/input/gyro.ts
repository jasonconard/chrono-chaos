import type { Actions, Source } from "./actions";
import { screenAngle } from "./screen-angle";

/** Dans les axes du téléphone tenu en portrait : droite, haut, vers le joueur */
export interface Motion {
  /** Rotation depuis la dernière lecture (rad) */
  x: number;
  y: number;
  z: number;
  /** Vers le ciel, sans unité imposée */
  gx: number;
  gy: number;
  gz: number;
}

export interface MotionSensor {
  start(): void;
  stop(): void;
  read(): Readonly<Motion>;
}

const DEGREE = Math.PI / 180;

/**
 * Rotation du téléphone vers rotation du regard. `angle` : orientation de l'écran
 * (degrés). Tourner à gauche se mesure autour de la verticale réelle, pour que le
 * geste soit le même téléphone droit ou couché.
 */
export function gyroTurn(
  { x, y, z, gx, gy, gz }: Readonly<Motion>,
  angle: number,
): { yaw: number; pitch: number } {
  const cos = Math.cos(angle * DEGREE);
  const sin = Math.sin(angle * DEGREE);
  const pitch = x * cos - y * sin;
  const around = x * sin + y * cos;
  // La verticale, sans sa part vers la droite de l'écran
  const up = gx * sin + gy * cos;
  const length = Math.hypot(up, gz);
  const sure = length > 0.35 * Math.hypot(gx, gy, gz);
  const yaw = sure ? (around * up + z * gz) / length : around;
  return { yaw, pitch };
}

/** Vise en bougeant le téléphone, en plus du pouce ou de la manette */
export class GyroSource implements Source {
  readonly device = "touch";
  readonly steady = true;
  private gain = 0;
  private on = false;
  private running = false;

  constructor(
    private readonly sensor: MotionSensor,
    private readonly angle: () => number = screenAngle,
  ) {}

  /** 0 : éteint ; 1 : le regard tourne autant que le téléphone */
  setGain(gain: number): void {
    this.gain = gain;
    this.refresh();
  }

  /** Ne dit jamais « utilisé » : un téléphone bouge toujours un peu */
  poll(_dt: number, out: Actions): boolean {
    if (this.running) {
      const { yaw, pitch } = gyroTurn(this.sensor.read(), this.angle());
      out.yaw += yaw * this.gain;
      out.pitch += pitch * this.gain;
    }
    return false;
  }

  enable(on: boolean): void {
    this.on = on;
    this.refresh();
  }

  dispose(): void {
    this.enable(false);
  }

  private refresh(): void {
    const run = this.on && this.gain > 0;
    if (run !== this.running) {
      this.running = run;
      if (run) {
        this.sensor.start();
      } else {
        this.sensor.stop();
      }
    }
  }
}
