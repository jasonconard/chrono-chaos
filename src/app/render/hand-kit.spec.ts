import {
  BoxGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Vector3,
} from "three/webgpu";
import { HandKit, dyeHand, graft } from "./hand-kit";
import { HANDS } from "./hand-styles";

const box = (region: number) => {
  const geometry = new BoxGeometry(0.1, 0.1, 0.1);
  const { count } = geometry.getAttribute("position");
  const color = Array.from({ length: count * 4 }, () => region / 4);
  return geometry.setAttribute("color", new Float32BufferAttribute(color, 4));
};
const shop = () => {
  const scene = new Group();
  const add = (name: string, region: number, x = 0) => {
    const mesh = new Mesh(box(region), new MeshBasicMaterial());
    mesh.name = name;
    mesh.position.x = x;
    scene.add(mesh);
  };
  for (const kind of ["gant", "robot"]) {
    add(`${kind}_Grip`, 0);
    add(`${kind}_Fore`, 0);
    add(`${kind}_Index`, 0, 1);
  }
  ["manche_nu", "manche_gantelet", "manche_meca"].forEach((n) => add(n, 2));
  for (const name of ["Grip_wrist", "Fore_wrist"]) {
    const wrist = new Object3D();
    wrist.name = name;
    wrist.position.x = 5;
    scene.add(wrist);
  }
  return new HandKit(scene, HANDS.ophelia);
};
const reach = (mesh: Mesh) => {
  mesh.geometry.computeBoundingBox();
  return mesh.geometry.boundingBox!.max.x;
};

describe("mains à la première personne", () => {
  it("chaque région prend sa couleur, compensée du gris du modèle", () => {
    const at = (region: number) =>
      dyeHand(box(region), {
        ...HANDS.cowboy,
        ...{ hand: "#bababa", trim: "#000000" },
      })
        .getAttribute("color")
        .getX(0);
    expect(at(0)).toBeCloseTo(1);
    expect(at(3)).toBe(0);
  });

  it("la main, sa manche et l'index ne font qu'un dessin", () => {
    const mesh = shop().make("Grip", "R");
    expect(mesh.geometry.getAttribute("position").count).toBe(72);
    // (la manche est posée au poignet)
    expect(reach(mesh)).toBeCloseTo(5.05);
  });

  it("l'index se sépare, centré sur sa jointure", () => {
    const kit = shop();
    const { count } = kit.make("Grip", "R", false).geometry.attributes[
      "position"
    ]!;
    expect(count).toBe(48);
    expect(reach(kit.finger("R"))).toBeCloseTo(0.05);
  });

  it("la main gauche peut être différente", () => {
    const red = (side: "R" | "L") =>
      shop().make("Fore", side).geometry.getAttribute("color").getX(0);
    expect(red("L")).not.toBeCloseTo(red("R"));
  });

  it("se redresse sur l'os d'une arme animée", () => {
    const [model, bone] = [new Group(), new Group()];
    bone.name = "weapon";
    bone.rotation.x = -Math.PI / 2;
    model.add(bone);
    const hand = new Mesh();
    graft(model, "weapon", hand);
    model.updateMatrixWorld(true);
    const up = hand.localToWorld(new Vector3(0, 1, 0));
    expect(up.y).toBeCloseTo(1);
    expect(() => graft(model, "absent", hand)).toThrow();
  });
});
