import { Group, type Object3D } from "three/webgpu";

/** L'épaule, depuis le milieu du chat, à ses pieds (design/karaoke/street.py, `lucky`) */
const SHOULDER = [-0.31, 0.88, 0.05] as const;
/** Battements par seconde (rad/s), au calme puis ravi, et ce que dure sa joie (s) */
const [CALM, GLAD, JOY] = [2.6, 19, 2.6];

/** Le chat porte-bonheur : sa patte salue, et s'emballe quand une balle le touche */
export class LuckyCat {
  /** L'épaule : à ajouter à la scène */
  readonly root = new Group();
  private beat = 0;
  private joy = 0;

  constructor(
    paw: Object3D,
    { min, max }: { min: readonly number[]; max: readonly number[] },
  ) {
    this.root.add(paw);
    this.root.position.set(
      (min[0]! + max[0]!) / 2 + SHOULDER[0],
      min[1]! + SHOULDER[1],
      (min[2]! + max[2]!) / 2 + SHOULDER[2],
    );
  }

  tickle(): void {
    this.joy = JOY;
  }

  update(dt: number): void {
    this.joy = Math.max(0, this.joy - dt);
    // (il ralentit en douceur)
    const glad = Math.min(1, this.joy / 0.8);
    this.beat += (CALM + (GLAD - CALM) * glad) * dt;
    this.root.rotation.x = 0.35 + 0.38 * Math.sin(this.beat);
  }
}
