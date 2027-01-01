import { type Object3D, Vector3 } from "three/webgpu";

const eye = new Vector3();

/** Où est l'œil dans la carte : au casque, la caméra est portée par la pièce du joueur */
export const eyeIn = (camera: Object3D): Vector3 =>
  camera.getWorldPosition(eye);
