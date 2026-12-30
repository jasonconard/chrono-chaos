import { type Object3D, Quaternion, Vector3 } from "three/webgpu";

/** La langue de Pépin (design/roster/chars/pepin.py) : ses os, et son humeur */
export const TONGUE = {
  bones: 6,
  /** Plus longue que sur le modèle, et davantage quand il file ou qu'il frappe */
  ...{ long: 1.45, haste: 0.09, whip: 2.2, most: 3.4 },
  /** Durée d'un coup de langue (s) */
  lash: 0.42,
  /** Elle pèse à peine (m/s²) et l'air la retient (par seconde) */
  ...{ gravity: 2.4, drag: 7.5 },
  /** De la bouche à la pointe : elle obéit de moins en moins (1/s²) */
  ...{ firm: 120, loose: 11 },
} as const;

/** Au-delà en une image, il a changé de place : elle repart au repos (m) */
const JUMP = 1.2;
const STEP = 1 / 120;
const UP = new Vector3(0, 1, 0);

/**
 * Une langue d'ectoplasme : une chaîne de points dans le monde, tirée vers une pose qui
 * ondule. Elle s'ajoute à n'importe quelle animation, sans que celle-ci le sache.
 */
export class Tongue {
  private readonly at = points();
  private readonly speed = points();
  /** La pose qu'elle cherche à prendre */
  private readonly goal = points();
  private readonly rest: readonly Quaternion[];
  private readonly size: readonly number[];
  private readonly base = new Vector3();
  private readonly last = new Vector3();
  private readonly root = new Quaternion();
  private readonly front = new Vector3();
  private readonly side = new Vector3();
  private readonly ahead = new Vector3();
  private readonly dir = new Vector3();
  private readonly gap = new Vector3();
  private readonly turn = new Quaternion();
  private readonly own = new Quaternion();
  private time = Math.random() * 20;
  private whip = 0;
  private stretch: number = TONGUE.long;
  private fresh = true;

  static of(root: Object3D): Tongue | null {
    const bones = Array.from({ length: TONGUE.bones }, (_, i) =>
      root.getObjectByName(`langue${i + 1}`),
    );
    return bones.every((bone) => bone !== undefined)
      ? new Tongue(root, bones)
      : null;
  }

  private constructor(
    private readonly body: Object3D,
    private readonly bones: readonly Object3D[],
  ) {
    // (un double hérite de la pose du moment : celle du modèle est notée à part)
    const kept = bones.map((bone) => {
      const { quaternion, position } = bone;
      bone.userData["rest"] ??= [...quaternion.toArray(), position.length()];
      return bone.userData["rest"] as number[];
    });
    this.rest = kept.map((list) => new Quaternion().fromArray(list));
    // (la longueur d'un os est la distance au suivant ; le dernier, comme l'avant-dernier)
    this.size = kept.map((_, i) => kept[Math.min(i + 1, kept.length - 1)]![4]!);
  }

  /** Un coup de langue, loin devant */
  lash(): void {
    this.whip = TONGUE.lash;
  }

  /** Après l'animation : la bouche a bougé, la langue suit comme elle peut */
  update(dt: number): void {
    const mouth = this.bones[0]!;
    const { parent } = mouth;
    if (!parent) {
      return;
    }
    parent.updateWorldMatrix(true, false);
    const { base, last, at, speed } = this;
    base.copy(mouth.position).applyMatrix4(parent.matrixWorld);
    parent.getWorldQuaternion(this.root);
    const scale = parent.matrixWorld.getMaxScaleOnAxis();
    this.body.getWorldQuaternion(this.turn);
    this.front.set(0, 0, 1).applyQuaternion(this.turn);
    this.side.crossVectors(UP, this.front).normalize();

    const lost = this.fresh || base.distanceTo(last) > JUMP;
    const pace = lost || dt <= 0 ? 0 : base.distanceTo(last) / dt;
    this.whip = Math.max(0, this.whip - dt);
    const reach = Math.sin((Math.PI * this.whip) / TONGUE.lash);
    const long = Math.min(
      TONGUE.most,
      TONGUE.long + pace * TONGUE.haste + reach * TONGUE.whip,
    );
    this.stretch += (long - this.stretch) * (1 - Math.exp(-22 * dt));
    if (lost) {
      this.fresh = false;
      this.stretch = TONGUE.long;
      last.copy(base);
      this.aim(scale, 0);
      this.goal.forEach((spot, i) => at[i]!.copy(spot));
      speed.forEach((one) => one.set(0, 0, 0));
    }
    const count = Math.min(12, Math.max(1, Math.ceil(dt / STEP)));
    const step = Math.min(dt, 0.1) / count;
    for (let n = 1; n <= count && step > 0; n++) {
      this.time += step;
      // (la bouche avance pas à pas, sinon la langue saccade à chaque image)
      this.gap.lerpVectors(last, base, n / count);
      this.pull(this.gap, scale, reach, step);
    }
    last.copy(base);
    at[0]!.copy(base);
    this.wear(scale);
  }

  /** La pose cherchée : celle du modèle, parcourue d'une onde ; ou droit devant */
  private aim(scale: number, reach: number): void {
    const { goal, dir, time, side, front, base } = this;
    this.own.copy(this.root);
    goal[0]!.copy(base);
    for (let i = 0; i < TONGUE.bones; i++) {
      this.own.multiply(this.rest[i]!);
      dir.copy(UP).applyQuaternion(this.own);
      const loose = (i + 1) / TONGUE.bones;
      const sway = Math.sin(time * 3.1 - i * 0.95) * 0.75 * loose;
      const curl = (Math.sin(time * 2.2 - i * 0.8) * 0.5 + 0.38) * loose;
      dir.addScaledVector(side, sway).addScaledVector(front, curl);
      this.ahead.copy(front).addScaledVector(UP, 0.12 - loose * 0.3);
      this.ahead.addScaledVector(side, Math.sin(time * 26 - i) * 0.16 * loose);
      dir.normalize().lerp(this.ahead, reach).normalize();
      const length = this.size[i]! * scale * this.stretch;
      goal[i + 1]!.copy(goal[i]!).addScaledVector(dir, length);
    }
  }

  private pull(mouth: Vector3, scale: number, reach: number, dt: number) {
    const { at, speed, goal, gap, base } = this;
    const { firm, loose, gravity, drag } = TONGUE;
    this.aim(scale, reach);
    at[0]!.copy(mouth);
    const calm = Math.exp(-drag * dt);
    for (let i = 1; i <= TONGUE.bones; i++) {
      const [spot, own] = [at[i]!, speed[i]!];
      const k = 1 - (i - 1) / TONGUE.bones;
      const hold = loose + firm * k * k + reach * 900;
      // (la pose est calculée depuis la bouche en fin d'image)
      gap.copy(goal[i]!).sub(base).add(at[0]!).sub(spot);
      own.addScaledVector(gap, hold * dt);
      own.y -= gravity * dt;
      own.multiplyScalar(calm * (reach > 0 ? Math.exp(-14 * reach * dt) : 1));
      this.dir.copy(spot);
      spot.addScaledVector(own, dt);
      this.link(i, scale);
      this.shield(spot);
      own.copy(spot).sub(this.dir).divideScalar(dt);
    }
  }

  /** Chaque anneau garde sa distance au précédent, à un peu d'élasticité près */
  private link(i: number, scale: number): void {
    const { at, gap } = this;
    const length = this.size[i - 1]! * scale * this.stretch;
    gap.copy(at[i]!).sub(at[i - 1]!);
    const long = gap.length() || 1e-6;
    const kept = Math.min(length * 1.25, Math.max(length * 0.8, long));
    at[i]!.copy(at[i - 1]!).addScaledVector(gap, kept / long);
  }

  /** La toile s'évase vers le bas : la langue reste devant */
  private shield(spot: Vector3): void {
    const [mouth] = this.at;
    const depth = Math.max(0, mouth!.y - spot.y);
    this.gap.copy(spot).sub(mouth!);
    const least = depth * 0.3 - 0.01;
    const front = this.gap.dot(this.front);
    if (front < least) {
      spot.addScaledVector(this.front, least - front);
    }
  }

  /** Oriente les os le long de la chaîne, sans les tordre */
  private wear(scale: number): void {
    const { bones, at, dir, turn, own, root } = this;
    // (`root` devient, d'os en os, l'orientation du parent)
    for (let i = 0; i < bones.length; i++) {
      const bone = bones[i]!;
      own.copy(root).multiply(this.rest[i]!);
      dir.copy(UP).applyQuaternion(own);
      this.gap.copy(at[i + 1]!).sub(at[i]!);
      const long = this.gap.length() || 1e-6;
      turn.setFromUnitVectors(dir, this.gap.divideScalar(long));
      own.premultiply(turn);
      bone.quaternion.copy(root.invert()).multiply(own);
      root.copy(own);
      const next = bones[i + 1];
      if (next) {
        next.position.set(0, long / scale, 0);
      }
    }
  }
}

function points(): readonly Vector3[] {
  return Array.from({ length: TONGUE.bones + 1 }, () => new Vector3());
}
