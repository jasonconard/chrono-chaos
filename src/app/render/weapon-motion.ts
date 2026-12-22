/** Ce que fait le porteur pendant l'image */
export interface Carrier {
  /** Rotation du regard pendant l'image (rad) */
  yaw: number;
  pitch: number;
  /** Vitesse au sol (m/s) */
  speed: number;
  grounded: boolean;
}

/** Recul : distance (m), cabrage (rad), et vitesse de retour (1/s) */
const KICK = { back: 0.055, up: 0.24, attack: 90, decay: 13 } as const;
const SWAY = { gain: 0.35, max: 0.03, decay: 11 } as const;
const BOB = { step: 1.9, x: 0.011, y: 0.008 } as const;

const clamp = (v: number, max: number) => Math.min(max, Math.max(-max, v));

/**
 * Les mouvements de l'arme dans les mains : recul, retard sur le regard, balancement
 * de la course. Décalages en mètres et radians, dans le repère de la caméra.
 */
export class WeaponMotion {
  x = 0;
  y = 0;
  z = 0;
  pitch = 0;
  private push = 0;
  private recoil = 0;
  private lagX = 0;
  private lagY = 0;
  private stride = 0;
  private run = 0;

  kick(): void {
    this.push = 1;
  }

  update(dt: number, by: Carrier): void {
    // Montée très rapide, retour amorti
    this.recoil +=
      (this.push - this.recoil) * (1 - Math.exp(-KICK.attack * dt));
    this.push *= Math.exp(-KICK.decay * dt);

    const back = Math.exp(-SWAY.decay * dt);
    this.lagX = clamp(this.lagX * back + by.yaw * SWAY.gain * 0.2, SWAY.max);
    this.lagY = clamp(this.lagY * back - by.pitch * SWAY.gain * 0.2, SWAY.max);

    const pace = by.grounded ? Math.min(1, by.speed / 6.5) : 0;
    this.run += (pace - this.run) * (1 - Math.exp(-9 * dt));
    this.stride += by.speed * BOB.step * dt;

    this.x = this.lagX + Math.sin(this.stride) * BOB.x * this.run;
    this.y = this.lagY - Math.abs(Math.cos(this.stride)) * BOB.y * this.run;
    this.z = this.recoil * KICK.back;
    this.pitch = this.recoil * KICK.up;
  }
}
