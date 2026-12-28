import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from "three/webgpu";

/**
 * Ce que seul le soleil voit : la caméra du joueur ne regarde pas cette couche. Ni 1 ni 2 :
 * dans un casque, three les montre à l'œil gauche et au droit.
 */
export const SHADOW_LAYER = 3;

/** Une forme qui fait de l'ombre et ne se dessine pas ; elle appartient désormais au maillage */
export function shadowOnly(geometry: BufferGeometry): Mesh {
  const mesh = new Mesh(geometry, new MeshBasicMaterial());
  mesh.castShadow = true;
  mesh.layers.set(SHADOW_LAYER);
  return mesh;
}

/**
 * L'ombre de plusieurs maillages immobiles, d'un seul dessin : eux n'en font plus. Le
 * soleil les voit tous, tout le temps : les garder séparés ne servirait qu'à la vue.
 */
export function oneShadow(meshes: readonly Mesh[]): Mesh {
  const counts = meshes.map(({ geometry }) => geometry.index!.count);
  const sizes = meshes.map(({ geometry }) => geometry.attributes["position"]!);
  const total = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
  const places = new Float32Array(3 * total(sizes.map(({ count }) => count)));
  const index = new Uint32Array(total(counts));
  const at = new Vector3();
  let [vertex, corner] = [0, 0];
  for (const mesh of meshes) {
    const { index: from, attributes } = mesh.geometry;
    const position = attributes["position"]!;
    mesh.updateMatrixWorld();
    for (let i = 0; i < from!.count; i++) {
      index[corner++] = vertex + from!.getX(i);
    }
    for (let i = 0; i < position.count; i++) {
      // (le fichier peut ranger les positions sur 16 bits, dans une boîte)
      at.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      at.toArray(places, 3 * vertex++);
    }
    mesh.castShadow = false;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(places, 3));
  geometry.setIndex(new BufferAttribute(index, 1));
  return shadowOnly(geometry);
}
