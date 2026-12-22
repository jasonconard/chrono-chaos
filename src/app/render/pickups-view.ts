import {
  AdditiveBlending,
  Group,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  RingGeometry,
} from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Pickup } from "../sim/pickups";
import { disposeTree } from "./dispose";

/** Agrandi, pour se voir de loin */
const SCALE = 1.7;
const HEIGHT = 0.75;

/** Les revolvers à ramasser : ils tournent au-dessus d'un anneau doré */
export class PickupsView {
  readonly root = new Group();
  private readonly guns: Object3D[];
  private time = 0;

  private constructor(
    model: Object3D,
    private readonly pickups: readonly Pickup[],
  ) {
    model.traverse((object) => {
      object.castShadow = object instanceof Mesh;
    });
    const ring = new Mesh(
      new RingGeometry(0.34, 0.44, 24).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({
        color: "#ffce7a",
        blending: AdditiveBlending,
        depthWrite: false,
        transparent: true,
        opacity: 0.7,
      }),
    );
    this.guns = pickups.map(({ x, y, z }) => {
      const place = new Group();
      const gun = model.clone();
      const mark = ring.clone();
      gun.scale.setScalar(SCALE);
      mark.position.y = 0.02;
      place.position.set(x, y, z);
      place.add(gun, mark);
      this.root.add(place);
      return gun;
    });
  }

  static async load(
    url: string,
    pickups: readonly Pickup[],
  ): Promise<PickupsView> {
    const { scene } = await new GLTFLoader().loadAsync(url);
    return new PickupsView(scene, pickups);
  }

  update(dt: number): void {
    this.time += dt;
    this.guns.forEach((gun, i) => {
      gun.parent!.visible = this.pickups[i]!.wait === 0;
      gun.rotation.y = this.time * 2;
      gun.position.y = HEIGHT + Math.sin(this.time * 2.6 + i) * 0.06;
    });
  }

  dispose(): void {
    disposeTree(this.root);
  }
}
