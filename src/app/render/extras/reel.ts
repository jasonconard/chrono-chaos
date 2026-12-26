import { type Bone, Quaternion } from "three/webgpu";

/** Une posture dans un tableau : quatre nombres par os, puis la place du bassin */
export const postureOf = (bones: readonly Bone[]): Float32Array =>
  new Float32Array(4 * bones.length + 3);

/**
 * Un mouvement calculé d'avance, posture par posture : le rejouer ne fait que lire un
 * tableau. Une boucle revient de sa dernière posture à la première.
 */
export class Reel {
  private readonly count: number;

  constructor(
    private readonly frames: Float32Array,
    /** Combien de nombres par posture */
    private readonly stride: number,
    readonly seconds: number,
    private readonly loops: boolean,
  ) {
    this.count = frames.length / stride;
  }

  /** Écrit dans `out` la posture à cet instant (s) */
  at(time: number, out: Float32Array): void {
    const { frames, stride, count, seconds, loops } = this;
    const turn = time / seconds;
    const place = loops
      ? (turn - Math.floor(turn)) * count
      : Math.min(1, Math.max(0, turn)) * (count - 1);
    const from = Math.min(count - 1, Math.floor(place));
    const to = loops ? (from + 1) % count : Math.min(count - 1, from + 1);
    mix(out, frames, from * stride, frames, to * stride, place - from);
  }
}

/** Rapproche une posture d'une autre, de `share` (0 à 1) */
export function lean(out: Float32Array, to: Float32Array, share: number): void {
  if (share > 0) {
    mix(out, out, 0, to, 0, share);
  }
}

/** Met ces os dans cette posture ; le bassin est le seul qui se déplace */
export function wear(
  posture: Float32Array,
  bones: readonly Bone[],
  hips: Bone,
): void {
  for (let i = 0; i < bones.length; i++) {
    bones[i]!.quaternion.fromArray(posture, 4 * i);
  }
  hips.position.fromArray(posture, 4 * bones.length);
}

function mix(
  out: Float32Array,
  a: Float32Array,
  from: number,
  b: Float32Array,
  to: number,
  share: number,
): void {
  const place = out.length - 3;
  // (three ne lit que des nombres, d'où qu'ils viennent)
  const into = out as unknown as number[];
  const start = a as unknown as number[];
  const end = b as unknown as number[];
  for (let k = 0; k < place; k += 4) {
    Quaternion.slerpFlat(into, k, start, from + k, end, to + k, share);
  }
  for (let k = place; k < out.length; k++) {
    out[k] = a[from + k]! + (b[to + k]! - a[from + k]!) * share;
  }
}
