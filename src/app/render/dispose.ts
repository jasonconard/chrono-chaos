import {
  type EventDispatcher,
  InstancedMesh,
  Material,
  Mesh,
  Object3D,
  SkinnedMesh,
  Texture,
} from "three/webgpu";

/**
 * Libère un maillage remplacé en cours de route, pas sa matière. Prévenir de l'objet
 * aussi : sans cela, three garde ses petits tampons jusqu'à la fin de la page.
 */
export function discard(mesh: Mesh): void {
  mesh.removeFromParent();
  mesh.geometry.dispose();
  forget(mesh);
}

/** Prévient three que cet objet ne servira plus ; sa géométrie et sa matière restent */
export function forget(mesh: Mesh): void {
  const object: EventDispatcher<{ dispose: object }> = mesh as never;
  object.dispatchEvent({ type: "dispose" });
}

/** Libère tout ce qu'une branche de la scène garde sur le GPU */
export function disposeTree(root: Object3D): void {
  const seen = new Set<{ dispose(): void }>();
  root.traverse((object) => {
    const mesh = object as Partial<Mesh>;
    if (mesh.geometry) {
      seen.add(mesh.geometry);
    }
    // (la place de chaque copie, et sa forme)
    if (object instanceof InstancedMesh) {
      seen.add(object);
    }
    // (la texture des os d'un personnage)
    const { skeleton } = mesh as Partial<SkinnedMesh>;
    if (skeleton) {
      seen.add(skeleton);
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
