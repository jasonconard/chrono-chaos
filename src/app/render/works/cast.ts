import {
  type BufferGeometry,
  type Material,
  Matrix4,
  type Mesh,
  Object3D,
  Vector3,
} from "three/webgpu";
import type { Nearby } from "../../craft/retouch";
import { STRIDE } from "../../craft/bake";
import type { Point } from "../../sim/works";
import type { Piece } from "./piece";
import { Rig } from "./rig";
import { Sway } from "./sway";

/** Une lampe s'allume ou s'éteint en (s) */
export const FADE = 0.14;

/** Où une pièce prend sa lumière, dans son repère : hauteur, et devant ou derrière (m) */
export interface Soak {
  readonly y: number;
  readonly z?: number;
  /** De l'autre côté d'un mur, pour ce qui y a son dos */
  readonly back?: number;
}

/** Une pièce en place, et où elle en est */
export interface Actor {
  readonly piece: Piece;
  readonly frame: Matrix4;
  /** Le rang de son premier morceau dans le maillage */
  readonly from: number;
  readonly sway: Sway | null;
  readonly soak: Soak;
}

/** Toutes les pièces d'une carte, d'abord mises en place, puis soudées en un seul maillage */
export class Cast {
  private readonly actors: Actor[] = [];
  private count = 0;
  private rig: Rig | null = null;
  /** Où en est la lampe de chaque morceau, de 0, éteinte, à 1 */
  private lit: number[] = [];
  private readonly pose = new Object3D();
  private readonly matrix = new Matrix4();

  put(
    piece: Piece,
    { x, y, z }: Point,
    yaw: number,
    soak: Soak,
    start = 0,
  ): Actor {
    const { sway, limbs } = piece;
    this.pose.position.set(x, y, z);
    this.pose.rotation.set(0, yaw, 0);
    this.pose.updateMatrix();
    const actor: Actor = {
      ...{ piece, frame: this.pose.matrix.clone(), from: this.count, soak },
      sway: sway ? new Sway(start, ...sway) : null,
    };
    // (une caméra tourne, puis se penche)
    this.pose.rotation.order = "YXZ";
    this.count += limbs.length;
    this.actors.push(actor);
    return actor;
  }

  /** Soude le tout, chaque pièce à sa place */
  weld(material: Material): Mesh<BufferGeometry, Material> {
    const { actors } = this;
    const rig = new Rig(
      actors.flatMap(({ piece }) => piece.limbs),
      material,
    );
    this.rig = rig;
    this.lit = Array.from({ length: this.count }, () => 0);
    for (const actor of actors) {
      const { frame, from, piece, sway } = actor;
      piece.limbs.forEach((_, k) => rig.place(from + k, frame));
      if (sway) {
        this.bend(actor, sway.x);
      }
    }
    return rig.mesh;
  }

  /** La lumière de la carte, à sa place, sur chaque pièce */
  soak(nearby: Pick<Nearby, "at">): void {
    const [front, back] = [new Float32Array(STRIDE), new Float32Array(STRIDE)];
    const spot = new Vector3();
    const read = ({ frame }: Actor, z: number, y: number, to: Float32Array) => {
      spot.set(0, y, z).applyMatrix4(frame);
      nearby.at(spot.x, spot.y, spot.z, to);
    };
    for (const actor of this.actors) {
      const { y, z = 0, back: behind } = actor.soak;
      read(actor, z, y, front);
      if (behind !== undefined) {
        read(actor, behind, y, back);
      }
      actor.piece.limbs.forEach((_, k) =>
        this.rig!.soak(
          actor.from + k,
          front,
          behind === undefined ? front : back,
        ),
      );
    }
  }

  /** Ce morceau est déplacé d'autant dans le monde ; rien ne dépasse de `roof` */
  slide(
    { frame, from }: Actor,
    limb: number,
    [x, y, z]: readonly [number, number, number],
    roof?: number,
  ): void {
    this.matrix.makeTranslation(x, y, z).multiply(frame);
    this.rig!.place(from + limb, this.matrix, roof);
  }

  /** De quoi poser un morceau dans le repère de sa pièce : à régler, puis `place` */
  blank(): Object3D {
    const { pose } = this;
    pose.position.set(0, 0, 0);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(1, 1, 1);
    return pose;
  }

  /** Met ce morceau là où `blank` a été réglé ; rien ne dépasse de `roof` */
  place({ frame, from }: Actor, limb: number, roof?: number): void {
    const { pose, matrix } = this;
    pose.updateMatrix();
    matrix.multiplyMatrices(frame, pose.matrix);
    this.rig!.place(from + limb, matrix, roof);
  }

  /** Rejoint son but au bout de son ressort */
  swing(actor: Actor, goal: number, dt: number): void {
    const { sway } = actor;
    if (sway?.step(dt, goal)) {
      this.bend(actor, sway.x);
    }
  }

  /** Allume ou éteint peu à peu ; `limb` : ce morceau seulement */
  shine({ from, piece }: Actor, goal: number, dt: number, limb = -1): void {
    const { lit } = this;
    const step = dt / FADE;
    const [first, last] = limb < 0 ? [0, piece.limbs.length - 1] : [limb, limb];
    for (let k = from + first; k <= from + last; k++) {
      const now = lit[k]!;
      if (now !== goal) {
        const next =
          now < goal ? Math.min(goal, now + step) : Math.max(goal, now - step);
        lit[k] = next;
        this.rig!.light(k, next);
      }
    }
  }

  litOf({ from }: Actor, limb = 0): number {
    return this.lit[from + limb]!;
  }

  private bend(actor: Actor, x: number): void {
    const { piece } = actor;
    for (let k = 1; k < piece.limbs.length; k++) {
      piece.pose!(k, x, this.blank());
      this.place(actor, k);
    }
  }
}
