import { Mesh, type Object3D } from "three/webgpu";

/**
 * Ce qui s'abîme sur un yōkai : la coupelle du kappa se vide, le masque de Dame Rancune
 * se fend (design/roster/chars/)
 */
export class Bowl {
  static of(root: Object3D): Bowl | null {
    let found: Bowl | null = null;
    root.traverse((object) => {
      if (object instanceof Mesh) {
        const at =
          object.morphTargetDictionary?.["Vide"] ??
          object.morphTargetDictionary?.["Fendu"];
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
