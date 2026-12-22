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
