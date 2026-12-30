import { Mesh, type Object3D } from "three/webgpu";

/** La coupelle du kappa (design/roster/chars/glouglou.py) : pleine, ou vide */
export class Bowl {
  static of(root: Object3D): Bowl | null {
    let found: Bowl | null = null;
    root.traverse((object) => {
      if (object instanceof Mesh) {
        const at = object.morphTargetDictionary?.["Vide"];
        if (at !== undefined) {
          found = new Bowl(object.morphTargetInfluences!, at);
        }
      }
    });
    return found;
  }

  private constructor(
    private readonly shapes: number[],
    private readonly at: number,
  ) {}

  show(dry: boolean): void {
    this.shapes[this.at] = dry ? 1 : 0;
  }
}
