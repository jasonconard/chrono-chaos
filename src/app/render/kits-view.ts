import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  MeshLambertMaterial,
  Object3D,
  RingGeometry,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Kit, KitKind } from "../sim/kits";
import { disposeTree } from "./dispose";

const KINDS: readonly KitKind[] = ["health", "armor"];
const HEIGHT = 0.6;

/** Les soins et les armures : un seul dessin par sorte, quel que soit leur nombre */
export class KitsView {
  readonly root = new Group();
  private readonly meshes: readonly {
    readonly mesh: InstancedMesh;
    readonly kits: readonly Kit[];
  }[];
  private readonly pose = new Object3D();
  private time = 0;

  constructor(all: readonly Kit[]) {
    this.meshes = KINDS.map((kind) => {
      const kits = all.filter(({ gives }) => gives === kind);
      const mesh = new InstancedMesh(
        kind === "health" ? satchel() : breastplate(),
        new MeshLambertMaterial({ vertexColors: true, emissive: "#2c2622" }),
        Math.max(1, kits.length),
      );
      mesh.count = kits.length;
      mesh.visible = kits.length > 0;
      mesh.castShadow = true;
      // (dispersés dans toute l'arène)
      mesh.frustumCulled = false;
      this.root.add(mesh);
      return { mesh, kits };
    });
  }

  update(dt: number): void {
    this.time += dt;
    const { pose } = this;
    pose.rotation.y = this.time * 1.6;
    for (const { mesh, kits } of this.meshes) {
      kits.forEach(({ x, y, z, wait }, i) => {
        pose.position.set(x, y, z);
        pose.scale.setScalar(wait > 0 ? 0 : 1);
        pose.updateMatrix();
        mesh.setMatrixAt(i, pose.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose(): void {
    disposeTree(this.root);
  }
}

function paint<T extends BufferGeometry>(shape: T, color: string): T {
  const { r, g, b } = new Color(color);
  const { count } = shape.getAttribute("position");
  const all = Array.from({ length: count }, () => [r, g, b]).flat();
  shape.setAttribute("color", new Float32BufferAttribute(all, 3));
  return shape;
}

const slab = (
  color: string,
  [w, h, d]: readonly [number, number, number],
  [x, y, z]: readonly [number, number, number] = [0, 0, 0],
) => paint(new BoxGeometry(w, h, d).translate(x, HEIGHT + y, z), color);

const halo = (color: string) =>
  paint(
    new RingGeometry(0.34, 0.44, 24)
      .rotateX(-Math.PI / 2)
      .translate(0, 0.02, 0),
    color,
  );

/** Une mallette crème, une croix verte de chaque côté */
const satchel = () =>
  mergeGeometries([
    slab("#fff1d6", [0.56, 0.4, 0.22]),
    slab("#c9955a", [0.58, 0.05, 0.24], [0, 0.1, 0]),
    slab("#2f9e44", [0.1, 0.3, 0.27], [0, 0, 0]),
    slab("#2f9e44", [0.3, 0.1, 0.27], [0, 0, 0]),
    slab("#6a3a20", [0.2, 0.04, 0.05], [0, 0.27, 0]),
    slab("#6a3a20", [0.04, 0.08, 0.05], [-0.1, 0.23, 0]),
    slab("#6a3a20", [0.04, 0.08, 0.05], [0.1, 0.23, 0]),
    halo("#7ccf5a"),
  ]);

/** Un plastron d'acier, ceinture et rivets dorés */
const breastplate = () =>
  mergeGeometries([
    paint(
      new CylinderGeometry(0.3, 0.22, 0.42, 8)
        .scale(1, 1, 0.62)
        .translate(0, HEIGHT, 0),
      "#7f9bb8",
    ),
    paint(
      new CylinderGeometry(0.235, 0.235, 0.07, 8)
        .scale(1, 1, 0.68)
        .translate(0, HEIGHT - 0.19, 0),
      "#dda43a",
    ),
    slab("#5b7390", [0.14, 0.09, 0.26], [-0.2, 0.25, 0]),
    slab("#5b7390", [0.14, 0.09, 0.26], [0.2, 0.25, 0]),
    slab("#a9c0d8", [0.045, 0.34, 0.39], [0, 0.02, 0]),
    slab("#dda43a", [0.05, 0.05, 0.3], [-0.2, 0.25, 0]),
    slab("#dda43a", [0.05, 0.05, 0.3], [0.2, 0.25, 0]),
    halo("#8ec5ff"),
  ]);
