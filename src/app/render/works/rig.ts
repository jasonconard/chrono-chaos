import {
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  type Material,
  type Matrix4,
  Mesh,
} from "three/webgpu";
import { BRIGHT, TONE } from "../../craft/bake";
import { type Form, join } from "./form";

/** Où sont les sommets d'un morceau dans le maillage commun, pour n'envoyer que ceux-là */
interface Limb {
  readonly places: { start: number; count: number };
  readonly lights: { start: number; count: number };
  live: number;
}

/**
 * Tous les mécanismes d'une carte en un seul maillage, dont chaque morceau se déplace et
 * s'allume à part. Un seul dessin, et un de plus pour les ombres : rien n'est réécrit tant
 * que rien ne bouge.
 */
export class Rig {
  readonly mesh: Mesh<BufferGeometry, Material>;
  private readonly limbs: readonly Limb[];
  /** Chaque sommet dans le repère de son morceau */
  private readonly rest: Float32Array;
  private readonly position: BufferAttribute;
  private readonly live: BufferAttribute;

  constructor(forms: readonly Form[], material: Material) {
    let first = 0;
    this.limbs = forms.map(({ places }) => {
      const count = places.length / 3;
      const limb = {
        places: { start: 3 * first, count: 3 * count },
        lights: { start: first, count },
        live: 0,
      };
      first += count;
      return limb;
    });
    const all = join(...forms);
    this.rest = new Float32Array(all.places);
    this.position = new BufferAttribute(this.rest.slice(), 3);
    this.live = new BufferAttribute(new Float32Array(first), 1);
    this.position.setUsage(DynamicDrawUsage);
    this.live.setUsage(DynamicDrawUsage);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", this.position);
    geometry.setAttribute("live", this.live);
    const grains = new Float32Array(all.grains);
    geometry.setAttribute("grain", new BufferAttribute(grains, 2));
    const paints = new Uint8Array(all.paints);
    geometry.setAttribute("paint", new BufferAttribute(paints, 4, true));
    geometry.setIndex(all.index);
    this.mesh = new Mesh(geometry, material);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    // (dispersés dans toute l'arène)
    this.mesh.frustumCulled = false;
  }

  /** Place ce morceau ; ce qui passerait au-dessus de `roof` est coupé là (m) */
  place(at: number, { elements: m }: Matrix4, roof = Infinity): void {
    const { places } = this.limbs[at]!;
    const { rest, position } = this;
    const { array } = position;
    for (let k = places.start; k < places.start + places.count; k += 3) {
      const [x, y, z] = [rest[k]!, rest[k + 1]!, rest[k + 2]!];
      array[k] = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!;
      const high = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
      array[k + 1] = Math.min(roof, high);
      array[k + 2] = m[2]! * x + m[6]! * y + m[10]! * z + m[14]!;
    }
    position.updateRanges.push(places);
    position.needsUpdate = true;
  }

  /**
   * La lumière de la pièce où est ce morceau, rangée comme dans `craft/bake.ts` ; `back` :
   * celle de l'autre côté du mur, pour ce qui y a son dos (z positif).
   */
  soak(at: number, front: Float32Array, back = front): void {
    const { places } = this.limbs[at]!;
    const [lamp, tone] = [this.own("lamp"), this.own("tone")];
    for (let k = places.start / 3; k < (places.start + places.count) / 3; k++) {
      const light = this.rest[3 * k + 2]! > 0 ? back : front;
      const [one, two, three, four] = [1, 2, 3, 4].map((c) =>
        Math.sqrt(Math.min(1, light[c]! / BRIGHT)),
      ) as [number, number, number, number];
      lamp.setXYZW(k, one, two, three, four);
      const [r, g, b] = [0, 1, 2].map((c) => Math.min(1, light[TONE + c]!));
      tone.setXYZW(k, r!, g!, b!, Math.min(1, light[0]!));
    }
    lamp.needsUpdate = tone.needsUpdate = true;
  }

  /** Quatre octets par sommet, faits à la première lumière */
  private own(name: "lamp" | "tone"): BufferAttribute {
    const { geometry } = this.mesh;
    let made = geometry.getAttribute(name) as BufferAttribute | undefined;
    if (!made) {
      const bytes = new Uint8Array(4 * this.position.count);
      made = new BufferAttribute(bytes, 4, true);
      geometry.setAttribute(name, made);
    }
    return made;
  }

  /** Allume ce morceau, de 0 à 1 */
  light(at: number, share: number): void {
    const limb = this.limbs[at]!;
    if (limb.live === share) {
      return;
    }
    limb.live = share;
    const { live } = this;
    const { start, count } = limb.lights;
    (live.array as Float32Array).fill(share, start, start + count);
    live.updateRanges.push(limb.lights);
    live.needsUpdate = true;
  }
}
