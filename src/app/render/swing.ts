/** Une porte de saloon : un ressort qui dépasse sa place avant de s'arrêter */
export interface Swing {
  /** Ouverture (rad), et sa vitesse */
  angle: number;
  speed: number;
}

const SPRING = 42;
const DRAG = 2.4;
const WIDE = 1.45;

/** Une porte automatique : ouverte en un quart de seconde, refermée plus doucement (`angle`, de 0 à 1) */
export function stepSlide(swing: Swing, open: boolean, dt: number): void {
  swing.angle = open
    ? Math.min(1, swing.angle + 4 * dt)
    : Math.max(0, swing.angle - 1.6 * dt);
}

export const createSwing = (): Swing => ({ angle: 0, speed: 0 });

/** `push` : -1 ou 1 quand quelqu'un passe, selon son sens ; 0 sinon */
export function stepSwing(swing: Swing, push: number, dt: number): void {
  const pull = (push * WIDE - swing.angle) * SPRING;
  const drag = push === 0 ? DRAG : DRAG * 4;
  swing.speed += (pull - swing.speed * drag) * dt;
  swing.angle += swing.speed * dt;
}
