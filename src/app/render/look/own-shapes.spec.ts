import {
  BufferAttribute,
  BufferGeometry,
  MeshBasicMaterial,
  SkinnedMesh,
} from "three/webgpu";
import { MOVES } from "./airs";
import { LiveFace } from "./live-face";
import { keepShapes } from "./own-shapes";

const shape = (value: number) =>
  new BufferAttribute(new Float32Array(3).fill(value), 3);

function kappa() {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", shape(0));
  geometry.morphAttributes.position = [shape(7)];
  const mesh = new SkinnedMesh(geometry, new MeshBasicMaterial());
  // (GLTFLoader ne met les noms que là)
  mesh.morphTargetDictionary = { Vide: 0 };
  return mesh;
}

describe("les formes que le modèle avait déjà", () => {
  it("restent, à la suite de celles du visage vivant", () => {
    const mesh = kappa();
    const restore = keepShapes(mesh);
    mesh.geometry.morphAttributes.position = MOVES.map(() => shape(1));
    restore();
    const { position } = mesh.geometry.morphAttributes;
    expect(position).toHaveLength(MOVES.length + 1);
    expect(position![0]!.getX(0)).toBe(1);
    expect(position![MOVES.length]!.getX(0)).toBe(7);
    expect(mesh.morphTargetDictionary!["Vide"]).toBe(MOVES.length);
  });

  it("ont une normale qui ne bouge pas, si le visage a les siennes", () => {
    const mesh = kappa();
    const restore = keepShapes(mesh);
    mesh.geometry.morphAttributes.position = MOVES.map(() => shape(1));
    mesh.geometry.morphAttributes.normal = MOVES.map(() => shape(1));
    restore();
    const { normal } = mesh.geometry.morphAttributes;
    expect(normal).toHaveLength(MOVES.length + 1);
    expect(normal![MOVES.length]!.getX(0)).toBe(0);
  });

  it("ne sont pas touchées par les airs du visage", () => {
    const shapes = new Array<number>(MOVES.length + 1).fill(0);
    shapes[MOVES.length] = 1;
    const calm = Object.fromEntries(
      ["lidL", "lidR", "squint", "browUp", "browTilt", "smileL", "smileR"]
        .concat(["jaw", "round", "teeth", "gaze"])
        .map((air) => [air, 0.5]),
    );
    new LiveFace(shapes, null).show(
      calm as unknown as Parameters<LiveFace["show"]>[0],
    );
    expect(shapes[MOVES.length]).toBe(1);
    expect(shapes[0]).toBe(0.5);
  });
});
