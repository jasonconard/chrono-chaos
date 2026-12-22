import {
  DataTexture,
  LinearMipmapLinearFilter,
  NearestFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from "three/webgpu";
import type { Block } from "../sim/room";

type Rgb = readonly [number, number, number];
const SIZE = 64;

/** Bruit reproductible, 0 à 1 */
const grain = (x: number, y: number, seed: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const shade = ([r, g, b]: Rgb, k: number): Rgb => [r * k, g * k, b * k];

/** Couleur de chaque texel : provisoire, en attendant les textures PixelLab */
type Look = Exclude<Block["look"], "hidden">;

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
export function pixelTexture(look: Look): DataTexture {
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const [r, g, b] = PAINT[look](x, y);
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
