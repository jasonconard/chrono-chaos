import { CLIFF } from "../../craft/rims";
import type { Edges } from "../desert";
import type { Model } from "../horizon-file";

/** Autour de la carte, et au-dessus de son plus haut toit : l'œil ne va jamais plus loin (m) */
const AROUND = 4;
const ABOVE = 34;

/**
 * Ce qu'on peut voir d'un objet, d'où que l'on soit dans la carte : le dos et le toit d'un
 * immeuble n'y sont pas. `pit` : on en voit aussi ce qui est sous le niveau de la rue.
 */
export function inSight(
  { places, uvs, tints }: Model,
  { left, right, back, front }: Edges,
  pit = false,
): Model {
  const low = [left - AROUND, -CLIFF, back - AROUND];
  const high = [right + AROUND, ABOVE, front + AROUND];
  const kept: number[] = [];
  for (let i = 0; i < places.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((k) => places.subarray(i + k, i + k + 3));
    const [u, v] = [b!, c!].map((p) => [0, 1, 2].map((k) => p[k]! - a![k]!));
    const normal = [
      u![1]! * v![2]! - u![2]! * v![1]!,
      u![2]! * v![0]! - u![0]! * v![2]!,
      u![0]! * v![1]! - u![1]! * v![0]!,
    ];
    // (le coin de la boîte le plus en face de lui)
    const best = normal.reduce(
      (sum, n, k) =>
        sum + Math.max(n * (low[k]! - a![k]!), n * (high[k]! - a![k]!)),
      0,
    );
    const top = Math.max(a![1]!, b![1]!, c![1]!);
    if (best > 1e-6 && (pit || top > -0.5)) {
      kept.push(i / 9);
    }
  }
  const pick = <T extends Float32Array | Uint16Array | Uint8Array>(
    from: T,
    size: number,
    into: T,
  ): T => {
    kept.forEach((one, at) =>
      into.set(from.subarray(one * size, (one + 1) * size), at * size),
    );
    return into;
  };
  return {
    places: pick(places, 9, new Float32Array(9 * kept.length)),
    uvs: pick(uvs, 6, new Uint16Array(6 * kept.length)),
    tints: pick(tints, 12, new Uint8Array(12 * kept.length)),
  };
}
