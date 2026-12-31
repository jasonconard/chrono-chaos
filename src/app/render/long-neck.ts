import { Matrix4, Mesh, Object3D, Quaternion, Vector3 } from "three/webgpu";
import { STEP } from "../sim/fixed-loop";
import type { Fighter } from "../sim/fighter";
import { type Knot, NECK, neckOf } from "../sim/neck";
import { NECK_TIMES } from "../sim/stunt";

const UP = new Vector3(0, 1, 0);
/** Il quitte sa place, et y revient, en ce temps-là (s) */
const EASE = 0.12;
/** La bouche s'ouvre, puis se referme (s) */
const BITE = { from: 0.55, wide: 0.8, shut: 1.2, end: 1.4 } as const;
/** Le cou tendu sort de la boule qui sert à savoir si on la voit (m) */
const REACH = 7;

const ramp = (from: number, to: number, at: number) =>
  Math.max(0, Math.min(1, (at - from) / (to - from)));

/** Ce qu'il lui faut savoir d'elle */
export type Necked = Pick<Fighter, "stunt" | "cast" | "alive"> & {
  readonly body: Knot & { readonly yaw: number };
};

/** De 0, bouche fermée, à 1, toutes dents dehors */
export function gapeOf({ stunt }: Pick<Fighter, "stunt">): number {
  if (stunt?.perk !== "stretch" || stunt.since === null) {
    return 0;
  }
  const { from, wide, shut, end } = BITE;
  return ramp(from, wide, stunt.since) * (1 - ramp(shut, end, stunt.since));
}

/** Combien il a quitté sa place, de 0 à 1 */
export function outOf({ stunt }: Pick<Fighter, "stunt">): number {
  if (stunt?.perk !== "stretch") {
    return 0;
  }
  const { daze, since } = stunt;
  if (daze !== null) {
    return ramp(NECK_TIMES.daze, NECK_TIMES.daze - EASE, daze);
  }
  const back = NECK_TIMES.length;
  return since === null
    ? 0
    : ramp(0, EASE, since) * ramp(back, back - EASE, since);
}

/**
 * Le cou de Madame Étirette (design/roster/chars/etirette.py) : neuf os côte à côte,
 * posés sur la courbe des règles (sim/neck.ts). On le touche donc là où on le voit.
 */
export class LongNeck {
  static of(root: Object3D): LongNeck | null {
    const bones = Array.from({ length: NECK.knots }, (_, i) =>
      root.getObjectByName(`cou${i + 1}`),
    );
    const head = root.getObjectByName("head");
    return head && bones.every((bone) => bone !== undefined)
      ? new LongNeck(root, bones, head)
      : null;
  }

  private readonly rest: readonly Matrix4[];
  private readonly home = new Vector3();
  private readonly pose = new Quaternion();
  private readonly world = new Matrix4();
  private readonly back = new Matrix4();
  private readonly at = new Vector3();
  private readonly goal = new Vector3();
  private readonly gap = new Vector3();
  private readonly way = new Vector3();
  private readonly turn = new Quaternion();
  private readonly own = new Quaternion();
  private readonly lean = new Quaternion();
  private readonly size = new Vector3();
  private mouth: { shapes: number[]; at: number } | null = null;
  private out = false;

  private constructor(
    root: Object3D,
    private readonly bones: readonly Object3D[],
    private readonly head: Object3D,
  ) {
    // (un double hérite de la pose du moment : celle du modèle est notée à part)
    this.rest = bones.map((bone) => {
      bone.updateMatrix();
      bone.userData["home"] ??= bone.matrix.toArray();
      return new Matrix4().fromArray(bone.userData["home"] as number[]);
    });
    head.userData["home"] ??= head.position.toArray();
    this.home.fromArray(head.userData["home"] as number[]);
    root.traverse((object) => {
      if (!(object instanceof Mesh)) {
        return;
      }
      const at = object.morphTargetDictionary?.["Gueule"];
      if (at !== undefined) {
        this.mouth = { shapes: object.morphTargetInfluences!, at };
        const ball = (object as Mesh & { boundingSphere?: { radius: number } })
          .boundingSphere;
        if (ball) {
          ball.radius = REACH;
        }
      }
    });
  }

  /** Avant l'animation : la tête revient à la place où celle-ci la croit */
  release(): void {
    if (this.out) {
      this.head.position.copy(this.home);
      this.head.quaternion.copy(this.pose);
    }
  }

  /** Après l'animation ; `alpha` : fraction du pas en cours */
  update(who: Necked, root: Object3D, alpha: number): void {
    const { bones, head, rest, at, goal, gap, own, turn, size, world } = this;
    if (this.mouth) {
      this.mouth.shapes[this.mouth.at] = gapeOf(who);
    }
    const { stunt, body, cast } = who;
    // (l'image a un peu de retard sur la simulation)
    const late = STEP * (1 - alpha);
    const seen = stunt && {
      ...stunt,
      since: stunt.since === null ? null : Math.max(0, stunt.since - late),
      daze: stunt.daze === null ? null : Math.max(0, stunt.daze - late),
    };
    const knots = who.alive ? neckOf({ stunt: seen, body, cast }) : null;
    if (!knots) {
      if (this.out) {
        this.out = false;
        bones.forEach((bone, i) => this.settle(bone, i));
      }
      return;
    }
    this.out = true;
    const amount = outOf({ stunt: seen });
    const chest = bones[0]!.parent!;
    chest.updateWorldMatrix(true, false);
    this.back.copy(chest.matrixWorld).invert();
    // (la courbe part du milieu du corps ; le cou, de l'encolure, qui suit le buste)
    world.multiplyMatrices(chest.matrixWorld, rest[0]!);
    this.way.setFromMatrixPosition(world);
    const [dx, dz] = [root.position.x - body.x, root.position.z - body.z];
    const throat = knots[0]!;
    this.way.x -= throat.x + dx;
    this.way.y -= throat.y;
    this.way.z -= throat.z + dz;
    const last = bones.length - 1;
    bones.forEach((bone, i) => {
      const { x, y, z } = knots[i]!;
      const near = (1 - i / last) ** 2;
      goal.set(x + dx, y, z + dz).addScaledVector(this.way, near);
      world.multiplyMatrices(chest.matrixWorld, rest[i]!);
      world.decompose(at, own, size);
      at.lerp(goal, amount);
      const [from, to] = [
        knots[Math.max(0, i - 1)]!,
        knots[Math.min(last, i + 1)]!,
      ];
      gap.set(to.x - from.x, to.y - from.y, to.z - from.z).normalize();
      goal.copy(UP).applyQuaternion(own);
      turn.setFromUnitVectors(goal, gap);
      own.slerp(this.lean.copy(turn).multiply(own), amount);
      bone.matrix.compose(at, own, size).premultiply(this.back);
      bone.matrix.decompose(bone.position, bone.quaternion, bone.scale);
    });
    this.carry(at, gap, amount, stunt!.daze !== null);
    head.updateMatrix();
  }

  /** La tête au bout : droite quand elle mord, pendante quand elle est sonnée */
  private carry(nape: Vector3, way: Vector3, amount: number, limp: boolean) {
    const { head, goal, own, turn, world, size } = this;
    this.pose.copy(head.quaternion);
    const parent = head.parent!;
    parent.updateWorldMatrix(true, false);
    world.multiplyMatrices(
      parent.matrixWorld,
      this.back.compose(this.home, head.quaternion, head.scale),
    );
    world.decompose(goal, own, size);
    goal.lerp(nape, amount);
    const hang = limp ? 0.8 : 0;
    this.lean.setFromUnitVectors(UP, way);
    own.premultiply(turn.identity().slerp(this.lean, hang * amount));
    world.compose(goal, own, size);
    world.premultiply(this.back.copy(parent.matrixWorld).invert());
    world.decompose(head.position, head.quaternion, size);
  }

  private settle(bone: Object3D, i: number): void {
    this.rest[i]!.decompose(bone.position, bone.quaternion, bone.scale);
  }
}
