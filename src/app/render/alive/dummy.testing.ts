import {
  Bone,
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  MeshBasicMaterial,
  Skeleton,
  SkinnedMesh,
  Uint16BufferAttribute,
} from "three/webgpu";

type Spot = readonly [
  name: string,
  parent: number,
  x: number,
  y: number,
  z: number,
];

/** Les mêmes os que la troupe, sans leur orientation de repos */
const SPOTS: readonly Spot[] = [
  ["root", -1, 0, 0, 0],
  ["hips", 0, 0, 0.96, 0],
  ["spine", 1, 0, 1.08, 0],
  ["chest", 2, 0, 1.27, 0],
  ["neck", 3, 0, 1.53, 0],
  ["head", 4, 0, 1.62, 0],
  ...[1, -1].flatMap((way): Spot[] => {
    const side = way > 0 ? "L" : "R";
    const at = way > 0 ? 6 : 13;
    return [
      [`clavicle${side}`, 3, 0.03 * way, 1.47, 0],
      [`upper_arm${side}`, at, 0.17 * way, 1.45, 0],
      [`forearm${side}`, at + 1, 0.365 * way, 1.255, 0],
      [`hand${side}`, at + 2, 0.545 * way, 1.075, 0],
      [`thigh${side}`, 1, 0.1 * way, 0.95, 0],
      [`shin${side}`, at + 4, 0.105 * way, 0.53, 0.016],
      [`foot${side}`, at + 5, 0.11 * way, 0.13, 0],
    ];
  }),
];

/** Un tonneau pour tronc, large de `belly`, agrandi de `size` */
export function dummy(belly = 0.15, size = 1): Group {
  const bones = SPOTS.map(([name]) => Object.assign(new Bone(), { name }));
  for (const [i, [, parent, x, y, z]] of SPOTS.entries()) {
    const from = SPOTS[parent];
    bones[i]!.position.set(
      x - (from?.[2] ?? 0),
      y - (from?.[3] ?? 0),
      z - (from?.[4] ?? 0),
    );
    if (from) {
      bones[parent]!.add(bones[i]!);
    }
  }
  const rig = new Group();
  rig.scale.setScalar(size);
  rig.add(bones[0]!);
  rig.updateMatrixWorld(true);
  const geometry: BufferGeometry = new CylinderGeometry(belly, belly, 1, 24, 8)
    .translate(0, 1, 0)
    .scale(size, size, size);
  const count = geometry.attributes["position"]!.count;
  const weights = Array.from({ length: count }, () => [1, 0, 0, 0]).flat();
  const indices = Array.from({ length: count }, () => [2, 0, 0, 0]).flat();
  geometry.setAttribute("skinIndex", new Uint16BufferAttribute(indices, 4));
  geometry.setAttribute("skinWeight", new Float32BufferAttribute(weights, 4));
  const mesh = new SkinnedMesh(geometry, new MeshBasicMaterial());
  rig.add(mesh);
  mesh.bind(new Skeleton(bones), mesh.matrixWorld.identity());
  return new Group().add(rig);
}
