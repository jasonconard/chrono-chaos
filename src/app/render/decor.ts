import type { Mesh, Object3D } from "three/webgpu";
import type { World } from "../sim/world";
import type { Omen } from "./omen";

/** Un bruit que fait le décor de lui-même */
export type DecorNoise = "doors" | "portcullis";

/** Les deux passages secrets, le plafond piégé, sa grille et sa poulie, la bête et son aile */
export type DecorPart =
  "shelf" | "hearth" | "slab" | "gate" | "wheel" | "beast" | "wing";

/** Ce qui habille une arène. Rien ici n'arrête une balle : voir les blocs. */
export interface Decor {
  readonly root: Object3D;
  /** Ce que le jeu fait bouger lui-même, s'il a son modèle ici, en mètres */
  readonly parts?: Partial<Record<DecorPart, Mesh>>;
  /** Les faux plats que jette une vitrine */
  readonly dishes?: readonly Mesh[];
  /** Une balle a touché ce que le décor anime lui-même */
  tickle?(): void;
  /** Le quartier bascule avec les vagues de la Horde */
  omen?(now: Omen, time: number): void;
  onNoise: ((name: DecorNoise, x: number, z: number) => void) | null;
  update(dt: number, world: World, eye: Object3D): void;
}
