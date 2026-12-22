import { Group, Mesh, Object3D } from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Target } from "../sim/targets";
import { disposeTree } from "./dispose";

/** Hauteur de la charnière du panneau (design/props/target.py) */
const HINGE = 0.45;
const FALL = 0.28;
const RISE = 0.4;

/** Les cibles de la salle : un pied fixe, un panneau qui tombe et se relève */
export class TargetsView {
  readonly root = new Group();
  private readonly boards: Object3D[] = [];

  private constructor(
    model: Object3D,
    private readonly targets: readonly Target[],
  ) {
    const part = (name: string) => {
      const mesh = model.getObjectByName(name);
      if (!mesh) {
        throw new Error(`target.glb : il manque ${name}`);
      }
      return mesh;
    };
    model.traverse((object) => {
      object.castShadow = object.receiveShadow = object instanceof Mesh;
    });
    for (const target of targets) {
      const place = new Group();
      const board = part("Board").clone();
      const stand = part("Stand").clone();
      board.position.set(0, HINGE, 0);
      stand.position.set(0, HINGE, 0);
      place.rotation.y = target.yaw;
      place.add(board, stand);
      this.boards.push(board);
      this.root.add(place);
    }
  }

  static async load(
    url: string,
    targets: readonly Target[],
  ): Promise<TargetsView> {
    const { scene } = await new GLTFLoader().loadAsync(url);
    return new TargetsView(scene, targets);
  }

  /** `ahead` : temps écoulé depuis le dernier pas de simulation (s) */
  update(ahead: number): void {
    this.targets.forEach((target, i) => {
      this.root.children[i]!.position.set(target.x, target.y, target.z);
      this.boards[i]!.rotation.x = tilt(target, ahead);
    });
  }

  dispose(): void {
    disposeTree(this.root);
  }
}

/** 0 : debout ; bascule en arrière en accélérant, se relève en douceur */
function tilt({ up, since }: Target, ahead: number): number {
  const t = since + ahead;
  if (up) {
    const k = Math.min(1, t / RISE);
    return -1.45 * (1 - k * (2 - k));
  }
  return -1.45 * Math.min(1, t / FALL) ** 2;
}
