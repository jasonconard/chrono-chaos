import {
  DataTexture,
  LinearMipmapLinearFilter,
  NearestFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from "three/webgpu";
import type { Block } from "../sim/room";

export type Rgb = readonly [number, number, number];
const SIZE = 64;

/** Bruit reproductible, 0 à 1 */
export const grain = (x: number, y: number, seed: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
export const shade = ([r, g, b]: Rgb, k: number): Rgb => [r * k, g * k, b * k];

/** Couleur de chaque texel : provisoire, en attendant les textures PixelLab */
type Look = Block["look"];

const PAINT: Record<Look, (x: number, y: number) => Rgb> = {
  floor: (x, y) => {
    const joint = x % 32 === 0 || y % 32 === 0;
    const light = (x >> 5) + (y >> 5) === 1;
    const base: Rgb = light ? [150, 112, 98] : [128, 92, 86];
    return shade(base, joint ? 0.62 : 0.94 + 0.12 * grain(x >> 1, y >> 1, 1));
  },
  wall: (x, y) => {
    const row = y >> 4;
    const joint = y % 16 === 0 || (x + (row % 2) * 16) % 32 === 0;
    const brick = grain((x + (row % 2) * 16) >> 5, row, 2);
    return shade([98, 122, 128], joint ? 0.6 : 0.9 + 0.16 * brick);
  },
  sand: (x, y) => {
    const patch = grain(x >> 3, y >> 3, 5) * 0.06 + grain(x, y, 6) * 0.08;
    return shade([222, 172, 112], grain(x, y, 7) > 0.985 ? 0.74 : 0.9 + patch);
  },
  plank: (x, y) => {
    const board = y >> 3;
    const joint = y % 8 === 0 || (x + board * 23) % 64 === 0;
    const vein = grain(x >> 3, y, 8) * 0.14 + grain(board, 1, 9) * 0.14;
    return shade([172, 124, 80], joint ? 0.58 : 0.82 + vein);
  },
  // Bardage peint : clair, pour prendre la couleur du bâtiment
  siding: (x, y) => {
    const board = y >> 3;
    const joint = y % 8 === 0;
    const worn = grain(x >> 1, y >> 1, 10) > 0.94 ? 0.82 : 1;
    const k = 0.9 + grain(x >> 3, board, 11) * 0.1;
    return shade([236, 228, 214], joint ? 0.62 : k * worn);
  },
  stone: (x, y) => {
    const row = y >> 4;
    const at = x + (row % 2) * 11;
    const joint = y % 16 < 1 || at % 21 === 0;
    const k = 0.84 + grain(Math.floor(at / 21), row, 12) * 0.16;
    return shade([196, 186, 174], joint ? 0.62 : k + grain(x, y, 13) * 0.05);
  },
  // Des strates, avec des failles qui descendent
  rock: (x, y) => {
    const bed = grain(0, (y + Math.round(Math.sin(x / 10) * 2)) >> 3, 15) * 0.2;
    const crack = (x + Math.round(Math.sin(y / 6) * 3) + 64) % 32 === 0;
    const k = 0.8 + bed + grain(x >> 2, y >> 1, 16) * 0.1;
    return shade([204, 122, 78], crack && y % 32 > 9 ? 0.66 : k);
  },
  hay: (x, y) => {
    const strap = x % 32 < 2;
    const straw = 0.78 + grain(x >> 2, y, 14) * 0.3;
    return shade([222, 184, 92], strap ? 0.55 : straw);
  },
  crate: (x, y) => {
    const edge = Math.min(x, y, 63 - x, 63 - y) < 7;
    const brace = Math.abs(x - y) < 5;
    const line = Math.min(x, y, 63 - x, 63 - y) === 7 || y % 14 === 0;
    const k = 0.92 + 0.14 * grain(x >> 3, y, 3);
    if (edge || brace) {
      return shade([214, 150, 74], k);
    }
    return shade([176, 112, 52], line ? 0.66 : k);
  },
};

/** Une texture de 64 px : texels nets de près, adoucis de loin */
export const pixelTexture = (look: Look): DataTexture => painted(PAINT[look]);

/** La même, d'après la couleur de chaque texel */
export function painted(paint: (x: number, y: number) => Rgb): DataTexture {
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const [r, g, b] = paint(x, y);
      data.set(
        [Math.min(255, r), Math.min(255, g), Math.min(255, b), 255],
        (y * SIZE + x) * 4,
      );
    }
  }
  const texture = new DataTexture(data, SIZE, SIZE);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = NearestFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
