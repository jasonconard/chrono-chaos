/** Un vecteur, ou un point (m) */
export interface Vec {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export const UP: Vec = { x: 0, y: 1, z: 0 };

/**
 * Celle qui marche sur un mur s'y tient droite : tout son corps tourne avec la surface.
 * `turnOf` dit de combien (un quaternion), quand cette surface regarde vers `n`.
 */
export function turnOf({
  x,
  y,
  z,
}: Vec): readonly [x: number, y: number, z: number, w: number] {
  if (y < -0.9999) {
    return [1, 0, 0, 0];
  }
  const w = Math.sqrt((1 + y) / 2);
  return [z / (2 * w), 0, -x / (2 * w), w];
}

/** Du repère de celle qui y marche à celui du monde ; `back` : l'inverse */
export function carry(n: Vec, { x, y, z }: Vec, back = false): Vec {
  if (n.y > 0.9999) {
    return { x, y, z };
  }
  const [a, b, c, w] = turnOf(n);
  const [i, j, k] = back ? [-a, -b, -c] : [a, b, c];
  const [tx, ty, tz] = [
    2 * (j * z - k * y),
    ...([2 * (k * x - i * z), 2 * (i * y - j * x)] as const),
  ];
  return {
    x: x + w * tx + j * tz - k * ty,
    y: y + w * ty + k * tx - i * tz,
    z: z + w * tz + i * ty - j * tx,
  };
}
