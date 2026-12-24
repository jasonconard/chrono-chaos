interface View {
  /** La demi-hauteur de l'image à un mètre, et sa largeur sur sa hauteur */
  readonly tan: number;
  readonly aspect: number;
}

/** Où poser la flèche, dans une image de 1 m de profondeur ; `turn` : 0 vers la droite */
export interface Edge {
  readonly x: number;
  readonly y: number;
  readonly turn: number;
}

/** La part de l'image où l'on voit bien le but, puis celle où se pose la flèche */
const SEEN = 0.92;
const AT = { x: 0.5, y: 0.5 };

/** Le but, dans le repère de la caméra (elle regarde vers -z) ; nul s'il est à l'écran */
export function edgeOf(
  { x, y, z }: { x: number; y: number; z: number },
  { tan, aspect }: View,
): Edge | null {
  const [wide, high] = [tan * aspect, tan];
  const deep = -z;
  const inside = (v: number, half: number) => Math.abs(v) < deep * half * SEEN;
  if (deep > 0 && inside(x, wide) && inside(y, high)) {
    return null;
  }
  // (derrière, on se tourne d'abord : à gauche ou à droite)
  const side = deep > 0 ? x : (x < 0 ? -1 : 1) * Math.hypot(x, z);
  const turn = Math.atan2(deep > 0 ? y : y * 0.2, side);
  return {
    x: Math.cos(turn) * wide * AT.x,
    y: Math.sin(turn) * high * AT.y,
    turn,
  };
}
