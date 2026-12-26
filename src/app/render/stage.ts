import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Light,
  PerspectiveCamera,
  Scene,
} from "three/webgpu";
import { craftOf } from "../game/craft";
import type { Room } from "../sim/room";
import { STORM } from "../sim/storm";
import { narrow, verticalFov } from "./fov";
import { MOODS, craftMood } from "./moods";
import { buildRoom } from "./room-view";
import { SHADOW_LAYER } from "./shadow-only";

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Ce qu'il reste de lumière sans courant, et ce qu'ajoute un éclair */
const DIM = 0.75;
const FLASH = 5;

/** Le décor, ses lumières et l'œil du joueur */
export class Stage {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(65, 1, 0.02, 170);

  private keep = 1;
  private readonly fog: Fog | null;
  private readonly haze: readonly [near: number, far: number];
  private readonly lights: readonly { light: Light; full: number }[];

  constructor(room: Room) {
    const mood =
      room.id === "craft"
        ? craftMood(craftOf(room)?.plan.mood)
        : MOODS[room.id];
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
    const [tint = "", ...haze] = mood.haze ?? ["", 0, 0];
    this.haze = [haze[0]!, haze[1]!];
    this.fog = mood.haze ? new Fog(tint, ...this.haze) : null;
    this.scene.fog = this.fog;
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
    sun.shadow.camera.layers.enable(SHADOW_LAYER);
    this.lights = [sky, sun].map((light) => ({
      ...{ light, full: light.intensity },
    }));
    this.scene.add(sky, sun, sun.target, buildRoom(room.blocks));
    // (lacet, puis tangage : l'horizon reste droit)
    this.camera.rotation.order = "YXZ";
    // (l'arme est accrochée à la caméra)
    this.scene.add(this.camera);
  }

  /** Une tempête referme la brume, jusqu'à ne plus voir qu'à quelques mètres */
  storm(force: number): void {
    if (this.fog) {
      const [near, far] = this.haze;
      const closer = (from: number, to: number) =>
        1 / (1 / from + (1 / to - 1 / from) * force);
      this.fog.near = closer(near, 1.5);
      this.fog.far = closer(far, STORM.sight + 1);
    }
  }

  /** Le courant est coupé (`dark`, de 0 à 1), un éclair blanchit tout (`flash`) */
  power(dark: number, flash: number): void {
    for (const { light, full } of this.lights) {
      light.intensity = full * (1 - dark * (1 - DIM)) + flash * FLASH;
    }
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

  /** Filme `aim` depuis `eye`, l'image penchée de `roll` */
  watch(eye: Point, aim: Point, roll = 0): void {
    this.camera.position.set(eye.x, eye.y, eye.z);
    this.camera.lookAt(aim.x, aim.y, aim.z);
    if (roll) {
      this.camera.rotateZ(roll);
    }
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
