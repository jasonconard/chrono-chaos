import { MeshLambertNodeMaterial, type Node } from "three/webgpu";
import {
  attribute,
  float,
  fwidth,
  hash,
  mix,
  positionWorld,
  step,
  vec3,
} from "three/tsl";

/** La lueur qui dit partout « ça marche », #28dfff en lumière linéaire */
export const CYAN = vec3(0.021, 0.738, 1);

/** Pour la maquette de l'éditeur, qui se regarde étage par étage (scale-model.ts) */
export interface Cutaway {
  /** Rien au-dessus (m) */
  readonly top: Node<"float">;
  /** Plus sombre en dessous, et combien il en reste */
  readonly deep: Node<"float">;
  readonly shade: Node<"float">;
}

/** Ce qu'il reste d'une couleur à cette hauteur */
export const shadeIn = ({ deep, shade }: Cutaway): Node<"float"> =>
  mix(float(1), shade, step(positionWorld.y, deep));

/**
 * Une seule matière pour tous les mécanismes : la couleur de chaque face, des carrés aussi
 * gros que ceux des textures du décor, et ce qui s'allume. Le grain s'efface au loin, où il
 * scintillerait.
 */
export function worksMatter(cut?: Cutaway): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial();
  material.flatShading = true;
  const paint = attribute<"vec4">("paint", "vec4");
  const on = paint.w.mul(attribute<"float">("live", "float"));
  const grain = attribute<"vec2">("grain", "vec2");
  const cell = grain.floor();
  const blur = fwidth(grain);
  const near = float(1.5).sub(blur.x.max(blur.y)).clamp(0, 1);
  const speck = hash(cell.x.add(cell.y.mul(1031))).sub(0.5);
  const dull = paint.rgb.mul(speck.mul(near).mul(0.3).add(1));
  const seen = mix(dull, CYAN.mul(0.3), on);
  const kept = cut ? shadeIn(cut) : float(1);
  material.colorNode = seen.mul(kept);
  material.emissiveNode = CYAN.mul(on).mul(kept);
  if (cut) {
    material.maskNode = positionWorld.y.lessThan(cut.top);
  }
  return material;
}
