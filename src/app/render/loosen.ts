import { Float32BufferAttribute, Mesh, Vector3 } from "three/webgpu";

/** Le fichier range les positions sur 16 bits : en mètres, pour les faire bouger */
export function loosen(mesh: Mesh): Mesh {
  const from = mesh.geometry.getAttribute("position");
  const at = new Vector3();
  const flat: number[] = [];
  mesh.updateMatrixWorld();
  for (let i = 0; i < from.count; i++) {
    at.fromBufferAttribute(from, i).applyMatrix4(mesh.matrixWorld);
    flat.push(at.x, at.y, at.z);
  }
  mesh.geometry.setAttribute("position", new Float32BufferAttribute(flat, 3));
  mesh.geometry.computeBoundingSphere();
  mesh.position.set(0, 0, 0);
  mesh.quaternion.identity();
  mesh.scale.setScalar(1);
  return mesh;
}
