import {
  BufferAttribute,
  type BufferGeometry,
  Matrix4,
  Mesh,
  type NodeMaterial,
} from "three/webgpu";
import { attribute, positionLocal, uniformArray, vec4 } from "three/tsl";
import {
  deinterleaveGeometry,
  mergeGeometries,
} from "three/addons/utils/BufferGeometryUtils.js";

const NOWHERE = new Matrix4().makeScale(0, 0, 0);

/**
 * Beaucoup de petites choses différentes qui bougent chacune à sa façon, d'un seul dessin :
 * leurs sommets sont réunis, et chacun sait à quelle copie il appartient. Pour des modèles
 * légers, d'une même matière à facettes (les normales ne tournent pas).
 */
export class Swarm<Name extends string> {
  readonly mesh: Mesh;
  private readonly places: Matrix4[] = [];
  /** La première copie de chaque modèle */
  private readonly first = new Map<Name, number>();

  constructor(
    models: Readonly<Record<Name, BufferGeometry>>,
    counts: Readonly<Record<Name, number>>,
    material: NodeMaterial,
  ) {
    const parts: BufferGeometry[] = [];
    for (const name of Object.keys(counts) as Name[]) {
      this.first.set(name, this.places.length);
      const plain = models[name].clone();
      deinterleaveGeometry(plain);
      for (let i = 0; i < counts[name]; i++) {
        const part = plain.clone();
        const who = new Float32Array(part.getAttribute("position").count);
        who.fill(this.places.length);
        part.setAttribute("who", new BufferAttribute(who, 1));
        parts.push(part);
        this.places.push(NOWHERE.clone());
      }
    }
    const own = material.clone();
    const place = uniformArray<"mat4">(this.places, "mat4").element(
      attribute<"float">("who", "float").toInt(),
    );
    own.positionNode = place.mul(vec4(positionLocal, 1)).xyz;
    this.mesh = new Mesh(mergeGeometries(parts), own);
    // (dispersées dans toute l'arène)
    this.mesh.frustumCulled = false;
  }

  /** Le rang de cette copie parmi toutes : son `who` */
  rank(name: Name, i: number): number {
    return this.first.get(name)! + i;
  }

  /** Où est cette copie ; nul : on ne la voit pas */
  put(name: Name, i: number, matrix: Matrix4 | null): void {
    this.places[this.rank(name, i)]!.copy(matrix ?? NOWHERE);
  }

  /** Où est rangée cette copie, pour les tests */
  at(name: Name, i: number): Matrix4 {
    return this.places[this.rank(name, i)]!;
  }
}
