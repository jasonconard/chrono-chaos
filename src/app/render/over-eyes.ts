import {
  cameraProjectionMatrix,
  positionGeometry,
  varying,
  vec4,
} from "three/tsl";

/** Assez grand pour déborder de toutes les vues, à un mètre devant l'œil (m) */
const WIDE = 12;

/**
 * Un plan de 2 × 2 collé devant les yeux, pour teinter toute l'image. Il passe par la caméra
 * au lieu d'écrire à même l'écran : dans un casque, three dessine un œil après l'autre, et
 * une matière qui ignore la caméra l'arrête net. `at` : où l'on est dans l'image, de -1 à 1.
 */
export function overEyes() {
  const vertex = cameraProjectionMatrix.mul(
    vec4(positionGeometry.xy.mul(WIDE), -1, 1),
  );
  return { vertex, at: varying(vertex.xy) };
}
