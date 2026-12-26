import {
  type BufferGeometry,
  Color,
  InstancedMesh,
  type Material,
  Matrix4,
  Object3D,
} from "three/webgpu";

const NOWHERE = new Matrix4().makeScale(0, 0, 0);
const WHITE = new Color(1, 1, 1);

/** Des copies réutilisées d'une même petite forme, d'un seul dessin, cachées au départ */
export class Pool {
  readonly mesh: InstancedMesh;
  /** À régler, puis `put` */
  readonly pose = new Object3D();
  private ready = false;

  constructor(geometry: BufferGeometry, material: Material, count: number) {
    this.mesh = new InstancedMesh(geometry, material, count);
    // (dispersées dans toute la carte)
    this.mesh.frustumCulled = false;
    for (let i = 0; i < count; i++) {
      this.mesh.setMatrixAt(i, NOWHERE);
      this.mesh.setColorAt(i, WHITE);
    }
  }

  /** La copie `i`, là où `pose` a été réglé */
  put(i: number): void {
    this.pose.updateMatrix();
    this.mesh.setMatrixAt(i, this.pose.matrix);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  hide(i: number): void {
    this.mesh.setMatrixAt(i, NOWHERE);
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  tint(i: number, color: Color): void {
    this.mesh.setColorAt(i, color);
    this.mesh.instanceColor!.needsUpdate = true;
  }

  /** Dessinée ou non ; toujours la première fois, pour que son programme soit prêt */
  show(on: boolean): void {
    this.mesh.visible = on || !this.ready;
    this.ready = true;
  }
}
