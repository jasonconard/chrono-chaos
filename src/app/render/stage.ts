import {
  Color,
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
} from "three/webgpu";
import type { Room } from "../sim/room";
import { narrow, verticalFov } from "./fov";
import { buildRoom } from "./room-view";

/** Le décor, ses lumières et l'œil du joueur */
export class Stage {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(65, 1, 0.02, 60);

  private keep = 1;

  constructor(room: Room) {
    this.scene.background = new Color("#1c1420");
    const sky = new HemisphereLight("#ffe9cf", "#6b5a66", 2);
    const sun = new DirectionalLight("#ffe0b0", 2.4);
    sun.position.set(-4, 12, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {
      left: -14,
      right: 14,
      top: 12,
      bottom: -12,
      near: 1,
      far: 28,
    });
    sun.shadow.normalBias = 0.03;
    this.scene.add(sky, sun, buildRoom(room.blocks));
    // (lacet, puis tangage : l'horizon reste droit)
    this.camera.rotation.order = "YXZ";
    // (l'arme est accrochée à la caméra)
    this.scene.add(this.camera);
  }

  look(
    x: number,
    y: number,
    z: number,
    yaw: number,
    pitch: number,
    roll = 0,
  ): void {
    this.camera.position.set(x, y, z);
    this.camera.rotation.set(pitch, yaw, roll);
  }

  /** `keep` : part de l'image gardée, pour viser (1 : tout) */
  zoom(keep: number): void {
    if (Math.abs(keep - this.keep) > 1e-4) {
      this.keep = keep;
      this.fit(this.camera.aspect);
    }
  }

  fit(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.fov = narrow(verticalFov(aspect), this.keep);
    this.camera.updateProjectionMatrix();
  }
}
