import {
  MeshPhysicalMaterial,
  MeshPhysicalNodeMaterial,
  Object3D,
  SkinnedMesh,
  Vector3,
  Vector4,
  Color,
} from "three/webgpu";
import {
  materialColor,
  normalView,
  positionViewDirection,
  mix,
  positionGeometry,
  positionLocal,
  sin,
  smoothstep,
  uniform,
  uniformArray,
  vec3,
} from "three/tsl";
import type { Tresses } from "./tresses";

/** Taches visibles à la fois sur un personnage */
export const SPOTS = 8;
/** Rayon d'une tache (m) */
const RADIUS = 0.105;
/** Épaisseur de vêtement cherchée devant le point touché (m) */
const REACH = 0.25;
const NONE = 1e-4;
/** Aucun sol à cacher (unité du modèle) */
const BOTTOMLESS = -1e3;
/** Ce qui est coupé s'arrête un peu dans la dalle, sans scintiller avec elle (m) */
const INSIDE = 0.02;

/**
 * Le rouge qui marque l'endroit touché. Une tache est un point du modèle au repos :
 * elle suit donc le corps dans toutes ses animations.
 */
export class Stains {
  /** xyz : centre ; w : rayon, dans l'unité du modèle */
  readonly spots = Array.from(
    { length: SPOTS },
    () => new Vector4(0, 0, 0, NONE),
  );
  /** Ce qui reste du vêtement sous la tache, et la couleur ajoutée */
  private readonly keep = new Color();
  private readonly tint = new Color();
  /** Une lueur sur ses contours : le bonus en cours */
  readonly glow = new Color(0, 0, 0);
  /** Rien ne se dessine plus bas, dans l'unité du modèle */
  readonly ground = uniform(BOTTOMLESS);
  private next = 0;
  private readonly mesh: SkinnedMesh;
  private readonly local = new Vector3();
  private readonly vertex = new Vector3();
  private readonly ray = new Vector3();

  /** `hair` : ses cheveux bougent d'eux-mêmes */
  constructor(
    root: Object3D,
    private readonly hair: Tresses | null = null,
  ) {
    let found: SkinnedMesh | null = null;
    root.traverse((object) => {
      found ??= object instanceof SkinnedMesh ? object : null;
    });
    if (!found) {
      throw new Error("Aucun corps animé à tacher");
    }
    this.mesh = found;
    this.dye();
    this.mesh.material = this.paint(this.mesh.material as MeshPhysicalMaterial);
  }

  /**
   * `point` : l'endroit touché, dans le monde ; `aim` : le sens de la balle. La tache
   * va sur le premier vêtement traversé, et non sur la jambe cachée sous la robe.
   */
  add(point: Vector3, aim: Vector3): void {
    const { mesh, local, vertex, ray } = this;
    const { position } = mesh.geometry.attributes;
    const scale = this.scale();
    mesh.worldToLocal(local.copy(point));
    mesh.worldToLocal(ray.copy(point).add(aim)).sub(local).normalize();
    let near = 0;
    let least = Infinity;
    // (un sommet sur trois suffit, et coûte trois fois moins)
    for (let i = 0; i < position!.count; i += 3) {
      mesh.getVertexPosition(i, vertex).sub(local);
      const along = vertex.dot(ray);
      const aside = Math.sqrt(Math.max(0, vertex.lengthSq() - along * along));
      const early = along * scale < -REACH ? 10 : 0;
      const score = along + 2.5 * aside + early;
      if (score < least) {
        least = score;
        near = i;
      }
    }
    vertex.fromBufferAttribute(position!, near);
    const spot = this.spots[this.next]!;
    this.next = (this.next + 1) % SPOTS;
    const size = 0.85 + Math.random() * 0.4;
    spot.set(vertex.x, vertex.y, vertex.z, (RADIUS * size) / scale);
  }

  /** Une couleur de sang ; sans elle, un simple rouge */
  dye(color?: string): void {
    if (color) {
      this.keep.setScalar(0.12);
      this.tint.set(color);
    } else {
      this.keep.setRGB(0.75, 0.07, 0.05);
      this.tint.setRGB(0.2, 0, 0);
    }
  }

  /**
   * Il sort du sol, à cette hauteur (m) : ce qui est encore dessous s'y aplatit, sinon on le
   * verrait pendre au plafond de l'étage inférieur. `null` : il est sorti.
   */
  emerge(height: number | null): void {
    if (height === null) {
      this.ground.value = BOTTOMLESS;
      return;
    }
    const { mesh, local } = this;
    mesh.updateWorldMatrix(true, false);
    local.setFromMatrixPosition(mesh.matrixWorld).setY(height - INSIDE);
    this.ground.value = mesh.worldToLocal(local).y;
  }

  /** De 1, comme tout le monde, à 0, invisible */
  fade(opacity: number): void {
    const material = this.mesh.material as MeshPhysicalNodeMaterial;
    if (material.opacity !== opacity) {
      material.opacity = opacity;
      // (three ne le voit pas de lui-même)
      material.needsUpdate = material.transparent !== opacity < 1;
      material.transparent = opacity < 1;
    }
  }

  clear(): void {
    this.next = 0;
    this.spots.forEach((spot) => spot.set(0, 0, 0, NONE));
  }

  /** Mètres par unité du modèle, une fois porté par ses os */
  private scale(): number {
    const { bones, boneInverses } = this.mesh.skeleton;
    return (
      bones[0]!.matrixWorld.getMaxScaleOnAxis() *
      boneInverses[0]!.getMaxScaleOnAxis()
    );
  }

  private paint(from: MeshPhysicalMaterial): MeshPhysicalNodeMaterial {
    const material = new MeshPhysicalNodeMaterial();
    const { name, map, color, side, roughness, metalness, specularIntensity } =
      from;
    material.setValues({
      ...{ name, map, color, side, roughness, metalness, specularIntensity },
    });
    const spots = uniformArray<"vec4">(this.spots, "vec4");
    let clean = vec3(1).x;
    for (let i = 0; i < SPOTS; i++) {
      const spot = spots.element(i);
      const away = positionGeometry.sub(spot.xyz).div(spot.w);
      // (un bord irrégulier, plutôt qu'un rond parfait)
      const ragged = sin(away.x.mul(5).add(i))
        .mul(sin(away.y.mul(6)))
        .add(sin(away.z.mul(7).add(away.y.mul(3))))
        .mul(0.14);
      const red = smoothstep(1, 0.45, away.length().add(ragged));
      clean = clean.mul(red.oneMinus());
    }
    const base = materialColor;
    const red = base.mul(uniform(this.keep)).add(uniform(this.tint));
    material.colorNode = mix(base, red, clean.oneMinus().mul(0.9));
    const at = this.hair ? positionLocal.add(this.hair.sway) : positionLocal;
    material.positionNode = vec3(at.x, at.y.max(this.ground), at.z);
    const edge = normalView.dot(positionViewDirection).saturate().oneMinus();
    material.emissiveNode = uniform(this.glow).mul(
      edge.mul(edge).mul(edge).mul(0.9).add(0.03),
    );
    return material;
  }
}
