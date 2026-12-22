import { Material, Mesh, Object3D, Texture } from "three/webgpu";

/** Libère tout ce qu'une branche de la scène garde sur le GPU */
export function disposeTree(root: Object3D): void {
  const seen = new Set<{ dispose(): void }>();
  root.traverse((object) => {
    const mesh = object as Partial<Mesh>;
    if (mesh.geometry) {
      seen.add(mesh.geometry);
    }
    for (const material of [mesh.material ?? []].flat() as Material[]) {
      seen.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof Texture) {
          seen.add(value);
        }
      }
    }
  });
  seen.forEach((resource) => resource.dispose());
  root.removeFromParent();
}
