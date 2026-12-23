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

interface Mood {
  readonly background: string;
  readonly sky: readonly [above: string, below: string, strength: number];
  readonly sun: readonly [color: string, strength: number];
  /** D'où vient le soleil, depuis le centre */
  readonly from: readonly [x: number, y: number, z: number];
}

const MOODS: Record<Room["id"], Mood> = {
  hall: {
    background: "#1c1420",
    sky: ["#ffe9cf", "#6b5a66", 2],
    sun: ["#ffe0b0", 2.4],
    from: [-4, 12, 6],
  },
  // Fin d'après-midi
  town: {
    background: "#f3c48a",
    sky: ["#ffe3c2", "#a8765a", 1.9],
    sun: ["#ffd699", 2.9],
    from: [-9, 14, 8],
  },
};

/** Le décor, ses lumières et l'œil du joueur */
export class Stage {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(65, 1, 0.02, 60);

  private keep = 1;

  constructor(room: Room) {
    const mood = MOODS[room.id];
    const size = room.blocks.reduce(
      (most, { max }) => Math.max(most, Math.hypot(max[0], max[2])),
      0,
    );
    this.scene.background = new Color(mood.background);
    const sky = new HemisphereLight(...mood.sky);
    const sun = new DirectionalLight(...mood.sun);
    sun.position.set(...mood.from).setLength(size + 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {
      ...{ left: -size, right: size, top: size, bottom: -size },
      ...{ near: 1, far: size * 2 + 12 },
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
