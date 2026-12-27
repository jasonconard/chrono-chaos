import { Object3D, Quaternion, Vector3 } from "three/webgpu";
import type { Gait } from "./gaits";

/** Le bassin de la course ordinaire, celui pour lequel les bras sont réglés (rad) */
const USUAL = (7 * Math.PI) / 180;
/** Ce que la tête garde de son aplomb */
const LEVEL = 0.8;
/** Le temps d'entrer dans sa course, ou d'en sortir (par seconde) */
const EASE = 10;

const X = new Vector3(1, 0, 0);
const NAMES = [
  ...(["root", "hips", "spine", "chest", "neck", "head"] as const),
  ...(["clavicleL", "clavicleR", "upper_armL", "upper_armR"] as const),
] as const;
type Name = (typeof NAMES)[number];

/**
 * Le haut du corps d'une course à part. Le buste suit le bassin, à sa façon ; les bras
 * visent toujours où ils visaient, et la tête reste presque droite.
 */
export class Poise {
  /** Ce que cette classe tourne : à remettre en place avant l'animation */
  readonly moved: readonly Object3D[];
  private weight = 0;
  private readonly bones: Readonly<Record<Name, Object3D>>;
  private readonly usual = new Quaternion().setFromAxisAngle(X, USUAL);
  private readonly upright = new Quaternion();
  private readonly pelvis = new Quaternion();
  private readonly sway = new Quaternion();
  private readonly before = new Quaternion();
  private readonly after = new Quaternion();
  private readonly goal = new Quaternion();
  /** Les épaules (à gauche, à droite), telles que le modèle les place */
  private readonly sockets: readonly (readonly [Object3D, Vector3])[];
  private readonly apart = new Vector3();
  private readonly shift = new Vector3();
  private readonly goals = [0, 1, 2].map(() => new Quaternion());

  static of(root: Object3D, gait: Gait): Poise | null {
    const found = NAMES.map((name) => root.getObjectByName(name));
    return found.every((bone) => bone !== undefined)
      ? new Poise(found, gait)
      : null;
  }

  private constructor(
    bones: readonly Object3D[],
    private readonly gait: Gait,
  ) {
    this.bones = Object.fromEntries(
      NAMES.map((name, i) => [name, bones[i]!]),
    ) as Record<Name, Object3D>;
    const { spine, head, upper_armL, upper_armR } = this.bones;
    this.moved = [spine, head, upper_armL, upper_armR];
    this.sockets = [upper_armL, upper_armR].map(
      (arm) => [arm, arm.position.clone()] as const,
    );
    this.upright.setFromAxisAngle(X, (meanLean(gait) * Math.PI) / 180);
  }

  /** Après l'animation ; `on` : il court, l'arme en main */
  update(dt: number, on: boolean): void {
    this.weight += ((on ? 1 : 0) - this.weight) * (1 - Math.exp(-EASE * dt));
    this.sockets.forEach(([arm, at]) => arm.position.copy(at));
    if (this.weight < 0.01) {
      return;
    }
    const { bones, pelvis, sway, before, after, goal, goals, weight } = this;
    const { root, hips, spine, chest, neck, head } = bones;
    const parts = [
      [bones.clavicleL, bones.upper_armL, 1],
      [bones.clavicleR, bones.upper_armR, 1],
      [neck, head, LEVEL],
    ] as const;
    pelvis.multiplyQuaternions(root.quaternion, hips.quaternion);
    // Où seraient les bras et la tête sur le bassin de la course ordinaire
    before
      .copy(this.usual)
      .multiply(spine.quaternion)
      .multiply(chest.quaternion);
    parts.forEach(([joint, bone], i) => {
      goals[i]!.copy(before)
        .multiply(joint.quaternion)
        .multiply(bone.quaternion);
    });
    // Le buste rend une part du balancement (et plus : il part de l'autre côté)
    sway.copy(this.upright).invert().premultiply(pelvis).invert();
    lengthen(sway, this.gait.counter * weight);
    after.copy(pelvis).invert().multiply(sway).multiply(pelvis);
    spine.quaternion.premultiply(after);

    after.copy(pelvis).multiply(spine.quaternion).multiply(chest.quaternion);
    parts.forEach(([joint, bone, share], i) => {
      goal.copy(after).multiply(joint.quaternion).invert().multiply(goals[i]!);
      bone.quaternion.slerp(goal, share * weight);
    });
    this.hold();
  }

  /**
   * L'écart entre les épaules reste celui de la course ordinaire : sans ça, le buste qui
   * tourne tirerait une main hors d'une arme tenue à deux mains.
   */
  private hold(): void {
    const { apart, shift, before, after, goal, sockets, weight } = this;
    apart.set(0, 0, 0);
    sockets.forEach(([arm, at], i) => {
      const { position, quaternion } = arm.parent!;
      shift.copy(at).applyQuaternion(quaternion).add(position);
      apart.addScaledVector(shift, i ? -1 : 1);
    });
    shift.copy(apart).applyQuaternion(before);
    apart
      .applyQuaternion(after)
      .sub(shift)
      .multiplyScalar(-weight / 2);
    sockets.forEach(([arm], i) => {
      goal.copy(after).multiply(arm.parent!.quaternion).invert();
      shift.copy(apart).applyQuaternion(goal);
      arm.position.addScaledVector(shift, i ? -1 : 1);
    });
  }
}

/** Le même tour, `by` fois plus grand */
function lengthen(turn: Quaternion, by: number): void {
  if (turn.w < 0) {
    turn.set(-turn.x, -turn.y, -turn.z, -turn.w);
  }
  const half = Math.acos(Math.min(1, turn.w));
  const grow = half > 1e-4 ? Math.sin(half * by) / Math.sin(half) : by;
  turn.set(turn.x * grow, turn.y * grow, turn.z * grow, Math.cos(half * by));
}

const meanLean = ({ pelvis }: Gait): number => {
  const count = 12;
  let sum = 0;
  for (let i = 0; i < count; i++) {
    sum += pelvis(i / count).lean;
  }
  return sum / count;
};
