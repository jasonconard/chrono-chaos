import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  Scene,
  Texture,
} from "three/webgpu";
import { discard, disposeTree } from "./dispose";

it("libère une seule fois chaque ressource, même partagée", () => {
  const geometry = new BoxGeometry();
  const map = new Texture();
  const material = new MeshLambertMaterial({ map });
  const freed = [geometry, map, material].map((r) => vi.spyOn(r, "dispose"));
  const scene = new Scene();
  const group = new Group();
  group.add(new Mesh(geometry, material), new Mesh(geometry, material));
  scene.add(group);

  disposeTree(group);

  freed.forEach((spy) => expect(spy).toHaveBeenCalledTimes(1));
  expect(scene.children).toHaveLength(0);
});

it("libère la place de chaque copie d'un maillage instancié", () => {
  const mesh = new InstancedMesh(
    new BoxGeometry(),
    new MeshLambertMaterial(),
    3,
  );
  const freed = vi.spyOn(mesh, "dispose");
  disposeTree(mesh);
  expect(freed).toHaveBeenCalledTimes(1);
});

it("retire un maillage sans toucher à sa matière partagée", () => {
  const [geometry, material] = [new BoxGeometry(), new MeshLambertMaterial()];
  const mesh = new Mesh(geometry, material);
  const scene = new Scene().add(mesh);
  const freed = [geometry, material].map((r) => vi.spyOn(r, "dispose"));
  const told = vi.fn();
  // (three l'écoute pour libérer les tampons de cet objet)
  (mesh as unknown as Scene["children"][number]).addEventListener(
    "dispose" as "added",
    told,
  );

  discard(mesh);

  expect(freed.map((spy) => spy.mock.calls.length)).toEqual([1, 0]);
  expect(told).toHaveBeenCalledTimes(1);
  expect(scene.children).toHaveLength(0);
});
