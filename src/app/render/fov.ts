const DEG = Math.PI / 180;
/** Champ horizontal voulu (degrés), puis bornes du champ vertical */
const WIDE = 95;
const MIN = 48;
const MAX = 75;

/** Champ vertical de la caméra : même largeur de vue sur tous les écrans */
export function verticalFov(aspect: number): number {
  const vertical = (2 * Math.atan(Math.tan((WIDE / 2) * DEG) / aspect)) / DEG;
  return Math.min(MAX, Math.max(MIN, vertical));
}

/** Ne garde que `keep` de l'image (1 : tout), agrandi d'autant */
export const narrow = (fov: number, keep: number): number =>
  (2 * Math.atan(Math.tan((fov / 2) * DEG) * keep)) / DEG;

/** Le zoom suit la charge de l'arc en douceur, et revient aussi vite */
export const followZoom = (now: number, goal: number, dt: number): number =>
  now + (goal - now) * (1 - Math.exp(-18 * dt));
