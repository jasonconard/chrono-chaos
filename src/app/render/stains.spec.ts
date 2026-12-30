import {
  Bone,
  BoxGeometry,
  Float32BufferAttribute,
  MeshStandardMaterial,
  Skeleton,
  SkinnedMesh,
  Uint16BufferAttribute,
  Vector3,
} from "three/webgpu";
import { SPOTS, Stains } from "./stains";

/** Un cube de 2 m accroché à un seul os */
const cube = () => {
  const geometry = new BoxGeometry(2, 2, 2);
  const { count } = geometry.getAttribute("position");
  const joints = Array.from({ length: count * 4 }, () => 0);
  const weights = joints.map((_, i) => (i % 4 === 0 ? 1 : 0));
  geometry.setAttribute("skinIndex", new Uint16BufferAttribute(joints, 4));
  geometry.setAttribute("skinWeight", new Float32BufferAttribute(weights, 4));
  const mesh = new SkinnedMesh(geometry, new MeshStandardMaterial());
  const bone = new Bone();
  mesh.add(bone);
  mesh.updateMatrixWorld(true);
  mesh.bind(new Skeleton([bone]));
  return { mesh, bone };
};

describe("taches", () => {
  it("se posent sur le point touché du modèle au repos, même s'il a bougé", () => {
    const { mesh, bone } = cube();
    const stains = new Stains(mesh);
    bone.position.set(5, 0, 0);
    mesh.updateMatrixWorld(true);
    stains.add(new Vector3(6.1, 1.1, 1.1), new Vector3(0, 0, -1));
    const [spot] = stains.spots;
    expect(spot).toMatchObject({ x: 1, y: 1, z: 1 });
    expect(spot!.w).toBeGreaterThan(0.05);
  });

  it("vont sur la face tournée vers le tireur", () => {
    const { mesh } = cube();
    const stains = new Stains(mesh);
    // Le point donné est à l'intérieur, plus près de la face du fond
    const inside = new Vector3(1, 1, 0.8);
    stains.add(inside, new Vector3(0, 0, -1));
    expect(stains.spots[0]!.z).toBe(1);
  });

  it("rien n'est dessiné sous le sol d'où il sort, à la taille du personnage près", () => {
    const { mesh } = cube();
    const stains = new Stains(mesh);
    expect(stains.ground.value).toBeLessThan(-100);
    mesh.position.set(3, 2, 1);
    mesh.scale.setScalar(2);
    stains.emerge(4);
    // (un peu dans la dalle, pour ne pas scintiller avec elle)
    expect(stains.ground.value).toBeCloseTo(1 - 0.02 / 2);
    stains.emerge(null);
    expect(stains.ground.value).toBeLessThan(-100);
  });

  it("remplacent les plus anciennes, puis s'effacent", () => {
    const { mesh } = cube();
    const stains = new Stains(mesh);
    const ahead = new Vector3(0, 0, -1);
    for (let i = 0; i <= SPOTS; i++) {
      stains.add(new Vector3(i === SPOTS ? -1 : 1, 1, 1), ahead);
    }
    expect(stains.spots[0]!.x).toBe(-1);
    stains.clear();
    expect(stains.spots.every((spot) => spot.w < 0.001)).toBe(true);
  });

  it("rendent transparent, puis comme avant", () => {
    const { mesh } = cube();
    const stains = new Stains(mesh);
    const { material } = mesh as unknown as { material: MeshStandardMaterial };
    const { version } = material;
    stains.fade(0.1);
    expect(material).toMatchObject({ opacity: 0.1, transparent: true });
    expect(material.version).toBeGreaterThan(version);
    stains.fade(1);
    expect(material).toMatchObject({ opacity: 1, transparent: false });
  });
});
