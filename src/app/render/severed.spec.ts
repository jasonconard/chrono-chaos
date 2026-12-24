import {
  Bone,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  MeshBasicMaterial,
  Skeleton,
  SkinnedMesh,
  Uint16BufferAttribute,
  Vector3,
} from "three/webgpu";
import { sever } from "./severed";

/** Un bonhomme de trois triangles : le ventre, le cou (à cheval), la tête */
function dummy(extra: Record<string, unknown> = {}) {
  const neck = new Bone();
  const head = new Bone();
  neck.name = "neck";
  head.name = "head";
  neck.position.y = 1.5;
  head.position.y = 0.1;
  neck.add(head);
  const geometry = new BufferGeometry();
  const at = [
    ...[0, 1.7, 0, 0.1, 1.7, 0, 0, 1.8, 0.1],
    ...[0, 1, 0, 0.1, 1, 0, 0, 1.1, 0],
    ...[0.05, 1.55, 0, -0.05, 1.55, 0, 0, 1.65, 0.05],
  ];
  geometry.setAttribute("position", new Float32BufferAttribute(at, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(at, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(Array(18).fill(0), 2));
  const joint = [1, 1, 1, 0, 0, 0, 0, 0, 1];
  geometry.setAttribute(
    "skinIndex",
    new Uint16BufferAttribute(
      joint.flatMap((j) => [j, 0, 0, 0]),
      4,
    ),
  );
  geometry.setAttribute(
    "skinWeight",
    new Float32BufferAttribute(
      joint.flatMap(() => [1, 0, 0, 0]),
      4,
    ),
  );
  geometry.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  Object.assign(geometry.userData, extra);
  const mesh = new SkinnedMesh(geometry, new MeshBasicMaterial());
  const root = new Group();
  root.add(neck, mesh);
  root.updateMatrixWorld(true);
  mesh.bind(new Skeleton([neck, head]));
  return { root, mesh, head };
}

/** Ce qui se dessine encore, triangle par triangle */
const drawn = ({ geometry }: SkinnedMesh) => {
  const { start, count } = geometry.drawRange;
  const index = [...geometry.index!.array];
  return index.slice(start, Math.min(index.length, start + count));
};

describe("la tête qui se détache", () => {
  it("emporte ses triangles, et laisse le cou au corps", () => {
    const { root, mesh } = dummy();
    const parts = sever(root)!;
    expect(drawn(mesh)).toHaveLength(9);
    parts.show(false);
    expect(drawn(mesh)).toEqual([3, 4, 5, 6, 7, 8]);
    expect(parts.stump.visible).toBe(true);
    parts.show(true);
    expect(drawn(mesh)).toHaveLength(9);
    expect(parts.stump.visible).toBe(false);
  });

  it("garde sa place : le morceau détaché se pose là où elle était", () => {
    const { root, head } = dummy();
    root.position.set(3, 0, 2);
    root.updateMatrixWorld(true);
    const { head: piece } = sever(root)!;
    expect(piece.geometry.index!.count).toBe(3);
    const where = new Vector3()
      .fromBufferAttribute(piece.geometry.attributes["position"]!, 0)
      .add(piece.userData["centre"] as Vector3)
      .applyMatrix4(head.matrixWorld);
    expect(where.toArray().map((v) => +v.toFixed(3))).toEqual([3, 1.7, 2]);
  });

  it("emporte aussi les cheveux longs d'un personnage créé, marqués à l'assemblage", () => {
    const { root, mesh } = dummy({ crown: [[3, 3]] });
    sever(root)!.show(false);
    expect(drawn(mesh)).toEqual([6, 7, 8]);
  });

  it("ne touche pas au personnage d'à côté, qui partage son maillage", () => {
    const { root, mesh } = dummy();
    const twin = mesh.clone();
    sever(root)!.show(false);
    expect(drawn(twin)).toHaveLength(9);
  });
});
