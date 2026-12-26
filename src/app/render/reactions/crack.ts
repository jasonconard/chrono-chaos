import { DataTexture, NearestFilter, SRGBColorSpace } from "three/webgpu";
import { type Rgb, grain, shade } from "../pixel-textures";

const SIZE = 48;
/** Ce que couvre l'image, autour de l'impact (m) */
export const CRACK = 1.3;
const GLASS: Rgb = [13, 15, 20];
const LINE: Rgb = [92, 104, 116];
/** Les branches de l'étoile, et ses toiles d'araignée (de 0, l'impact, à 1, le bord) */
const RAYS = 11;
const WEBS = [0.2, 0.42] as const;

/** Une dalle éteinte, étoilée autour de son milieu ; ses bords sont lisses */
export function crackTexture(): DataTexture {
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      data.set([...paint(x, y).map(Math.round), 255], (y * SIZE + x) * 4);
    }
  }
  const made = new DataTexture(data, SIZE, SIZE);
  made.colorSpace = SRGBColorSpace;
  made.magFilter = made.minFilter = NearestFilter;
  made.needsUpdate = true;
  return made;
}

function paint(x: number, y: number): Rgb {
  const half = SIZE / 2;
  const [dx, dy] = [(x + 0.5 - half) / half, (y + 0.5 - half) / half];
  const far = Math.hypot(dx, dy);
  if (far < 0.07) {
    return [4, 4, 6];
  }
  const part = ((Math.atan2(dy, dx) / (Math.PI * 2) + 1) % 1) * RAYS;
  const ray = Math.floor(part);
  // (chaque branche a sa direction et sa longueur)
  const bend = 0.25 + grain(ray, 1, 71) * 0.5 + Math.sin(far * 9 + ray) * 0.07;
  const long = 0.45 + grain(ray, 2, 72) * 0.5;
  const thin = 0.5 / half / Math.max(far, 0.05) / ((Math.PI * 2) / RAYS);
  const onRay = Math.abs(part - ray - bend) < thin * 1.3 && far < long;
  const onWeb = WEBS.some(
    (web, i) =>
      Math.abs(far - web * (0.8 + grain(ray, i, 73) * 0.4)) < 0.6 / half &&
      grain(ray, i, 74) > 0.3,
  );
  const chip = far < 0.2 && grain(x >> 1, y >> 1, 75) > 0.72;
  return onRay || onWeb || chip
    ? shade(LINE, Math.min(1, 1.25 - far))
    : shade(GLASS, 0.9 + grain(x >> 2, y >> 2, 76) * 0.2);
}
