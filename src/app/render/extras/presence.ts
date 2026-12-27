import {
  type Color,
  type Material,
  type Mesh,
  type MeshPhysicalMaterial,
  MeshPhysicalNodeMaterial,
  type Node,
  type Texture,
  type UniformNode,
  Vector4,
} from "three/webgpu";
import { diffuseColor, float, mix, uniform, vec4 } from "three/tsl";
import { BRIGHT, STRIDE, TONE } from "../../craft/bake";
import type { Face } from "../../sim/expression";
import type { Dials } from "../look/skin";
import type { Glow } from "../works/matter";
import { INDOORS } from "./herd";

/**
 * Ce qu'un figurant a à lui, alors que sa matière sert aussi à ses doubles : son visage, et la
 * lumière qu'il fait là où il est. Rangé sur son maillage, et lu au moment de le dessiner.
 */
export interface Presence {
  face: Readonly<Face> | null;
  /** Ses quatre lampes, puis leur teinte et le ciel (craft/bake.ts) */
  readonly lamps: Vector4;
  readonly tone: Vector4;
}

const KEY = "presence";
const NOBODY: Presence = {
  ...{ face: null, lamps: new Vector4() },
  tone: new Vector4(0, 0, 0, 1),
};

export function present(mesh: Mesh): Presence {
  const own: Presence = {
    ...{ face: null, lamps: new Vector4() },
    tone: new Vector4(0, 0, 0, 1),
  };
  mesh.userData[KEY] = own;
  return own;
}

const of = (frame: { readonly object: unknown }): Presence =>
  ((frame.object as Mesh | null)?.userData[KEY] as Presence | undefined) ??
  NOBODY;

/** Les réglages d'un visage se lisent désormais sur celui qu'on dessine */
export function share(knobs: Dials): void {
  for (const [name, knob] of Object.entries(knobs)) {
    knob.onObjectUpdate((frame) => of(frame).face?.[name as keyof Dials] ?? 0);
  }
}

const found = new Float32Array(STRIDE);
/** Lit la lumière de la carte à cet endroit */
export function soak(
  { lamps, tone }: Presence,
  nearby: Glow["nearby"],
  { x, y, z }: { readonly x: number; readonly y: number; readonly z: number },
): void {
  nearby.at(x, y, z, found);
  const [one, two, three, four] = [1, 2, 3, 4].map((k) =>
    Math.min(1, found[k]! / BRIGHT),
  ) as [number, number, number, number];
  lamps.set(one, two, three, four);
  tone.set(
    ...([found[TONE]!, found[TONE + 1]!, found[TONE + 2]!] as const),
    Math.min(1, found[0]!),
  );
}

/** Une matière à nœuds, qui garde l'image et le grain de l'autre */
function noded(from: Material): MeshPhysicalNodeMaterial {
  const one = from as MeshPhysicalNodeMaterial;
  if (one.isNodeMaterial) {
    return one.clone();
  }
  const { map, side, roughness, metalness, specularIntensity } =
    from as MeshPhysicalMaterial;
  const made = new MeshPhysicalNodeMaterial();
  made.setValues({
    ...{ map: map ?? null, side, roughness: roughness ?? 1 },
    ...{ metalness: metalness ?? 0, specularIntensity: specularIntensity ?? 1 },
  });
  const { color } = from as { color?: Color };
  if (color) {
    made.color.copy(color);
  }
  return made;
}

/** La même matière, éclairée par les lampes de la carte, et moins par le ciel dans une salle */
export function lampLit(from: Material, glow: Glow): Material {
  const made = noded(from);
  const lamps = uniform(new Vector4()).onObjectUpdate((frame, self) =>
    self.value.copy(of(frame).lamps),
  );
  const tone = uniform(new Vector4(0, 0, 0, 1)).onObjectUpdate((frame, self) =>
    self.value.copy(of(frame).tone),
  );
  const [one, two, three, four] = glow.power as [
    ...[UniformNode<"float", number>, UniformNode<"float", number>],
    ...[UniformNode<"float", number>, UniformNode<"float", number>],
  ];
  const force = lamps.dot(vec4(one, two, three, four)).mul(glow.bright);
  made.aoNode = mix(float(INDOORS), float(1), tone.w);
  made.emissiveNode = diffuseColor.rgb.mul(tone.xyz).mul(force);
  return made;
}

/** La même, à l'ombre de l'étage qu'on regarde : `by` de sa couleur */
export function darker(from: Material, by: number): Material {
  const made = from.clone() as Material & {
    color?: Color;
    colorNode?: Node<"vec3"> | null;
    map?: Texture | null;
  };
  if (made.colorNode) {
    made.colorNode = made.colorNode.mul(by);
  } else if (made.color) {
    made.color.multiplyScalar(by);
  }
  return made;
}
