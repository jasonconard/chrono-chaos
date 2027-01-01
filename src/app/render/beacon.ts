import {
  BufferGeometry,
  Color,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
  PerspectiveCamera,
  Shape,
  ShapeGeometry,
  Vector3,
} from "three/webgpu";
import { eyeIn } from "./eye-in";

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Jusqu'où va un repère hors champ, en parts de demi-image : ni sur le score, ni sous les boutons */
const EDGE = { x: 0.66, y: 0.52 };
/** Devant l'œil, pour celui du bord (m) */
const NEAR = 1;
/** Il grossit avec la distance, pour rester lisible au loin */
const GROW = 0.055;
const HIDDEN = new Matrix4().makeScale(0, 0, 0);

/**
 * Où ranger au bord de l'image ce qui n'est pas dedans ; nul s'il s'y voit. `at` est vu de la
 * caméra (elle regarde vers -z), `half` la tangente de ses demi-angles. `turn` : vers où
 * pointer (rad, 0 à droite).
 */
export function edgeOf(
  at: Point,
  half: { readonly x: number; readonly y: number },
): { x: number; y: number; turn: number } | null {
  const ahead = -at.z;
  let [x, y] = [at.x / half.x, at.y / half.y];
  if (ahead > 0.1) {
    x /= ahead * EDGE.x;
    y /= ahead * EDGE.y;
    if (Math.hypot(x, y) <= 1) {
      return null;
    }
  } else {
    // (derrière : à droite ou à gauche, c'est par là qu'il faut tourner)
    const gap = Math.max(Math.abs(x), ahead * -0.6, 0.1);
    x = x < 0 ? -gap : gap;
    y = Math.max(-0.4 * gap, Math.min(0.4 * gap, y));
  }
  const turn = Math.atan2(y, x);
  return { x: Math.cos(turn) * EDGE.x, y: Math.sin(turn) * EDGE.y, turn };
}

/** Des repères visibles à travers les murs, qui restent au bord quand on regarde ailleurs */
export class Beacons {
  readonly root = new Object3D();
  private readonly icons: InstancedMesh;
  private readonly arrows: InstancedMesh;
  private readonly dummy = new Object3D();
  private readonly spot = new Vector3();
  /** Ceux qui se voient ; aucun : aucun appel de dessin */
  private readonly lit = new Map<InstancedMesh, Set<number>>();
  private camera = new PerspectiveCamera();

  constructor(icon: Shape, count: number) {
    this.icons = signs(new ShapeGeometry(icon), count);
    this.arrows = signs(new ShapeGeometry(arrow()), count);
    this.root.add(this.icons, this.arrows);
    for (const mesh of [this.icons, this.arrows]) {
      mesh.visible = false;
      this.lit.set(mesh, new Set());
    }
  }

  /** Avant les `set` de cette image */
  look(camera: PerspectiveCamera): void {
    this.camera = camera;
    camera.updateMatrixWorld();
  }

  /**
   * `plain` : plus près, on voit la chose elle-même (m). `pointed` : la flèche seule, vers le
   * bas, pour un lieu où aller
   */
  set(
    index: number,
    at: Point | null,
    color: Color,
    { plain = 0, pointed = false } = {},
  ): void {
    const { spot, dummy, camera } = this;
    this.clear(this.icons, index);
    this.clear(this.arrows, index);
    if (!at) {
      return;
    }
    spot.set(at.x, at.y, at.z);
    const far = spot.distanceTo(eyeIn(camera));
    spot.applyMatrix4(camera.matrixWorldInverse);
    const tall = Math.tan((camera.fov * Math.PI) / 360);
    const wide = tall * camera.aspect;
    // (tout près et devant, inutile de le montrer du doigt)
    const seen = -spot.z > Math.hypot(spot.x, spot.y) * 0.8;
    if (far < plain && seen) {
      return;
    }
    const edge = edgeOf(spot, { x: wide, y: tall });
    camera.getWorldQuaternion(dummy.quaternion);
    if (edge) {
      const size = GROW * tall * 2.1;
      const put = (mesh: InstancedMesh, out: number, turn: number) => {
        dummy.position
          .set(
            edge.x * wide + Math.cos(edge.turn) * out,
            edge.y * tall + Math.sin(edge.turn) * out,
            -NEAR,
          )
          .applyMatrix4(camera.matrixWorld);
        camera.getWorldQuaternion(dummy.quaternion);
        dummy.rotateZ(turn);
        dummy.scale.setScalar(size);
        this.place(mesh, index, color);
      };
      if (!pointed) {
        put(this.icons, 0, 0);
      }
      put(this.arrows, pointed ? 0 : size * 0.95, edge.turn + Math.PI / 2);
    } else {
      dummy.position.set(at.x, at.y, at.z);
      dummy.scale.setScalar(Math.max(0.6, far * GROW));
      this.place(pointed ? this.arrows : this.icons, index, color);
    }
  }

  private place(mesh: InstancedMesh, index: number, color: Color): void {
    this.dummy.updateMatrix();
    mesh.setMatrixAt(index, this.dummy.matrix);
    mesh.setColorAt(index, color);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
    this.lit.get(mesh)!.add(index);
    mesh.visible = true;
  }

  private clear(mesh: InstancedMesh, index: number): void {
    const lit = this.lit.get(mesh)!;
    if (lit.delete(index)) {
      mesh.setMatrixAt(index, HIDDEN);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.visible = lit.size > 0;
    }
  }
}

function signs(shape: BufferGeometry, count: number): InstancedMesh {
  const mesh = new InstancedMesh(
    shape,
    new MeshBasicMaterial({
      ...{ color: "#fff", depthTest: false, depthWrite: false },
      ...{ transparent: true, fog: false },
    }),
    count,
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  const white = new Color("#fff");
  for (let i = 0; i < count; i++) {
    mesh.setMatrixAt(i, HIDDEN);
    mesh.setColorAt(i, white);
  }
  return mesh;
}

/** Une pointe vers le bas */
function arrow(): Shape {
  const shape = new Shape();
  shape.moveTo(-0.42, 0.3);
  shape.lineTo(0, 0.08);
  shape.lineTo(0.42, 0.3);
  shape.lineTo(0, -0.38);
  shape.closePath();
  return shape;
}
