import { BufferAttribute, type SkinnedMesh } from "three/webgpu";

/**
 * Le visage vivant remplace les formes de la géométrie : celles que le modèle avait déjà
 * (coupelle vide, gueule ouverte, yeux du front) sont mises de côté, puis rangées à la suite.
 */
export function keepShapes(mesh: SkinnedMesh): () => void {
  const { geometry } = mesh;
  const own = geometry.morphAttributes.position ?? [];
  const names = Object.entries(mesh.morphTargetDictionary ?? {});
  return () => {
    const { position = [], normal } = geometry.morphAttributes;
    const from = position.length;
    if (own.length > 0) {
      geometry.morphAttributes.position = [...position, ...own];
      if (normal) {
        const still = new Float32Array(
          geometry.attributes["position"]!.count * 3,
        );
        const calm = own.map(() => new BufferAttribute(still, 3));
        geometry.morphAttributes.normal = [...normal, ...calm];
      }
    }
    mesh.updateMorphTargets();
    for (const [name, at] of names) {
      mesh.morphTargetDictionary![name] = from + at;
    }
  };
}
