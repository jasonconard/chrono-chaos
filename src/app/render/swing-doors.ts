import { Group, type Mesh, type Object3D } from "three/webgpu";
import type { Fighter } from "../sim/fighter";
import { Racks } from "./racks";
import { createSwing, stepSlide, stepSwing } from "./swing";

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

/** À combien de la porte on la fait bouger (m) : une porte automatique voit venir */
const NEAR = { swing: 0.9, slide: 1.9 } as const;
/** Ce qu'un battant qui coulisse laisse voir, une fois rentré dans le mur (part de sa largeur) */
const LEFT = 0.05;

/** Des battants qu'on pousse en passant, ou qui coulissent devant vous. Ils n'arrêtent rien. */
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
    private readonly slides = false,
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
        const near =
          Math.abs(side) < this.half &&
          Math.abs(far) < (this.slides ? NEAR.slide : NEAR.swing);
        if (alive && near && Math.abs(body.y - at.y) < 1.5) {
          push = Math.sign(Math.abs(pace) > 0.2 ? pace : -far) || 1;
        }
      }
      if (push !== 0 && !door.pushed) {
        this.onPush?.(at.x, at.z);
      }
      door.pushed = push !== 0;
      if (this.slides) {
        stepSlide(swing, push !== 0, dt);
        const away = this.half * (1 + (1 - LEFT) * swing.angle);
        leaves[0].position.x = -away;
        leaves[1].position.x = away;
        continue;
      }
      stepSwing(swing, push, Math.min(dt, 1 / 30));
      const turn = at.along === "x" ? -swing.angle : swing.angle;
      leaves[0].rotation.y = turn;
      leaves[1].rotation.y = Math.PI - turn;
    }
  }
}
