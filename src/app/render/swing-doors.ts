import { Group, type Mesh, type Object3D } from "three/webgpu";
import type { Fighter } from "../sim/fighter";
import { Racks } from "./racks";
import { createSwing, stepSwing } from "./swing";

export interface Doorway {
  readonly x: number;
  readonly z: number;
  /** Bas des battants (m) */
  readonly y: number;
  /** L'axe du mur */
  readonly along: "x" | "z";
}

interface Door {
  readonly at: Doorway;
  readonly leaves: readonly [Object3D, Object3D];
  readonly swing: ReturnType<typeof createSwing>;
  pushed: boolean;
}

/** Des battants qu'on pousse en passant. Ils n'arrêtent rien. */
export class SwingDoors {
  readonly root = new Group();
  /** Quelqu'un arrive dans les battants */
  onPush: ((x: number, z: number) => void) | null = null;
  private readonly doors: readonly Door[];

  /** `half` : la demi-largeur du passage (m) */
  constructor(
    leaf: Mesh,
    places: readonly Doorway[],
    private readonly half: number,
  ) {
    const racks = new Racks(() => leaf);
    const copy = () => {
      const hook = racks.make(leaf.name);
      hook.position.copy(leaf.position);
      hook.quaternion.copy(leaf.quaternion);
      hook.scale.copy(leaf.scale);
      return hook;
    };
    this.root.add(racks.root);
    this.doors = places.map((at) => {
      const frame = new Group();
      const [left, right] = [copy(), copy()];
      left.position.x = -half;
      right.position.x = half;
      right.rotation.y = Math.PI;
      frame.position.set(at.x, at.y, at.z);
      frame.rotation.y = at.along === "x" ? 0 : Math.PI / 2;
      frame.add(left, right);
      this.root.add(frame);
      return { at, leaves: [left, right], swing: createSwing(), pushed: false };
    });
  }

  update(dt: number, fighters: readonly Fighter[]): void {
    for (const door of this.doors) {
      const { at, leaves, swing } = door;
      let push = 0;
      for (const { alive, body } of fighters) {
        const [side, far, pace] =
          at.along === "x"
            ? [body.x - at.x, body.z - at.z, body.vz]
            : [body.z - at.z, body.x - at.x, body.vx];
        const near = Math.abs(side) < this.half && Math.abs(far) < 0.9;
        if (alive && near && Math.abs(body.y - at.y) < 1.5) {
          push = Math.sign(Math.abs(pace) > 0.2 ? pace : -far) || 1;
        }
      }
      if (push !== 0 && !door.pushed) {
        this.onPush?.(at.x, at.z);
      }
      door.pushed = push !== 0;
      stepSwing(swing, push, Math.min(dt, 1 / 30));
      const turn = at.along === "x" ? -swing.angle : swing.angle;
      leaves[0].rotation.y = turn;
      leaves[1].rotation.y = Math.PI - turn;
    }
  }
}
