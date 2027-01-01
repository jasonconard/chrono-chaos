import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Material,
  Mesh,
  Object3D,
} from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { HandStyle } from "./hand-styles";

/** Comment une main se tient, comme dans design/viewmodels/mains.py */
export type HandPose = "Fist" | "Grip" | "Fore" | "Bow" | "Pinch";
/** Le modèle est peint sur ce gris : une couleur s'y pose en le compensant */
const GREY = new Color("#bababa").r;
/** Les régions, dans l'ordre des couleurs du modèle */
const REGIONS = ["hand", "nail", "cloth", "trim", "arm"] as const;

/** Les couleurs de chaque sommet, d'après sa région (rouge = région / 4) */
export function dyeHand(from: BufferGeometry, style: HandStyle) {
  const geometry = from.clone();
  const region = geometry.getAttribute("color")!;
  const tones = REGIONS.map((name) => new Color(style[name]));
  const colors = new Float32Array(region.count * 3);
  for (let i = 0; i < region.count; i++) {
    const tone = tones[Math.round(region.getX(i) * 4)]!;
    colors.set([tone.r / GREY, tone.g / GREY, tone.b / GREY], i * 3);
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return geometry;
}

/** Les mains du joueur, à ses couleurs : une pour chaque façon de tenir une arme */
export class HandKit {
  private readonly material: Material;

  constructor(
    private readonly scene: Object3D,
    private readonly style: HandStyle,
  ) {
    scene.updateMatrixWorld(true);
    this.material = this.part("manche_nu").material as Material;
    this.material.vertexColors = true;
  }

  static async load(url: string, style: HandStyle): Promise<HandKit> {
    return new HandKit((await new GLTFLoader().loadAsync(url)).scene, style);
  }

  /** La main et sa manche, d'un seul tenant ; sans l'index, s'il bouge à part */
  make(pose: HandPose, side: "R" | "L", index = pose === "Grip"): Mesh {
    const style = this.of(side);
    const pieces = [
      this.piece(`${style.kind}_${pose}`, style),
      this.piece(`manche_${style.sleeve}`, style, `${pose}_wrist`),
      ...(index ? [this.piece(`${style.kind}_Index`, style)] : []),
    ];
    return this.mesh(mergeGeometries(pieces));
  }

  /** L'index seul, centré sur la jointure qui le plie */
  finger(side: "R" | "L"): Mesh {
    const style = this.of(side);
    return this.mesh(dyeHand(this.part(`${style.kind}_Index`).geometry, style));
  }

  private of(side: "R" | "L"): HandStyle {
    return side === "L" ? (this.style.left ?? this.style) : this.style;
  }

  /** Une pièce à sa place, ou à celle de `at` */
  private piece(name: string, style: HandStyle, at = name): BufferGeometry {
    const { geometry } = this.part(name);
    return dyeHand(geometry, style).applyMatrix4(this.find(at).matrixWorld);
  }

  private mesh(geometry: BufferGeometry): Mesh {
    const mesh = new Mesh(geometry, this.material);
    mesh.receiveShadow = true;
    return mesh;
  }

  private part(name: string): Mesh {
    const found = this.find(name);
    if (!(found instanceof Mesh)) {
      throw new Error(`mains.glb : ${name} n'est pas un maillage`);
    }
    return found as Mesh;
  }

  private find(name: string): Object3D {
    const found = this.scene.getObjectByName(name);
    if (!found) {
      throw new Error(`mains.glb : il manque ${name}`);
    }
    return found;
  }
}

/** Accroche une main à un os d'une arme animée, dont le haut est l'axe z */
export function graft(model: Object3D, bone: string, hand: Mesh): void {
  const holder = model.getObjectByName(bone);
  if (!holder) {
    throw new Error(`Arme animée : il manque l'os ${bone}`);
  }
  hand.rotation.x = Math.PI / 2;
  holder.add(hand);
}
