import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Scene,
  Vector3,
} from "three/webgpu";
import { Racks } from "./racks";

/** `rest` : une forme de plus, comme la corde d'un arc */
function setup(rest = false) {
  const racks = new Racks(() => {
    const box = new BoxGeometry();
    if (rest) {
      box.morphAttributes["position"] = [box.getAttribute("position").clone()];
      box.morphTargetsRelative = true;
    }
    return new Mesh(box, new MeshBasicMaterial());
  });
  const scene = new Scene();
  scene.add(racks.root);
  const mesh = () => racks.root.children[0] as InstancedMesh;
  const xs = () =>
    Array.from({ length: mesh().count }, (_, i) => {
      const matrix = new Matrix4();
      mesh().getMatrixAt(i, matrix);
      return new Vector3().setFromMatrixPosition(matrix).x;
    });
  const hang = (x: number) => {
    const hook = racks.make("axe");
    const hand = new Group();
    hand.position.x = x;
    hand.add(hook);
    scene.add(hand);
    return { hook, hand };
  };
  return { racks, scene, mesh, xs, hang };
}

describe("Racks", () => {
  it("dessine d'un coup toutes les copies d'un modèle, là où elles sont", () => {
    const { racks, scene, xs, hang } = setup();
    hang(1);
    const { hand } = hang(2);
    hand.position.x = 5;
    scene.updateMatrixWorld();
    expect(racks.root.children).toHaveLength(1);
    expect(xs()).toEqual([1, 5]);
  });

  it("oublie celles qui sont cachées, décrochées ou jetées", () => {
    const { racks, scene, xs, hang } = setup();
    hang(1).hand.visible = false;
    hang(2).hook.visible = false;
    hang(3).hand.removeFromParent();
    racks.drop(hang(4).hook);
    hang(5);
    scene.updateMatrixWorld();
    expect(xs()).toEqual([5]);
  });

  it("ne garde dans l'ombre que celles qui en ont une", () => {
    const { scene, mesh, xs, hang } = setup();
    hang(1).hook.castShadow = false;
    hang(2);
    scene.updateMatrixWorld();
    const moments = mesh() as unknown as {
      onBeforeShadow(): void;
      onAfterShadow(): void;
    };
    moments.onBeforeShadow();
    expect(xs()).toEqual([2]);
    moments.onAfterShadow();
    expect(xs()).toEqual([2, 1]);
  });

  it("tend chaque corde à part", () => {
    const { scene, mesh, hang } = setup(true);
    hang(1).hook.morphTargetInfluences![0] = 1;
    hang(2).hook.morphTargetInfluences![0] = 0.25;
    scene.updateMatrixWorld();
    const { image } = mesh().morphTexture!;
    // (par copie : la forme d'origine, puis la forme ajoutée)
    expect(Array.from(image.data!).slice(0, 4)).toEqual([1, 1, 1, 0.25]);
  });
});
