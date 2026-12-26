import type { Motion } from "./gyro";

export type Axes = readonly [x: number, y: number, z: number];

/** Sans mesure depuis ce temps, le téléphone est tenu pour immobile (s) */
const STALE = 0.05;
/** Après un tel trou, la verticale repart de la mesure (s) */
const GAP = 0.1;
/** Le temps que met la verticale à suivre l'accéléromètre (s) */
const SETTLE = 0.5;

/**
 * Un navigateur ne donne qu'une soixantaine de mesures par seconde, moins que d'images :
 * on retient la vitesse de rotation, et chaque image en prend sa part. Sa gravité est
 * mêlée aux secousses de la main : la verticale suit la rotation, et l'accéléromètre ne
 * la corrige que doucement, comme le capteur de gravité d'Android.
 */
export class SteadyMotion {
  private rate: Axes = [0, 0, 0];
  private up: Axes | null = null;
  private heard = -Infinity;
  private taken = -Infinity;
  private readonly out: Motion = { x: 0, y: 0, z: 0, gx: 0, gy: 0, gz: 0 };

  reset(now: number): void {
    this.rate = [0, 0, 0];
    this.up = null;
    this.heard = -Infinity;
    this.taken = now;
  }

  /** Une mesure : rotation (rad/s), vers le ciel (nul si le capteur se tait), heure (s) */
  feed(rate: Axes, sky: Axes | null, now: number): void {
    const dt = now - this.heard;
    this.heard = now;
    this.rate = rate;
    if (!this.up || dt > GAP) {
      this.up = sky ?? this.up;
      return;
    }
    const [x, y, z] = rate;
    const [a, b, c] = this.up;
    // (ce qui est fixe dans le monde tourne à l'envers, vu du téléphone)
    const turned: Axes = [
      a - (y * c - z * b) * dt,
      b - (z * a - x * c) * dt,
      c - (x * b - y * a) * dt,
    ];
    const k = sky ? dt / SETTLE : 0;
    const pull = (i: 0 | 1 | 2) =>
      turned[i] + ((sky?.[i] ?? 0) - turned[i]) * k;
    this.up = [pull(0), pull(1), pull(2)];
  }

  /** La rotation depuis la dernière lecture */
  read(now: number): Motion {
    const { out, rate, up } = this;
    const until = Math.min(now, this.heard + STALE);
    const dt = Math.max(0, until - this.taken);
    this.taken = now;
    out.x = rate[0] * dt;
    out.y = rate[1] * dt;
    out.z = rate[2] * dt;
    [out.gx, out.gy, out.gz] = up ?? [0, 0, 0];
    return out;
  }
}
