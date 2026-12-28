import { stick } from "../input/gamepad";

/** Un cran (rad), et la rotation continue à fond (rad/s) */
export const STEP_ANGLE = Math.PI / 6;
const SMOOTH = 1.6;
/** Poussé jusque-là, le cran part ; relâché en deçà, le suivant est prêt */
const PUSH = 0.7;
const REST = 0.35;

/** Tourner au stick : par crans, qui ne donnent pas la nausée, ou d'un trait */
export class Turner {
  private armed = true;

  constructor(private readonly smooth: boolean) {}

  /** Le stick de gauche à droite (-1 à 1) ; rend de combien tourner, la gauche positive */
  step(push: number, dt: number): number {
    if (this.smooth) {
      return -stick(push, 0)[0] * SMOOTH * dt || 0;
    }
    if (Math.abs(push) < REST) {
      this.armed = true;
    }
    if (!this.armed || Math.abs(push) < PUSH) {
      return 0;
    }
    this.armed = false;
    return -Math.sign(push) * STEP_ANGLE;
  }
}
