import { FLOORS } from "../sim/karaoke-shell";

/** La grande salle du karaoké, murs compris (m) */
const HALL = {
  ...{ x0: -11.8, x1: 0.7, z0: 5, z1: 18.3 },
  ...{ y0: FLOORS.two - 0.3, y1: FLOORS.roof - 0.1 },
} as const;
/** Une note reste affichée : le temps de la lire (s) */
export const SHOWN = 2.6;

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** L'écran de la grande salle note chaque tir comme une chanson. Rien que pour rire. */
export class Judge {
  private left = 0;
  private best = 0;

  constructor(private readonly rng: () => number) {}

  update(dt: number): void {
    this.left -= dt;
  }

  /** La note de ce tir, ou nul : tiré d'ailleurs, ou la précédente se lit encore */
  mark({ x, y, z }: Point, good: boolean): number | null {
    const { x0, x1, y0, y1, z0, z1 } = HALL;
    if (x < x0 || x > x1 || y < y0 || y > y1 || z < z0 || z > z1) {
      return null;
    }
    const [least, most] = good ? [90, 100] : [3, 57];
    const note = least + Math.floor(this.rng() * (most - least + 1));
    if (this.left > 0 && note <= this.best) {
      return null;
    }
    this.left = SHOWN;
    this.best = note;
    return note;
  }
}
