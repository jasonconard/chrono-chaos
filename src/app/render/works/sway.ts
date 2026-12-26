/** Des pas égaux : le mouvement est le même quel que soit l'écran (s) */
const BEAT = 1 / 240;
/** Un gel de l'écran ne se rattrape pas (s) */
const MOST = 0.1;
/** Assez près et assez lent pour s'arrêter */
const [NEAR, SLOW] = [0.002, 0.03];

/** Une valeur au bout d'un ressort : elle rejoint son but, et le dépasse si elle est peu freinée */
export class Sway {
  private speed = 0;

  constructor(
    public x: number,
    private readonly stiff: number,
    private readonly brake: number,
  ) {}

  /** Un coup, dans le sens où `x` grandit (par seconde) */
  push(speed: number): void {
    this.speed += speed;
  }

  /** Avance vers `goal` ; faux quand plus rien ne bouge */
  step(dt: number, goal: number): boolean {
    if (this.x === goal && this.speed === 0) {
      return false;
    }
    const beats = Math.max(1, Math.round(Math.min(dt, MOST) / BEAT));
    const beat = Math.min(dt, MOST) / beats;
    for (let k = 0; k < beats; k++) {
      this.speed +=
        ((goal - this.x) * this.stiff - this.speed * this.brake) * beat;
      this.x += this.speed * beat;
    }
    if (Math.abs(goal - this.x) < NEAR && Math.abs(this.speed) < SLOW) {
      this.x = goal;
      this.speed = 0;
    }
    return true;
  }
}
