interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Au-delà, un tir passe sans siffler (m) */
const REACH = 1.8;

/**
 * Un tir de `from` à `to` frôle-t-il l'oreille ? Où il passe au plus près, et à quel
 * volume il siffle (0 : on n'entend rien).
 */
export function whizOf(from: Point, to: Point, ear: Point) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const long = dx * dx + dy * dy + dz * dz || 1;
  const along =
    ((ear.x - from.x) * dx + (ear.y - from.y) * dy + (ear.z - from.z) * dz) /
    long;
  const t = Math.min(1, Math.max(0, along));
  const x = from.x + dx * t;
  const y = from.y + dy * t;
  const z = from.z + dz * t;
  const gap = Math.hypot(x - ear.x, y - ear.y, z - ear.z);
  // (il s'éloigne dès le départ : personne n'est frôlé)
  const volume = along <= 0 || gap >= REACH ? 0 : 1 - 0.6 * (gap / REACH);
  return { x, z, volume };
}
