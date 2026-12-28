import { BoxGeometry, Mesh, PerspectiveCamera } from "three/webgpu";
import { SHADOW_LAYER, oneShadow } from "./shadow-only";

describe("oneShadow", () => {
  it("réunit les ombres de maillages, chacun à sa place", () => {
    const pair = [1, 5].map((x) => {
      const mesh = new Mesh(new BoxGeometry());
      mesh.position.x = x;
      mesh.castShadow = true;
      return mesh;
    });
    const { geometry, castShadow, layers } = oneShadow(pair);
    geometry.computeBoundingBox();
    expect(geometry.boundingBox!.min.x).toBe(0.5);
    expect(geometry.boundingBox!.max.x).toBe(5.5);
    expect(geometry.index!.count).toBe(72);
    expect(castShadow).toBe(true);
    expect(pair.some((mesh) => mesh.castShadow)).toBe(false);
    // (le joueur ne la voit pas)
    expect(layers.test(new PerspectiveCamera().layers)).toBe(false);
  });
});

it("ne prend pas la couche d'un œil du casque", () => {
  // (three montre la couche 1 à l'œil gauche, la 2 au droit)
  expect([0, 1, 2]).not.toContain(SHADOW_LAYER);
});
