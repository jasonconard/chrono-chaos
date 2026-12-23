/** Une porte de saloon : un ressort qui dépasse sa place avant de s'arrêter */
export interface Swing {
  /** Ouverture (rad), et sa vitesse */
  angle: number;
  speed: number;
}

const SPRING = 42;
const DRAG = 2.4;
const WIDE = 1.45;

export const createSwing = (): Swing => ({ angle: 0, speed: 0 });

/** `push` : -1 ou 1 quand quelqu'un passe, selon son sens ; 0 sinon */
export function stepSwing(swing: Swing, push: number, dt: number): void {
  const pull = (push * WIDE - swing.angle) * SPRING;
  const drag = push === 0 ? DRAG : DRAG * 4;
  swing.speed += (pull - swing.speed * drag) * dt;
  swing.angle += swing.speed * dt;
}
