/** Le ressort des roues (1/s², 1/s) : deux balancements par seconde, vite calmés */
const [STIFF, DAMP] = [210, 6.5];
/** Ce qu'une balle donne (rad/s), et tout ce qu'une rafale peut donner */
const [PUSH, MOST] = [0.8, 1.4];
/** Au-delà, une balle n'y peut plus rien (rad) */
const TILT = 0.07;
/** L'explosion : elle décolle (m/s), lève le nez et penche (rad/s) */
const LEAP = { lift: 3.9, pitch: 4.4, roll: 2.8 } as const;
const GRAVITY = 11;
/** Ce qu'elle garde de vitesse en retombant, et en dessous de quoi elle reste au sol */
const [BOUNCE, STAY] = [0.32, 0.7];
/** Trop peu pour se voir : on arrête */
const STILL = 0.0008;

const clamp = (v: number, most: number) => Math.max(-most, Math.min(most, v));

/** Ce qui secoue une voiture à l'écran ; ses blocs, eux, ne bougent pas */
export class CarSway {
  /** Au-dessus du sol (m) ; nez levé, et penchée vers sa droite (rad) */
  lift = 0;
  pitch = 0;
  roll = 0;
  private rise = 0;
  private nod = 0;
  private lean = 0;

  get still(): boolean {
    return (
      !(this.lift || this.rise || this.pitch || this.nod) &&
      !this.roll &&
      !this.lean
    );
  }

  /** Poussée d'où vient le coup, dans son repère : 1 devant, 1 à droite */
  nudge(front: number, right: number, force: number): void {
    const most = Math.max(MOST, Math.abs(this.nod), Math.abs(this.lean));
    // (plus elle penche, moins elle se laisse pousser)
    const ease = (tilt: number) => Math.max(0, 1 - Math.abs(tilt) / TILT);
    const [nod, lean] = [front * ease(this.pitch), -right * ease(this.roll)];
    this.nod = clamp(this.nod + nod * PUSH * force, most);
    this.lean = clamp(this.lean + lean * PUSH * force, most);
  }

  /** `side`, de -1 à 1 : de quel côté elle penche en sautant */
  leap(side: number): void {
    this.rise = LEAP.lift;
    this.nod = LEAP.pitch;
    this.lean = LEAP.roll * side;
  }

  update(dt: number): void {
    if (this.still) {
      return;
    }
    this.nod += (-STIFF * this.pitch - DAMP * this.nod) * dt;
    this.lean += (-STIFF * this.roll - DAMP * this.lean) * dt;
    this.pitch += this.nod * dt;
    this.roll += this.lean * dt;
    if (this.lift > 0 || this.rise > 0) {
      this.rise -= GRAVITY * dt;
      this.lift += this.rise * dt;
      if (this.lift <= 0) {
        // (elle retombe sur ses roues, et pique du nez)
        const fall = -this.rise;
        this.lift = 0;
        this.rise = fall > STAY ? fall * BOUNCE : 0;
        this.nod -= fall * 0.3;
      }
    }
    const quiet = [this.pitch, this.roll].every((v) => Math.abs(v) < STILL);
    const slow = [this.nod, this.lean].every((v) => Math.abs(v) < STILL * 14);
    if (quiet && slow && this.lift === 0 && this.rise === 0) {
      this.pitch = this.roll = this.nod = this.lean = 0;
    }
  }
}
