import {
  Color,
  DirectionalLight,
  Fog,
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
  /** Pas d'ombre portée : un soleil ne traverse pas les étages d'une tour */
  readonly flat?: true;
  /** Brume : couleur, début et fin (m) */
  readonly haze?: readonly [color: string, near: number, far: number];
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
    haze: ["#f6c994", 40, 150],
  },
  // Pleine lune
  castle: {
    background: "#1b2446",
    sky: ["#a9b8f0", "#6d5a66", 2.6],
    sun: ["#c4d4ff", 2.6],
    from: [10, 10, 8],
    haze: ["#27325c", 45, 150],
  },
  // Nuit, au soixantième étage
  tower: {
    background: "#0c1230",
    sky: ["#dfe8ff", "#8a8494", 2.4],
    sun: ["#c4d4ff", 1.4],
    from: [8, 14, 6],
    flat: true,
  },
  // Nuit après la pluie
  alley: {
    background: "#141a30",
    sky: ["#b4bfe8", "#6d5a5c", 2.3],
    sun: ["#c0ccf4", 1.8],
    from: [-8, 14, 9],
    haze: ["#1f2745", 40, 140],
  },
  // Deux soleils couchants derrière la poussière
  planet: {
    background: "#d99a54",
    sky: ["#ffdca8", "#9a6048", 2],
    sun: ["#ffc986", 2.7],
    from: [12, 12, 9],
    haze: ["#dba163", 34, 135],
  },
};

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Le décor, ses lumières et l'œil du joueur */
export class Stage {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(65, 1, 0.02, 170);

  private keep = 1;

  constructor(room: Room) {
    const mood = MOODS[room.id];
    const edge = (side: "min" | "max", k: 0 | 2) =>
      Math[side](
        ...room.blocks
          .filter(({ edge }) => !edge)
          .map((block) => block[side][k]),
      );
    const [west, east] = [edge("min", 0), edge("max", 0)];
    const [north, south] = [edge("min", 2), edge("max", 2)];
    const size = Math.hypot(east - west, south - north) / 2;
    this.scene.background = new Color(mood.background);
    if (mood.haze) {
      this.scene.fog = new Fog(...mood.haze);
    }
    const sky = new HemisphereLight(...mood.sky);
    const sun = new DirectionalLight(...mood.sun);
    sun.target.position.set((west + east) / 2, 0, (north + south) / 2);
    sun.position
      .set(...mood.from)
      .setLength(size + 6)
      .add(sun.target.position);
    sun.castShadow = !mood.flat;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {
      ...{ left: -size, right: size, top: size, bottom: -size },
      ...{ near: 1, far: size * 2 + 12 },
    });
    sun.shadow.normalBias = 0.03;
    this.scene.add(sky, sun, sun.target, buildRoom(room.blocks));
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

  /** Filme `aim` depuis `eye` */
  watch(eye: Point, aim: Point): void {
    this.camera.position.set(eye.x, eye.y, eye.z);
    this.camera.lookAt(aim.x, aim.y, aim.z);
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
