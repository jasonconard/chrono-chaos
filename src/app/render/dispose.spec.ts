import {
  BoxGeometry,
  Group,
  Mesh,
  MeshLambertMaterial,
  Scene,
  Texture,
} from "three/webgpu";
import { disposeTree } from "./dispose";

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
