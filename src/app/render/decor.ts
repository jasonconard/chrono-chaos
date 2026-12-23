import type { Object3D } from "three/webgpu";
import type { World } from "../sim/world";

/** Un bruit que fait le décor de lui-même */
export type DecorNoise = "doors" | "portcullis";

/** Ce qui habille une arène. Rien ici n'arrête une balle : voir les blocs. */
export interface Decor {
  readonly root: Object3D;
  onNoise: ((name: DecorNoise, x: number, z: number) => void) | null;
  update(dt: number, world: World, eye: Object3D): void;
}
