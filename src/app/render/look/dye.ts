import type { Tile } from "./catalog";

/** Des pixels RVBA, ligne du haut en premier */
export interface Pixels {
  readonly data: Uint8ClampedArray;
  readonly width: number;
  readonly height: number;
}

type Rgb = readonly [number, number, number];

export function rgbOf(hex: string): Rgb {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) {
    throw new Error(`Couleur illisible : ${hex}`);
  }
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

/**
 * Colore une pièce et la pose dans la texture commune :
 * 2 × peinture × (somme des masques × couleurs). `colors` suit l'ordre des masques,
 * trois par image. `cover` : le rang du masque qui dit ce qu'un décalque recouvre ; sans
 * lui, la pièce recouvre tout. Calcul sur les valeurs sRVB, comme les scripts qui peignent.
 */
export function dye(
  paint: Pixels,
  masks: readonly Pixels[],
  colors: readonly Rgb[],
  target: Uint8Array,
  /** Largeur de la texture commune */
  wide: number,
  [left, top, width, height]: Tile,
  cover = -1,
): void {
  if (paint.width !== width || paint.height !== height) {
    throw new Error("La peinture n'a pas la taille de sa place");
  }
  const from = paint.data;
  const layers = colors.map(([r, g, b], i) => ({
    data: masks[Math.floor(i / 3)]!.data,
    at: i % 3,
    // (la peinture est rangée à moitié de sa valeur)
    r: (2 * r) / 65025,
    g: (2 * g) / 65025,
    b: (2 * b) / 65025,
  }));
  const lid = masks[Math.floor(cover / 3)]?.data;
  for (let y = 0; y < height; y++) {
    let i = y * width * 4;
    let o = ((top + y) * wide + left) * 4;
    for (let x = 0; x < width; x++, i += 4, o += 4) {
      const over = lid ? lid[i + (cover % 3)]! / 255 : 1;
      if (!over) {
        continue;
      }
      let r = 0;
      let g = 0;
      let b = 0;
      for (const layer of layers) {
        const share = layer.data[i + layer.at]!;
        if (share) {
          r += share * layer.r;
          g += share * layer.g;
          b += share * layer.b;
        }
      }
      const under = 1 - over;
      r = Math.min(255, r * from[i]!) * over;
      g = Math.min(255, g * from[i + 1]!) * over;
      b = Math.min(255, b * from[i + 2]!) * over;
      target[o] = r + under * target[o]! + 0.5;
      target[o + 1] = g + under * target[o + 1]! + 0.5;
      target[o + 2] = b + under * target[o + 2]! + 0.5;
      target[o + 3] = 255;
    }
  }
}
