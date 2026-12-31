import {
  Color,
  Material,
  Mesh,
  MeshPhysicalMaterial,
  MeshPhysicalNodeMaterial,
  Object3D,
} from "three/webgpu";
import { normalView, positionViewDirection, uniform } from "three/tsl";
import { boostOf, hidden } from "../sim/boosts";
import type { Fighter } from "../sim/fighter";
import { BOOST_COLORS } from "./boosts-view";

/** Ce qu'il faut savoir du joueur */
export type Charmed = Pick<
  Fighter,
  "alive" | "boost" | "boosted" | "noise" | "hurtAge"
>;

/** Ce qui reste de ses mains : invisible, ou qu'un tir vient de montrer */
const VEIL = { hidden: 0.38, shown: 0.7 } as const;
/** Images dessinées ainsi au départ : le premier bonus ne fait pas saccader */
const PRIMED = 3;

/** Son bonus se voit sur ses mains et sur son arme : une teinte, ou presque plus rien */
export class HandCharm {
  /** La teinte du moment */
  readonly glow = new Color(0, 0, 0);
  private readonly tone = uniform(this.glow);
  private readonly goal = new Color();
  /** Les armes des autres gardent leur matière : la sienne en est une copie */
  private readonly copies = new Map<Material, MeshPhysicalNodeMaterial>();
  private seen = 1;
  private primed = PRIMED;

  /** Ces mains, ou cette arme, montreront son bonus */
  wear(part: Object3D): void {
    part.traverse((object) => {
      if (
        object instanceof Mesh &&
        object.material instanceof MeshPhysicalMaterial
      ) {
        object.material = this.copy(object.material);
      }
    });
  }

  update(dt: number, me: Charmed): void {
    const kind = boostOf(me);
    if (kind && kind !== "ghost") {
      const beat = 0.8 + 0.2 * Math.sin(me.boosted * 9);
      this.goal.set(BOOST_COLORS[kind]).multiplyScalar(beat);
    } else {
      this.goal.setScalar(0);
    }
    const step = 1 - Math.exp(-9 * dt);
    this.glow.lerp(this.goal, step);
    const veil = hidden(me) ? VEIL.hidden : VEIL.shown;
    const goal = kind === "ghost" ? veil : 1;
    const next = this.seen + (goal - this.seen) * step;
    this.seen = Math.abs(goal - next) < 0.01 ? goal : next;
    const drawn = this.primed > 0 ? Math.min(0.99, this.seen) : this.seen;
    this.primed = Math.max(0, this.primed - 1);
    this.copies.forEach((material) => fade(material, drawn));
  }

  private copy(from: MeshPhysicalMaterial): MeshPhysicalNodeMaterial {
    const known = this.copies.get(from);
    if (known) {
      return known;
    }
    const material = new MeshPhysicalNodeMaterial();
    const { name, map, color, side, vertexColors } = from;
    const { roughness, metalness, specularIntensity } = from;
    material.setValues({
      ...{ name, map, color, side, vertexColors },
      ...{ roughness, metalness, specularIntensity },
    });
    const edge = normalView.dot(positionViewDirection).saturate().oneMinus();
    material.emissiveNode = this.tone.mul(edge.mul(edge).mul(0.55).add(0.16));
    fade(material, this.seen);
    this.copies.set(from, material);
    return material;
  }
}

/** De 1, comme d'habitude, à 0, invisible */
function fade(material: Material, opacity: number): void {
  if (material.opacity !== opacity) {
    material.opacity = opacity;
    // (three ne le voit pas de lui-même)
    material.needsUpdate = material.transparent !== opacity < 1;
    material.transparent = opacity < 1;
  }
}
