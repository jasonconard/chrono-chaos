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

/** Par arme : le modèle, et sa taille pour se voir de loin */
const LOOKS = {
  revolver: { url: "assets/props/pistol.glb", scale: 1.7 },
  pair: { url: "assets/props/pistol.glb", scale: 1.7 },
  bow: { url: "assets/props/bow.glb", scale: 1 },
  sling: { url: "assets/props/sling.glb", scale: 1.5 },
} as const;
const HEIGHT = 0.75;

/** Les armes à ramasser : elles tournent au-dessus d'un anneau doré */
export class PickupsView {
  readonly root = new Group();
  private readonly guns: Object3D[];
  private time = 0;

  private constructor(
    models: readonly Object3D[],
    private readonly pickups: readonly Pickup[],
  ) {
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
    this.guns = pickups.map(({ x, y, z, gives }, i) => {
      const place = new Group();
      const gun = models[i]!;
      gun.traverse((object) => {
        object.castShadow = object instanceof Mesh;
      });
      const mark = ring.clone();
      gun.scale.setScalar(LOOKS[gives.id].scale);
      mark.position.y = 0.02;
      place.position.set(x, y, z);
      place.add(gun, mark);
      this.root.add(place);
      return gun;
    });
  }

  static async load(pickups: readonly Pickup[]): Promise<PickupsView> {
    const urls = pickups.map(({ gives }) => LOOKS[gives.id].url);
    const kinds = [...new Set(urls)];
    const models = await Promise.all(
      kinds.map((url) => new GLTFLoader().loadAsync(url)),
    );
    return new PickupsView(
      urls.map((url) => models[kinds.indexOf(url)]!.scene.clone()),
      pickups,
    );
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
