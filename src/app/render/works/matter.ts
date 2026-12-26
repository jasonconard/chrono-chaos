import {
  MeshLambertNodeMaterial,
  type Node,
  type UniformNode,
} from "three/webgpu";
import {
  attribute,
  float,
  fwidth,
  hash,
  mix,
  positionWorld,
  step,
  vec3,
  vec4,
} from "three/tsl";
import type { Nearby } from "../../craft/retouch";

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

/** La lumière calculée d'une carte faite de modules (craft/bake.ts), pour ce qui y bouge */
export interface Glow {
  readonly nearby: Pick<Nearby, "at">;
  /** Le courant de chaque circuit de lampes */
  readonly power: readonly UniformNode<"float", number>[];
  readonly bright: number;
}

export interface Setting {
  readonly cut?: Cutaway;
  readonly glow?: Glow;
}

/** Au fond d'une pièce sans fenêtre, comme sur ses murs (craft-view.ts) */
const INDOORS = 0.16;

/** Ce qu'il reste d'une couleur à cette hauteur */
export const shadeIn = ({ deep, shade }: Cutaway): Node<"float"> =>
  mix(float(1), shade, step(positionWorld.y, deep));

/**
 * Une seule matière pour tous les mécanismes : la couleur de chaque face, des carrés aussi
 * gros que ceux des textures du décor, et ce qui s'allume. Le grain s'efface au loin, où il
 * scintillerait.
 */
export function worksMatter({ cut, glow }: Setting): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial();
  material.flatShading = true;
  const paint = attribute<"vec4">("paint", "vec4");
  // (form.ts : en cyan jusqu'à la moitié, de sa propre couleur au-delà)
  const power = paint.w.mul(2);
  const own = step(1, power);
  const live = attribute<"float">("live", "float");
  const on = power.mul(own.oneMinus()).mul(live);
  const fire = power.sub(1).mul(own).mul(live);
  const grain = attribute<"vec2">("grain", "vec2");
  const cell = grain.floor();
  const blur = fwidth(grain);
  const near = float(1.5).sub(blur.x.max(blur.y)).clamp(0, 1);
  const speck = hash(cell.x.add(cell.y.mul(1031))).sub(0.5);
  const dull = paint.rgb.mul(speck.mul(near).mul(0.3).add(1));
  const kept = cut ? shadeIn(cut) : float(1);
  // (éteinte, une lampe de couleur est terne)
  const pale = mix(dull, dull.mul(0.45), own.mul(live.oneMinus().max(0)));
  const seen = mix(pale, CYAN.mul(0.3), on).mul(kept);
  material.colorNode = seen;
  const light = CYAN.mul(on).add(paint.rgb.mul(fire)).mul(kept);
  material.emissiveNode = light;
  if (glow) {
    // (rangée comme celle des murs : les lampes en racine, le ciel à part)
    const lamp = attribute<"vec4">("lamp", "vec4");
    const tone = attribute<"vec4">("tone", "vec4");
    const [one, two, three, four] = glow.power as [
      ...[UniformNode<"float", number>, UniformNode<"float", number>],
      ...[UniformNode<"float", number>, UniformNode<"float", number>],
    ];
    const force = lamp.mul(lamp).dot(vec4(one, two, three, four));
    material.aoNode = mix(float(INDOORS), float(1), tone.w);
    material.emissiveNode = seen
      .mul(tone.rgb)
      .mul(force.mul(glow.bright))
      .add(light);
  }
  if (cut) {
    material.maskNode = positionWorld.y.lessThan(cut.top);
  }
  return material;
}
