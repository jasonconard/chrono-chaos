import { Color } from "three/webgpu";
import { BRIGHT, STRIDE, TONE } from "../../craft/bake";
import type { Glow } from "../works/matter";

const found = new Float32Array(STRIDE);
/** Ce qui éclaire partout, même au fond d'une cave ; et ce que le ciel ajoute */
const DARK = 0.2;
const SKY = 0.65;

/**
 * La lumière de la carte à cet endroit, à multiplier par une couleur : ce qui vole un instant
 * n'a pas besoin de mieux. Sans carte faite de modules, une lumière moyenne.
 */
export function lightIn(
  glow: Glow | undefined,
  { x, y, z }: { x: number; y: number; z: number },
  out: Color,
): Color {
  if (!glow) {
    return out.setScalar(0.85);
  }
  glow.nearby.at(x, y, z, found);
  let lamps = 0;
  for (let k = 0; k < 4; k++) {
    lamps += (found[k + 1]! / BRIGHT) * glow.power[k]!.value;
  }
  const base = DARK + SKY * Math.min(1, found[0]!);
  const [r, g, b] = [0, 1, 2].map(
    (c) => base + found[TONE + c]! * lamps * glow.bright,
  ) as [number, number, number];
  return out.setRGB(Math.min(1, r), Math.min(1, g), Math.min(1, b));
}
