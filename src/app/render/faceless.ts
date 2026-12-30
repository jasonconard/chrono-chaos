import { Mesh, type Object3D } from "three/webgpu";
import type { Fighter } from "../sim/fighter";
import { PERKS } from "../sim/perks";

/** Ce qu'on voit de son visage et de son mouchoir, de 0 à 1 */
export interface Face {
  readonly face: number;
  readonly cloth: number;
}

/** Il sort le mouchoir, le visage s'efface dessous, il le lâche (s) : « Wipe », design/roster/yokai.py */
const CLOTH = { out: 0.16, gone: 1.36 } as const;
const FADE = 0.36;

const NONE: Face = { face: 0, cloth: 0 };
const USUAL: Face = { face: 1, cloth: 0 };

export function faceOf({ feral, stunt }: Pick<Fighter, "feral" | "stunt">) {
  if (!feral || stunt?.perk !== "wipe") {
    return NONE;
  }
  const { since, done } = stunt;
  if (since === null) {
    return done ? NONE : USUAL;
  }
  const left = (PERKS.wipe.windup - since) / FADE;
  return {
    face: done ? 0 : Math.max(0, Math.min(1, left)),
    cloth: since > CLOTH.out && since < CLOTH.gone ? 1 : 0,
  };
}

/** Les deux formes du modèle de Monsieur Personne (design/roster/chars/personne.py) */
export class Faceless {
  static of(root: Object3D): Faceless | null {
    let found: Faceless | null = null;
    root.traverse((object) => {
      if (object instanceof Mesh && object.morphTargetDictionary) {
        const { Visage: face, Mouchoir: cloth } = object.morphTargetDictionary;
        if (face !== undefined && cloth !== undefined) {
          found = new Faceless(object.morphTargetInfluences!, face, cloth);
        }
      }
    });
    return found;
  }

  private constructor(
    private readonly shapes: number[],
    private readonly faceAt: number,
    private readonly clothAt: number,
  ) {}

  show({ face, cloth }: Face): void {
    this.shapes[this.faceAt] = face;
    this.shapes[this.clothAt] = cloth;
  }
}
